// Run with node test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const code=['geometry.js','shapes.js'].map(file=>fs.readFileSync(__dirname+'/'+file,'utf8')).join('\n');
const {pattern,svgFile,pdfFile,capacityHeight,featureSize,cordEstimate}=require('node:vm').runInNewContext(code+';({pattern,svgFile,pdfFile,capacityHeight,featureSize,cordEstimate})');
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
function bounds(points){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,l,r,t,b};
}
function checkLines(lines){
  const seen=[];
  for(const path of lines)for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i],dx=u-x,dy=v-y,len=dx*dx+dy*dy;
    assert(len>0);
    for(const [[a,b],[c,d]] of seen){
      const cross=(s,t)=>dx*(t-y)-dy*(s-x);
      if(Math.abs(cross(a,b))+Math.abs(cross(c,d))>1e-6)continue;
      const project=(s,t)=>((s-x)*dx+(t-y)*dy)/len;
      const p=project(a,b),q=project(c,d);
      assert(Math.min(1,Math.max(p,q))-Math.max(0,Math.min(p,q))<1e-7,'overlap');
    }
    seen.push([path[i-1],path[i]]);
  }
}
let count=0;
for(const kind of ['cord','open','flap','arch','grip','round'])
for(const w of [30,60,85,90.1,150,300])
for(const h of [30,40.5,120,500])
for(const d of [10,23.1,30,32,40,54,100,200]){
  const pleat=kind==='grip'||kind==='round';
  if(pleat&&(w<60||d<30||d>w-28)||kind==='arch'&&d<30)continue;
  const p=pattern(kind,w,h,d);
  assert.equal(p.layers.length,2);
  const [cut,fold]=p.layers;
  checkLines(fold.paths);
  const svg=svgFile(p);
  assert.equal((svg.match(/<path /g)||[]).length,2);
  assert.equal((svg.match(/<g id=/g)||[]).length,2);
  assert(svg.includes('id="Schneiden"')&&svg.includes('id="Falzen_Praegen"'));
  assert(!svg.includes('dasharray'));
  assert(!svg.split('Falzen_Praegen')[1].includes(' Z'));
  const box=bounds(cut.paths[0]);
  close(box.l,0);close(box.t,0);close(box.w,p.width);close(box.h,p.height);
  for(const layer of p.layers)for(const path of layer.paths)for(const [x,y] of path)
    assert(x>=-1e-6&&x<=p.width+1e-6&&y>=-1e-6&&y<=p.height+1e-6);
  if(kind==='arch'){
    const [floor,,neck]=fold.paths.map(bounds);
    const [,hole,slot]=cut.paths.map(bounds);
    close(floor.w,w);
    close(floor.l-neck.x,h+Math.PI*w/4);close(slot.x-floor.r,floor.l-neck.x);
    close(slot.y,hole.y);close(slot.y,neck.y);
    close(slot.h-hole.w-2*Math.min(8,4+hole.w*.1),2);
    assert(slot.h<d-4&&p.width-slot.r>5&&hole.r<neck.x);
  }else if(pleat){
    close(fold.paths[0][0][0],2*(w+d));
    for(const i of [5,7]){
      const [start,junction]=fold.paths[i], [left,apex,right]=fold.paths[i+1];
      close(start[0],junction[0]);close(apex[0],junction[0]);
      close(left[0]+d/2,apex[0]);close(right[0]-d/2,apex[0]);
      close(left[1]-apex[1],d/2);
    }
    const cuts=cut.paths.map(path=>bounds(sample(path))),slot=cuts.at(-2),tongue=cuts.at(-1);
    const hinge=bounds(fold.paths.at(-1));
    close(slot.x,hinge.x);close(slot.x-tongue.x,w+d);
    close(tongue.t,2*hinge.y-slot.y);
    close(slot.w-tongue.w,2.4);
    assert(slot.t>4&&tongue.w<w-d);
    if(kind==='grip'){
      const [,front,back,lid]=cuts;
      close(front.x+w+d,back.x);close(back.x,lid.x);
      close(front.y,back.y);close(back.y+lid.y,2*hinge.y);
      close(front.w,back.w);close(front.w,lid.w);
      assert(front.w<=w-d-5.99&&front.b<tongue.t&&lid.t>slot.b);
    }
  }else{
    const top=kind==='flap'?d+Math.min(h*.4,w*.4,30):0;
    close(p.width,Math.min(12,d*.45)+2*w+2*d);close(p.height,top+h+d);
    assert.equal(cut.paths.length,kind==='cord'?5:1);
    assert.equal(fold.paths.length,top?7:5);
  }
  for(const ml of [1,100,500,1300.7]){
    const height=capacityHeight(ml,w,d);
    assert(w*d*height>=ml*1000-1e-6);
    assert(height===30||w*d*(height-.1)<ml*1000+1e-6);
  }
  count++;
}
console.log(count+' Varianten geprüft');

