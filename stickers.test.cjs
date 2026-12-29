// Run with node stickers.test.cjs. No browser or external library required.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['geometry.js','shapes.js','stickers.js'].map(file=>fs.readFileSync(__dirname+'/'+file,'utf8')).join('\n');
const {pattern,svgFile,pdfFile,motifs,stickerBoard,locateSticker,fitsSticker,withStickers,decalShape,contour}=
  require('node:vm').runInNewContext(source+';({pattern,svgFile,pdfFile,motifs,stickerBoard,locateSticker,fitsSticker,withStickers,decalShape,contour})');

// Independent signed-distance check, positive inside a closed outline.
function distance(poly,x,y){
  let inside=false,best=Infinity;
  for(let i=0;i<poly.length;i++){
    const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length],dx=c-a,dy=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-a-dx*t,y-b-dy*t));
    if((b>y)!==(d>y)&&a+dx*(y-b)/dy>x)inside=!inside;
  }
  return inside?best:-best;
}
assert.equal(Object.keys(motifs).length,10);
for(const key of Object.keys(motifs)){
  for(const size of [26,35,80]){
    const it=decalShape(key,size,true),hole=it.paths.pop();
    const cx=hole[0][0]-1.5,cy=hole[0][1];
    assert.deepEqual(it.paths,decalShape(key,size,false).paths);
    it.paths.forEach((path,i)=>{
      const clearance=distance(contour(path),cx,cy)*(i?-1:1)-1.5;
      assert(clearance>2.3,key+' bridge '+clearance);
    });
  }
}
function checkPosition(board,it){
  for(const [x,y] of contour(it.paths[0])){
    const X=x+it.x,Y=y+it.y;
    assert(Math.min(X,Y,board.width-X,board.height-Y)>=2);
    for(const poly of board.outlines)assert(distance(poly,X,Y)<-2);
  }
  for(const other of board.items){
    if(it===other)continue;
    assert(it.x>=other.x+other.w+2||other.x>=it.x+it.w+2||
      it.y>=other.y+other.h+2||other.y>=it.y+it.h+2);
  }
}
const kinds=['cord','open','flap','arch','grip','round','envelope','heartWrap','giftEnvelope','tuckEnvelope','drawer','pillow'];
for(const kind of kinds){
  const p=pattern(kind,100,115,kind==='drawer'?12:40,'left',{lid:true,slot:true});
  const plain=svgFile(p),board=stickerBoard(p,p.width+95,p.height+90);
  assert.equal(plain,svgFile(withStickers(p,board)));
  for(const key of Object.keys(motifs)){
    const it=decalShape(key,28,true);
    assert(locateSticker(board,it),kind+' '+key);
    checkPosition(board,it);
    board.items.push(it);
  }
  const combined=withStickers(p,board),svg=svgFile(combined);
  assert.equal(plain,svgFile(p));
  assert.equal((plain.match(/<path /g)||[]).length,2);
  assert.equal((svg.match(/<path /g)||[]).length,3);
  assert(svg.includes('id="Sticker"'));
  assert.equal(combined.layers[2].paths.length,board.items.reduce((sum,it)=>sum+it.paths.length,0));
  const box=pdfFile(combined).match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)/);
  assert(Math.abs(+box[1]*25.4/72-board.width)<.001);
  assert(Math.abs(+box[2]*25.4/72-board.height)<.001);
}
const p=pattern('grip',85,75,40),board=stickerBoard(p,p.width,p.height);
for(let i=0;i<20;i++){
  const it=decalShape('camera',26,true);
  if(!locateSticker(board,it))break;
  checkPosition(board,it);board.items.push(it);
}
assert(board.items.some(it=>it.x+it.w<125)&&board.items.some(it=>it.x>210));
const opening=p.layers[0].paths[1];
assert(!fitsSticker(board,{w:1,h:1},opening[0][0]-5,opening[0][1]));
const open=pattern('open',85,120,40);
assert(!locateSticker(stickerBoard(open,open.width,open.height),decalShape('camera',28,false)));
console.log('Sticker checks passed · 12 models · 10 designs · '+board.items.length+' cameras inside grip net bounds');
