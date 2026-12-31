const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['geometry.js','duplo.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n');
const {duPattern,svgFile,duSvg,duLayout,duPage,duPdf}=vm.runInNewContext(code+';({duPattern,svgFile,duSvg,duLayout,duPage,duPdf})',{atob});
const p=duPattern(73);
assert.equal(p.cover,39);
assert.equal(p.height,69.5);
assert.equal(duLayout(p,10).capacity,8);
for(const q of [-1,0,1.2,1000,NaN])assert.throws(()=>duLayout(p,q));
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
let count=0,maxMismatch=0;
for(let length=50;length<=90;length+=.5)
for(let cover=33;cover<=46;cover+=.5)
for(const angle of [60,75,90]){
  const net=duPattern(length,cover,true,angle),{base,tab,width,height,artTop,flat,artWidth}=net;
  const [cut,fold]=net.layers;
  const border=cut.paths[0],hinge=fold.paths[3];
  near(height,base+cover+6.5);
  assert.equal(cut.paths.length,1);assert.equal(fold.paths.length,10);
  const rad=angle*Math.PI/180;
  near(hinge[0][0]+tab,width);
  near(hinge[1][1]-hinge[0][1],base);
  near(net.face*Math.sin(rad),net.rise);
  near(artWidth+net.face*Math.cos(rad),length);
  near(tab,9);
  assert(border.every(pt=>pt.length===2&&pt[0]>=0&&pt[0]<=width&&pt[1]>=0&&pt[1]<=height));
  assert(artTop>base&&artTop+flat<base+cover);
  const centre=base+cover/2;
  const reflect=([x,y],[a,b],[c,d])=>{
    const dx=c-a,dy=d-b,k=2*((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy);
    return [2*a+k*dx-x,2*b+k*dy-y];
  };
  for(const side of [0,1]){
    const [[A,B],[,tip],[,H]]=fold.paths.slice(4+3*side,7+3*side);
    near(A[0],artWidth);near(B[0],length);
    near(B[1],base+side*cover);
    near(H[0],hinge[side][0]);near(H[1],hinge[side][1]);
    const [x,y]=reflect(B,A,tip);
    const diff=Math.hypot(x-H[0],y-H[1]);
    maxMismatch=Math.max(maxMismatch,diff);assert(diff<1e-6);
    // Fold the tucked triangle behind the end panel.
    const [tx,ty]=reflect(tip,A,H);
    assert(tx>artWidth&&tx<=H[0]-.59999);
    assert((ty-centre)*(side?1:-1)>0);
    assert(Math.abs(ty-centre)<Math.abs(A[1]-centre)+(tx-artWidth)/net.face*Math.abs(H[1]-A[1]));
  }
  if(length===73){
    const plain=duPattern(length,cover,false,angle);
    assert.deepEqual(plain.layers[0],cut);
    assert(!svgFile(plain).includes('Falzen'));
    assert(!duSvg(plain,'abc').includes('dasharray'));
    assert(svgFile(net).includes('Falzen_Praegen'));
    assert(duSvg(net,'abc').includes('dasharray'));
    const layout=duLayout(net,999);
    for(let qty=1;qty<=layout.capacity;qty++){
      const {copies,cuts,folds}=duPage(net,layout,qty);
      assert.equal(copies.length,qty);assert.equal(folds.length,10*qty);
      assert.equal(cuts.filter(line=>line.length===8).length,0);
      for(const [x,y] of copies)assert(x>=7&&y>=7&&x+width<=layout.w-7&&y+height<=layout.h-7);
      const straight=cuts.filter(line=>line.length===4);
      for(const [i,[x,y,u,v]] of straight.entries())for(const [a,b,c,d] of straight.slice(0,i)){
        const overlap=(s,t,x,y)=>Math.min(Math.max(s,t),Math.max(x,y))-Math.max(Math.min(s,t),Math.min(x,y));
        if(x===u&&a===c&&Math.abs(a-x)<1e-6)assert(overlap(y,v,b,d)<1e-6);
        if(y===v&&b===d&&Math.abs(y-b)<1e-6)assert(overlap(x,u,a,c)<1e-6);
      }
    }
  }
  count++;
}
for(const qty of [1,3,7,8,9,10,16,19,999])for(const guides of [true,false]){
  const pdf=duPdf(duPattern(73,40,guides),{width:2,height:1,toDataURL:()=> 'data:image/jpeg;base64,QQ=='},qty);
  assert.equal((pdf.match(/\/Art Do/g)||[]).length,qty);
  assert.equal((pdf.match(/ c S/g)||[]).length,0);
  assert.equal((pdf.match(/\/Type \/Page /g)||[]).length,Math.ceil(qty/8));
  assert.equal((pdf.match(/\/Subtype \/Image/g)||[]).length,1);
  assert.equal(pdf.includes('] 0 d'),guides);
}
console.log(count+' DU-PLO-Zuschnitte, max. Versatz der gefalteten Ecken '+maxMismatch+' mm');
// Mixed runs use a single image per design and continue across page breaks.
const designs=['QQ==','Qg==','Qw=='].map(data=>({width:2,height:1,toDataURL:()=> 'data:image/jpeg;base64,'+data}));
const order=[0,0,0,1,1,1,1,1,1,2];
const mixed=duPdf(p,designs,order.length,order);
assert.equal((mixed.match(/\/Subtype \/Image/g)||[]).length,3);
assert.equal((mixed.match(/\/Type \/Page /g)||[]).length,2);
assert.deepEqual([...mixed.matchAll(/\/(Art\d*) Do/g)].map(m=>m[1]),order.map(i=>'Art'+(i||'')));
assert.equal((mixed.match(/\/Art 3 0 R \/Art1 4 0 R \/Art2 5 0 R/g)||[]).length,2);