// Envelope front, glue clearances, shape intersections and SVG operations.
function checkSimple(poly){
  const turn=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
  for(let i=0;i<poly.length;i++)for(let j=i+2;j<poly.length;j++){
    if(i===0&&j===poly.length-1)continue;
    const a=poly[i],b=poly[i+1],c=poly[j],d=poly[(j+1)%poly.length];
    if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])||
      Math.max(c[k],d[k])<Math.min(a[k],b[k])))continue;
    assert(turn(a,b,c)*turn(a,b,d)>0||turn(c,d,a)*turn(c,d,b)>0);
  }
}
let envelopes=0;
for(const [w,h] of [[30,30],[30,500],[300,30],[300,500],[102,152],[100,150],
  [150,100],[130,180],[180,130],[105,148],[210,297],[89.5,126.7]]){
  const plain=pattern('envelope',w,h);
  assert.equal(plain.layers[0].paths.length,1);
  for(const heart of ['left','right','none']){
    const p=pattern('envelope',w,h,undefined,heart);
    const [cut,fold]=p.layers;
    assert.equal(p.layers.length,2);
    assert.equal(cut.paths.length,heart==='none'?1:2);
    assert.equal(fold.paths.length,4);
    assert.deepEqual(fold,plain.layers[1]);
    checkLines(fold.paths);
    cut.paths.forEach(checkSimple);
    const [top,bottom,left,right]=fold.paths.map(bounds);
    close(right.x-left.x,w+4);close(bottom.y-top.y,h+4);
    close(top.l-left.x,.7);close(bottom.y-left.b,.7);
    close(p.height-bottom.y,h+1);
    const net=bounds(cut.paths[0]);
    close(net.w,p.width);close(net.h,p.height);
    if(heart!=='none'){
      const hole=bounds(cut.paths[1]);
      assert(hole.l>2*left.x+2&&hole.r<right.x-left.x-2);
      assert(hole.t>top.y&&hole.b<=bottom.y-5.99);
      assert.equal(hole.x<net.x,heart==='left');
    }
    const svg=svgFile(p);
    assert.equal((svg.match(/<path /g)||[]).length,2);
    assert(!svg.includes('dasharray'));
    envelopes++;
  }
}
console.log(envelopes+' Umschläge geprüft');

function verifyWings(p,size){
  const [cut,fold]=p.layers;
  const [outline,slot,one,two]=cut.paths;
  assert.equal(cut.paths.length,4);assert.equal(fold.paths.length,6);
  const [top,bottom,left,right,a,b]=fold.paths.map(bounds);
  const opening=bounds(slot),outer=bounds(outline);
  const H=bottom.y-top.y,W=right.x-left.x;
  close(outer.w,p.width);close(outer.h,p.height);
  close((a.x+b.x)/2,opening.x);close(a.w+b.w,0);
  assert(a.x>2*left.x&&b.x<right.x-left.x);
  const ends=[2*top.y-opening.b,2*top.y-opening.t];
  const r=opening.w/2;
  for(const [x,y] of slot){
    assert(((x-top.x)/(W/2-1))**2+((top.y-y)/(top.y-1))**2<1);
  }
  let full=0;
  for(const [path,hinge] of [[one,a],[two,b]]){
    const edge=path.slice(0,path.length/2);
    close(edge[0][0],hinge.x);close(edge.at(-1)[0],hinge.x);
    assert(bounds(edge).h>hinge.h);
    for(const [x,y] of path){
      // Relief cut stays inside the lower flap; the closed cover hides it.
      const offset=x-top.x,dy=y-bottom.y;
      assert((offset/(W/2-1))**2+(dy/(outer.h-bottom.y-1))**2<1,JSON.stringify({W,H,size,offset,dy}));
      assert((offset/(W/2-1))**2+((H-dy)/(top.y-1))**2<1);
    }
    const span=bounds(edge).w;
    full+=span;
    assert(span-r+Math.abs(hinge.x-opening.x)>4);
    // Stand each wing 90 degrees. A lid rotating around the upper fold
    // reaches a point at atan2(z,y). Check each vertex and edge midpoint
    // against the full capsule at that angle, then rotate the wing out.
    for(let i=1;i<edge.length;i++)for(const t of [0,.5,1]){
      const x=edge[i-1][0]*(1-t)+edge[i][0]*t;
      const y=2*bottom.y-(edge[i-1][1]*(1-t)+edge[i][1]*t)-top.y;
      const z=Math.abs(x-hinge.x),angle=Math.atan2(z,y);
      const distance=y*Math.cos(angle)+z*Math.sin(angle);
      close(z*Math.cos(angle)-y*Math.sin(angle),0);
      const v=distance+top.y;
      assert(Math.hypot(hinge.x-opening.x,Math.max(0,ends[0]+r-v,v-ends[1]+r))<r-1);
      // The wings swing apart, never across the centre or below the lid.
      for(const theta of [0,.3,.7,1.2,Math.PI/2]){
        const unfoldedX=hinge.x+(x-hinge.x)*Math.sin(theta);
        assert((unfoldedX-opening.x)*(hinge.x-opening.x)>0&&z*Math.cos(theta)>=0);
      }
    }
  }
  close(full+b.x-a.x,size);
  checkCoverage(outline,left.x,right.x,top.y,bottom.y);
}
function verifyInterlock(p,size){
  const [cut,fold]=p.layers;
  assert.equal(cut.paths.length,1);assert.equal(fold.paths.length,4);
  const outline=cut.paths[0],box=bounds(outline);
  close(box.w,p.width);close(box.h,p.height);
  const [top,bottom,left,right]=fold.paths.map(bounds);
  const centre=top.x;
  const reflect=(edge,axis)=>edge.map(([x,y])=>[2*axis-x,y]);
  const R=reflect(outline.slice(4,56),right.x);
  const L=reflect(outline.slice(-52),left.x);
  const [r,l]=[R,L].map(path=>bounds(path.slice(0,4)));
  close(r.x,centre);close(l.x,centre);close(l.w,.9);close(r.w,.9);
  close(r.b-l.t,1);
  close(bounds(L).r-bounds(R).l,size);
  assert(r.t<l.t&&l.b>r.b);
  // Opposed mouths meet first. In local coordinates slide them until
  // seated; every section shared by both has an open path at the seam.
  for(let i=0;i<=24;i++){
    const shift=(l.b-r.t)*(1-i/24);
    const start=r.t,end=l.b-shift;
    assert(l.t-shift<=r.b);
    for(let j=0;j<=16;j++){
      const y=start+(end-start)*j/16;
      assert(y<=r.b||y>=l.t-shift);
    }
  }
  // With the slits seated, solid shoulders remain above and below.
  assert(l.b-r.b>3&&l.t-r.t>3);
  assert(bounds(L).r<right.x-3&&bounds(R).l>left.x+3);
  assert(bounds(R).t>top.y&&bounds(L).b<bottom.y);
}
let wraps=0;
for(const w of [60,85,100,110,150,180,210,300])
for(const h of [60,90,100,110,150,180,297,500]){
  const {min,max,value}=featureSize('heartWrap',w,h);
  for(const size of [min,value,max])for(const closure of ['wings','interlock']){
    const p=pattern('heartWrap',w,h,undefined,undefined,{size,closure});
    const [cut,fold]=p.layers;
    assert.equal(p.layers.length,2);
    cut.paths.forEach(checkSimple);
    checkLines(fold.paths);
    const [top,bottom,left,right]=fold.paths.map(bounds);
    close(right.x-left.x,w+4);close(bottom.y-top.y,h+4);
    if(closure==='wings')verifyWings(p,size);
    else verifyInterlock(p,size);
    assert.equal((svgFile(p).match(/<path /g)||[]).length,2);
    wraps++;
  }
}
console.log(wraps+' Herzumschläge geprüft');

// Sample the folded silhouettes along the width. Outside a side wing,
// the top and bottom must overlap. Inside one, both must reach the wing.
function checkCoverage(points,left,right,top,bottom){
  const W=right-left,H=bottom-top;
  for(let i=1;i<100;i++){
    const x=left+W*i/100;
    const intercepts=[],rest=[];
    for(const [j,[x1,y1]] of points.entries()){
      const [x2,y2]=points[(j+1)%points.length];
      for(const probe of [x,2*left-x,2*right-x]){
        if((x1>probe)===(x2>probe))continue;
        const y=y1+(probe-x1)*(y2-y1)/(x2-x1);
        if(probe===x)intercepts.push(y<top?top-y:H-(y-bottom));
        else rest.push(y-top);
      }
    }
    const [a,b]=intercepts;
    assert(Number.isFinite(a+b));
    if(rest.length===0)assert(a>=b);
    else assert(a>=b||(a>=Math.min(...rest)&&b<=Math.max(...rest)));
  }
}
let extra=0;
for(const kind of ['giftEnvelope','tuckEnvelope'])
for(const w of [60,85,100,110,140,150,180,210,300])
for(const h of [60,85,95,100,110,150,180,297,500]){
  const p=pattern(kind,w,h),[cut,fold]=p.layers;
  assert.equal(p.layers.length,2);
  assert.equal(fold.paths.length,4);
  cut.paths.forEach(checkSimple);
  checkLines(fold.paths);
  const [outline,slot]=cut.paths.map(bounds);
  close(outline.w,p.width);close(outline.h,p.height);
  const [top,bottom,left,right]=fold.paths.map(bounds);
  close(right.x-left.x,w+4);close(bottom.y-top.y,h+4);
  checkCoverage(cut.paths[0],left.x,right.x,top.y,bottom.y);
  if(kind==='tuckEnvelope'){
    const tongue=bounds(cut.paths[0].slice(40,81));
    close(tongue.x,slot.x);close(slot.w-tongue.w,2);
    close(2*top.y-tongue.b,2*bottom.y-slot.y);
    assert(tongue.h>7&&slot.l>2*left.x&&slot.r<right.x-left.x);
    assert(((slot.w/2+2)/((w+4)/2))**2+((slot.b-bottom.y+2)/(.53*(h+4)))**2<1);
  }else{
    assert.equal(cut.paths.length,1);
    assert(top.y+outline.b-bottom.y>h+4);
  }
  assert.equal((svgFile(p).match(/<path /g)||[]).length,2);
  extra++;
}
console.log(extra+' Geschenk- und Steckumschläge geprüft');

// Feature limits and fit across small, large and fractional dimensions.
let features=0;
for(const w of [30,60,68,85.3,110,160,228,300])
for(const h of [30,60,100.5,160,500])
for(const d of [10,30,32,40,54.1,100,200]){
  const open=pattern('open',w,h,d);
  const covered=pattern('open',w,h,d,undefined,{lid:true});
  const [bag,lid]=covered.layers[0].paths;
  assert.deepEqual(bag,open.layers[0].paths[0]);
  checkSimple(lid);
  const box=bounds(lid);
  close(box.t-open.height,6);close(box.b,covered.height);
  assert(box.l>=0&&box.r<=covered.width);
  checkLines(covered.layers[1].paths);
  const [l,r,t,b]=covered.layers[1].paths.slice(-4).map(bounds);
  close(r.x-l.x,w+2);close(b.y-t.y,d+2);
  assert(2*(lid[2][0]-r.x)<d+2&&covered.lid.rim<h);
  const cord=pattern('cord',w,h,d);
  const [,a,z]=cord.layers[0].paths.map(bounds);
  close(z.x-a.x,cord.cord.spacing);close(a.y,cord.cord.drop);
  const short=cordEstimate(cord,5,0),long=cordEstimate(cord,500,0);
  assert(long.each>short.each&&long.total===long.each*2);
  assert.equal(cordEstimate(cord,5,35).each,short.each+70);
  features+=2;
  for(const kind of ['arch','grip','heartWrap']){
    if(kind==='heartWrap'?(w<60||h<60||d!==30):d<30||kind==='grip'&&(w<60||d>w-28))continue;
    const {min,max}=featureSize(kind,w,h,d);
    assert(max>min);
    for(const size of [min,max,Math.round((min+max)/2)]){
      const p=pattern(kind,w,h,d,undefined,{size});
      const [cut,fold]=p.layers;
      const cuts=cut.paths.map(bounds),slot=cuts.at(-1);
      const folds=fold.paths.map(bounds);
      checkLines(fold.paths);
      assert.equal((svgFile(p).match(/<path /g)||[]).length,2);
      if(kind==='heartWrap'){
        verifyWings(p,size);
      }else if(kind==='arch'){
        const hole=cuts[1],neck=folds[2];
        close(hole.w,size);close(hole.h,size);
        close(slot.y,hole.y);close(slot.h,size+2*Math.min(8,4+.1*size)+2);
        assert(slot.h<=d-6+1e-7&&neck.h<slot.h&&neck.x-hole.r>=6);
        close(slot.x-folds[0].r,folds[0].l-neck.x);
      }else{
        const [,front,back,lid]=cuts,opening=cuts.at(-2),tongue=bounds(sample(cut.paths.at(-1))),hinge=folds.at(-1);
        close(front.w,size);close(lid.w,size);close(back.w,size);
        close(front.x+w+d,back.x);close(back.x,lid.x);
        close(front.y,back.y);close(2*hinge.y-lid.y,front.y);
        assert(size<=w-d-6+1e-7&&front.b+6<tongue.t&&lid.t>opening.b+5);
        close(2*hinge.y-opening.y,tongue.t);
        close(opening.w-tongue.w,2.4);
      }
      features++;
    }
  }
}
console.log(features+' Zusatzeinstellungen geprüft');

// Sample cubic paths for geometric tests only. Files retain the Béziers.
function sample(path){
  const out=[];
  for(const segment of path){
    if(segment.length===2){out.push(segment);continue;}
    const start=out.at(-1);
    for(let i=1;i<=16;i++){
      const t=i/16,u=1-t;
      out.push(start.map((v,k)=>u**3*v+3*u*u*t*segment[k]+3*u*t*t*segment[k+2]+t**3*segment[k+4]));
    }
  }
  return out;
}
function checkBox(p){
  const [cut,fold]=p.layers;
  const svg=svgFile(p);
  assert.equal((svg.match(/<path /g)||[]).length,2);
  assert(!svg.includes('dasharray'));
  const all=bounds(cut.paths.flatMap(sample));
  close(all.l,0);close(all.t,0);close(all.w,p.width);close(all.h,p.height);
  cut.paths.forEach(path=>checkSimple(sample(path)));
  checkLines(fold.paths.map(sample));
}
let boxes=0;
for(const w of [40,55.5,90,120,190,260])
for(const h of [30,70.1,115,400])
for(const d of [6,12,Math.min(80,.45*w)]){
  const p=pattern('pillow',w,h,d);
  checkBox(p);
  const [cut,fold]=p.layers;
  const scores=fold.paths.slice(2).map(sample);
  assert.equal(scores.length,4);
  close(scores[0][8][1],d);close(scores[1][8][1],d);
  close(scores[2][8][1],h+d);close(scores[3][8][1],h+d);
  const [a,b]=fold.paths;
  close(a[0][0],w);close(b[0][0],2*w);
  assert(p.chord<w&&p.chord>.8*w);
  for(const [x,y] of sample(cut.paths[0])){
    if(x>2*w){
      const offset=x-2*w;
      assert(y>d/2+2*d*offset/w&&p.height-y>d/2+2*d*offset/w);
    }else{
      const t=(x%w)/w,score=d/2+2*d*t*(1-t);
      assert(Math.min(y,p.height-y)<=score+1e-6);
    }
  }
  assert.equal((svgFile(p).match(/ C/g)||[]).length,16);
  boxes++;
}
for(const w of [30,65,100,105,150,210,300])
for(const h of [30,90,100,150,180,297,400])
for(const d of [.1,1,6,12.5,40]){
  const p=pattern('drawer',w,h,d);
  checkBox(p);
  const [sleeve,tray]=p.layers[0].paths.map(path=>bounds(sample(path)));
  close(tray.t-sleeve.b,6);close(sleeve.h,h+4);
  const [a,b,c,e,l,r,t,bt]=p.layers[1].paths.map(bounds);
  close(c.x-b.x,w+6);close(sleeve.r-e.x,w+6);
  close(b.x-a.x,Math.max(6,d+2)+2);close(e.x-c.x,b.x-a.x);
  close(r.x-l.x,Math.max(w,h)+4);close(bt.y-t.y,Math.min(w,h)+4);
  close(t.y-tray.t,b.x-a.x-2);
  assert(t.y-tray.t>=d+2-1e-6);
  const notch=sample(p.layers[0].paths[0]).slice(2,35);
  close(bounds(notch).x,(b.x+c.x)/2);
  assert(bounds(notch).l>b.x&&bounds(notch).r<c.x);
  boxes++;
}
console.log(boxes+' Boxen geprüft');
let lips=0;
for(const w of [30,30.1,42,60,69.9,70,74.9,75,85,200,300])
for(const h of [30,30.1,55,63.6,63.7,74.9,75,120,500])
for(const d of [10,26.6,26.7,40,200]){
  const off=pattern('flap',w,h,d);
  const on=pattern('flap',w,h,d,undefined,{slot:true});
  checkBox(off);
  close(off.width,on.width);close(off.height,on.height);
  assert.deepEqual(off.layers[1],on.layers[1]);
  const [cut,fold]=on.layers;
  const [outline,lip]=cut.paths;
  assert.equal(off.layers[0].paths.length,1);
  assert.equal(cut.paths.length,2);
  assert.deepEqual(outline,off.layers[0].paths[0]);
  const [a,b,c,e,back,front]=fold.paths.map(bounds);
  close(back.y-front.y,d);close(front.w,w-2);
  const edge=bounds(outline.filter(pt=>pt[1]===0));
  const edgeY=back.y+front.y-edge.t;
  const points=sample(lip),arcBox=bounds(points);
  close(arcBox.x,edge.x-w-d);close(arcBox.x,(a.x+b.x)/2);
  close(arcBox.b,edgeY+2);close(arcBox.w,arcBox.h*2);
  close(points[0][1],arcBox.b);close(points.at(-1)[1],arcBox.b);
  assert(points.slice(1,-1).every(([x,y])=>y<arcBox.b));
  assert(edge.w-arcBox.w>=8&&edgeY-arcBox.t>=4-1e-8);
  assert(arcBox.t-back.y>=7&&back.y+h-arcBox.b>=15.99);
  assert(arcBox.l-a.x>=9-1e-8&&b.x-arcBox.r>=9-1e-8);
  const svg=svgFile(on);
  assert.equal((svg.match(/<path /g)||[]).length,2);
  const extra=svg.match(/ Z (M[^"]+)/)[1];
  assert(/^M[.0-9 ]+C[.0-9 ]+C[.0-9 ]+$/.test(extra));
  assert.equal(svg.replace(' '+extra,''),svgFile(off));
  const pdf=pdfFile(on);
  assert(/ c\n[^\n]+ c\nS\n/.test(pdf));
  lips++;
}
console.log(lips+' Maßkombinationen mit und ohne Bogenschnitt geprüft');

// A longer pleat must translate both 45° triangles and the floor by
// the same amount, leaving the full specified rectangle below them.
let pleats=0;
for(const kind of ['round','grip']){
  for(const [w,d] of [[60,30],[85,40],[85,57],[99.9,62.1],[150,120],[228,200],[300,200]]){
    const sizes=kind==='grip'?[16,undefined,120]:[undefined];
    for(const size of sizes){
      let last=0;
      for(const h of [30,75,120,193.5,400,500]){
        const generate=pleat=>pattern(kind,w,h,d,undefined,{size,pleat});
        const ref=generate(),info=ref.pleat;
        assert(info.auto>last);
        last=info.auto;
        assert.equal(info.length,Math.ceil(Math.max(info.top,d/2)+h*.18+d*.1-1e-8));
        assert(info.min<=info.auto&&info.auto<=info.max);
        assert.equal(generate(0).pleat.length,info.min);
        assert.equal(generate(999).pleat.length,info.max);
        for(const length of [info.min,info.auto,info.max]){
          const p=generate(length),[cut,fold]=p.layers;
          checkBox(p);
          assert.deepEqual(cut.paths.slice(-2),ref.layers[0].paths.slice(-2));
          if(kind==='grip')assert.deepEqual(cut.paths.slice(1,4),ref.layers[0].paths.slice(1,4));
          close(p.total,h+d/2+length);
          close(p.height,info.top+p.total+.685*d);
          const upper=fold.paths.at(-1)[0][1],floor=fold.paths[4][0][1];
          for(const i of [5,7]){
            const [start,point]=fold.paths[i],tri=fold.paths[i+1];
            close(start[1],upper);close(point[1]-start[1],length);
            close(point[0],start[0]);assert.deepEqual(point,tri[1]);
            assert(point[1]>=upper+info.top);
            for(const j of [0,2]){
              close(Math.abs(tri[j][0]-point[0]),d/2);
              close(tri[j][1]-point[1],d/2);
              close(floor-tri[j][1],h);
              close(tri[j][1]-ref.layers[1].paths[i+1][j][1],length-info.auto);
            }
          }
          assert(bounds(sample(cut.paths.at(-1))).b<upper+length);
          if(kind==='grip')assert(bounds(cut.paths[1]).b<upper+length);
          close(w*d*(floor-fold.paths[6][0][1])/1000,w*d*h/1000);
          pleats++;
        }
      }
    }
  }
}
console.log(pleats+' Seitenfalten geprüft');

// Reflect each lid onto the front. Check the real die-cut contour,
// including the sloped lid edges and the free tab's rotation about its base.
function segmentDistance([x,y],[a,b],[c,d]){
  const dx=c-a,dy=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(x-a-t*dx,y-b-t*dy);
}
let locks=0,edgeClearance=Infinity;
for(const kind of ['round','grip']){
  for(const [w,d] of [[60,30],[60,32],[85,40],[85,57],[95.3,30],[100,72],[150,120],[228,200],[300,30],[300,200]])
  for(const h of [30,120,400,500])
  for(const size of kind==='grip'?[16,undefined,120]:[undefined])
  for(const pleat of [0,undefined,999]){
    const generate=direction=>pattern(kind,w,h,d,null,{size,pleat,direction});
    const down=generate(),up=generate('up');
    assert.equal(down.direction,'down');
    assert.deepEqual(down.layers[1],up.layers[1]);
    assert.deepEqual(down.layers[0].paths.slice(0,-2),up.layers[0].paths.slice(0,-2));
    close(down.height,up.height);close(down.width,up.width);
    for(const p of [down,up]){
      const [cut,fold]=p.layers;
      const flapY=fold.paths.at(-1)[0][1],r=p.pleat.radius;
      const outline=cut.paths[0],slot=cut.paths.at(-2),arc=sample(cut.paths.at(-1));
      const hinge=arc[0][1],dir=p.direction==='up'?-1:1;
      close(hinge,arc.at(-1)[1]);
      close(hinge+dir*r,arc[16][1]);
      close(bounds(slot).y,2*flapY-hinge);
      close(bounds(slot).x,w/2+w+d);
      close(bounds(slot).w,2*r+2.4);close(bounds(slot).h,1.8);
      assert.equal(cut.openFrom,cut.paths.length-1);
      const svg=svgFile(p);
      assert.equal((svg.match(/<path /g)||[]).length,2);
      assert(!svg.split(' d="')[1].split('"')[0].endsWith('Z'));
      const hand=kind==='grip'?bounds(cut.paths[1]):null;
      for(const [x,y] of arc){
        assert(Math.abs(Math.hypot(x-w/2,y-hinge)-r)<.004);
        assert((y-hinge)*dir>=-1e-8);
        assert(y>=flapY+7&&y<flapY+p.pleat.length);
        if(hand)assert(y-hand.b>=7.99);
        // From the flat front to upright, the projected outline stays
        // inside the reserved band. At 90° it lies on the slot centre.
        for(const angle of [0,Math.PI/4,Math.PI/2]){
          const foldedY=hinge+(y-hinge)*Math.cos(angle);
          if(angle===Math.PI/2)close(foldedY,2*flapY-bounds(slot).y);
          assert(Math.abs(x-w/2)<=r+1e-7);
          const onLid=[x+w+d,2*flapY-foldedY];
          assert(onLid[1]>0);
        }
      }
      for(const point of [...slot,...arc.map(([x,y])=>[x+w+d,2*flapY-y])]){
        assert(point[1]<flapY-5);
        for(let i=1;i<=((kind==='grip')?4:64);i++){
          const clearance=segmentDistance(point,outline[i],outline[i+1]);
          edgeClearance=Math.min(edgeClearance,clearance);
          assert(clearance>4);
        }
        const offset=Math.abs(point[0]-bounds(slot).x);
        const edge=kind==='grip'?offset*2/w*(flapY-p.pleat.high-10):
          flapY*(1-Math.sqrt(1-(2*offset/w)**2));
        assert(point[1]>edge);
        assert(offset<(w-d)/2-2);
        if(hand)assert(point[1]<bounds(cut.paths[3]).t-6);
      }
      locks++;
    }
  }
}
console.log(locks+' Verschlüsse geprüft · kleinster gemessener Klappenrand '+edgeClearance.toFixed(2)+' mm');

// Map the four cut flaps into a common bottom plane. All measurements
// below use exported path endpoints, not the generator's design ratios.
let snaps=0;
for(const kind of ['grip','round'])
for(const [w,d] of [[60,30],[60,32],[85,40],[93,46.5],[3.66*25.4,1.83*25.4],[228,200],[300,30],[300,200]])
for(const h of [30,117.1,4.61*25.4,500])
for(const pleat of ['floor',undefined,999])
for(const direction of ['down','up']){
  const p=pattern(kind,w,h,d,null,{pleat,size:120,direction});
  checkBox(p);
  const [cut,fold]=p.layers,outline=cut.paths[0],edge=2*(w+d),c=w+d;
  const top=fold.paths.at(-1)[0][1],y=fold.paths[4][0][1];
  close(y-top,p.total);
  if(pleat==='floor'){
    if(h>=117&&d<50)close(p.total,h);
    for(const i of [6,8]){
      const [a,b,z]=fold.paths[i];
      close(a[1],y);close(z[1],y);close(y-b[1],d/2);
      close(b[0]-a[0],d/2);close(z[0]-b[0],d/2);
      assert(b[1]>=2*top+2.99);
    }
  }
  const point=i=>outline.at(i).slice(-2);
  const front=i=>[point(i)[0],point(i)[1]-y];
  const rear=i=>[point(i)[0]-c,d-(point(i)[1]-y)];
  const sideA=i=>[point(i)[1]-y,edge-point(i)[0]];
  const sideB=i=>[w-(point(i)[1]-y),point(i)[0]-w];
  for(const [a,b] of [[-22,-9],[-21,-10],[-20,-11]]){
    close(sideA(a)[0]+sideB(b)[0],w);close(sideA(a)[1],sideB(b)[1]);
  }
  for(const [corner,valley,nose,neck,tip,sign] of [
    [front(-4),sideA(-22),sideA(-21),rear(-13),rear(-15),1],
    [front(-5),sideB(-9),sideB(-10),rear(-18),rear(-16),-1]]){
    close(corner[0],valley[0]);close(corner[1],valley[1]);
    close(nose[1],corner[1]);assert(sign*(nose[0]-corner[0])>5);
    close(sign*(neck[0]-corner[0]),.8);close(neck[1]-corner[1],1);
    assert(corner[1]-tip[1]>5);
  }
  assert(sideB(-10)[0]-sideA(-21)[0]>4);
  const slots=cut.paths.slice(kind==='grip'?4:1,-2).map(bounds);
  assert(slots.length>=2);
  const root=outline.findIndex(([x])=>x===edge)+2;
  for(const [i,s] of slots.entries()){
    const points=outline.slice(root+i*8,root+i*8+8);
    const head=bounds(points),stem=bounds([points[1],points[6]]);
    close(s.y,head.y);close(s.y,stem.y);
    assert(s.l>6&&s.r<stem.x-edge&&head.r-edge<d/2);
    assert(head.h>s.h+2&&s.h>stem.h+2&&points[4][1]-points[3][1]<s.h);
    assert(head.t-top>=7&&y-head.b>=7);
    if(i)assert(s.y-slots[i-1].y<=55.001&&s.y-slots[i-1].y>20);
    if(kind==='grip')assert(bounds(cut.paths[1]).l>head.r-edge+3);
  }
  snaps++;
}
console.log(snaps+' Steckböden und Seitennähte geprüft');
