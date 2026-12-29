"use strict";
const pi=Math.PI;
function arc(x,y,rx,ry,start,end,count=40){
  return Array.from({length:count+1},(_,i)=>{
    const t=start+(end-start)*i/count;
    return [x+rx*Math.cos(t),y+ry*Math.sin(t)];
  });
}
function capsule(x,y,width,height){
  const r=height/2,k=width/2-r;
  return [...arc(x+k,y,r,r,-pi/2,pi/2,20),...arc(x-k,y,r,r,pi/2,1.5*pi,20)];
}
function capacityHeight(ml,w,d){
  return Math.max(30,Math.ceil(ml*10000/(w*d))/10);
}
// Floor spans x=0..w and y=0..d before translation. The two bands
// each follow one vertical wall and a quarter circle up to the crown.
function archPattern(w,h,d,diameter){
  const r=w/2,run=h+pi*r/2,ring=diameter/2+Math.min(8,4+diameter*.1),neck=ring*.72;
  const overlap=Math.min(18,.36*w),glue=Math.min(10,d*.2),mid=d/2;
  const rise=2*ring+2,base=run+rise,offset=h+r;
  const end=[[0,0],[-glue,-3],[-glue,3-h],
    ...arc(r,-h,r,r,pi,2*pi,72),[w+glue,3-h],[w+glue,-3],[w,0]];
  const right=w+run;
  const border=[...end,[right+overlap-3,0],[right+overlap,3],
    [right+overlap,d-3],[right+overlap-3,d],
    ...end.slice().reverse().map(([x,y])=>[x,d-y]),
    [-run,d],[-run,mid+neck],
    ...arc(-run-ring-2,mid,ring,ring,pi*.25,pi*1.75,72),
    [-run,mid-neck],[-run,0]];
  const hole=arc(-run-ring-2,mid,diameter/2,diameter/2,0,2*pi,64).slice(0,-1);
  const slot=capsule(mid,right,2*ring+2,1.6).map(([y,x])=>[x,y]);
  const folds=[[[0,0],[w,0]],[[0,d],[w,d]],[[-run,mid-neck],[-run,mid+neck]]];
  for(const x of [0,w])folds.push([[x,-h],[x,d+h]]);
  const move=paths=>paths.map(path=>path.map(([x,y])=>[x+base,y+offset]));
  return {width:base+right+overlap,height:d+2*offset,total:h+r+rise,
    layers:layersFor(move([border,hole,slot]),move(folds))};
}
// Floor coordinates: y runs from front to back, x from the nearest
// side towards the centre. Unroll the same hook in opposite directions.
function snapFloor(w,d,y){
  const shoulder=Math.min(.37*d,.22*w),reach=Math.min(.61*d,.46*w);
  const a=shoulder+.8,mid=d/2,tip=.685*d,r=Math.min(4,d*.075);
  const c=w+d,e=c+w,end=e+d;
  const valley=[mid,shoulder],nose=[mid,reach];
  const sweep=[[.21*d,.04*d],[.35*d,shoulder*.81]];
  const hook=[[.34*d,shoulder+1],[.33*d,reach]];
  function wing(start,sign){
    const map=([v,u])=>[start+sign*v,y+u];
    const curve=(u,v,t)=>[...map(u),...map(v),...map(t)];
    return sign<0?
      [curve(...sweep,valley),curve(...hook,nose),map([d,reach]),map([d,0])]:
      [map([d,reach]),map(nose),curve(hook[1],hook[0],valley),curve(sweep[1],sweep[0],[0,0])];
  }
  const left=c+a,right=e-a,k=.55228475*r,t=y+tip;
  return [
    ...wing(end,-1),
    [right,y+mid-1],[right,t-r],[right,t-r+k,right-r+k,t,right-r,t],
    [left+r,t],[left+r-k,t,left,t-r+k,left,t-r],[left,y+mid-1],[c,y],
    ...wing(w,1),
    [w,t],[w-shoulder,t],[w-shoulder,y+mid],[shoulder,y+mid],[shoulder,t],[0,t],[0,y]
  ];
}

// Narrow inner strip with flexible barbs. Slot centres are measured
// from the front edge that meets the strip's fold when wrapped.
function snapSeam(edge,top,body){
  const count=1+Math.ceil((body-30)/55),slots=[],border=[[edge+4,top+4]];
  for(let i=0;i<count;i++){
    const y=top+15+i*(body-30)/(count-1);
    border.push([edge+4,y-5],[edge+8.5,y-5],[edge+9,y-7.5],
      [edge+14,y-3.5],[edge+14,y+3.5],[edge+9,y+7.5],
      [edge+8.5,y+5],[edge+4,y+5]);
    slots.push(capsule(y,7,12.5,1.6).map(([v,u])=>[u,v]).reverse());
  }
  border.push([edge+4,top+body-4],[edge,top+body]);
  return {border,slots};
}

function pleatSettings(kind,w,h,d,hand=0,requested){
  const grip=kind==='grip', radius=Math.min(10,(w-d-6)*.32,w*.105);
  const high=Math.min(26,hand*.38);
  const lock=(grip?high+14:7)+radius,top=lock+(grip?Math.max(14,.14*w):Math.max(10,.12*w));
  // Reserve the entire closure zone. The triangle always occupies
  // a separate half-depth directly above the usable rectangle.
  const base=Math.max(top,d/2);
  const min=Math.ceil(base-1e-8);
  const max=min+Math.ceil(Math.max(40,h*.5+d*.25));
  const auto=Math.ceil(base+h*.18+d*.1-1e-8);
  if(requested==='floor'){
    const body=Math.max(h,55,Math.ceil(top+d/2+3));
    return {top,high,lock,radius,min,max,auto,length:body-d/2,body};
  }
  const length=Math.max(min,Math.min(max,Math.round(requested??auto)));
  return {top,high,lock,radius,min,max,auto,length};
}
function pleated(kind,w,h,d,hand=0,requested,direction='down'){
  const grip=kind==='grip';
  const pleat=pleatSettings(kind,w,h,d,hand,requested);
  const {top,high,lock,radius,length}=pleat;
  const body=pleat.body??(h+d/2+length),floor=top+body;
  const b=w,c=b+d,e=c+w,edge=e+d,front=w/2,back=c+w/2;
  const seam=snapSeam(edge,top,body);
  const folds=[edge,b,c,e].map(x=>[[x,top],[x,floor]]);
  folds.push([[0,floor],[edge,floor]]);
  const lid=grip?[[c,top],[c,top-high-10],[back,0],[e,top-high-10],[e,top]]:
    arc(back,top,w/2,top,pi,2*pi,64);
  const outline=[[0,top],...lid,[edge,top],...seam.border,...snapFloor(w,d,floor)];
  const p={width:edge+14,height:floor+.685*d,layers:layersFor([outline],folds)};
  const [cut,fold]=p.layers;
  for(const x of [b,e]){
    const junction=[x+d/2,top+length],foot=top+length+d/2;
    fold.paths.push([[x+d/2,top],junction],[[x,foot],[...junction],[x+d,foot]]);
  }
  fold.paths.push([[c,top],[e,top]]);
  if(grip)for(const [x,y] of [[front,top+7+high/2],[back,top+7+high/2],[back,top-7-high/2]])
    cut.paths.push(capsule(x,y,hand,high));
  cut.paths.push(...seam.slots);
  // Keep the same vertical footprint. The reflected slot straddles the
  // uncut diameter, with 1.2 mm lateral play and 0.9 mm on either side.
  const up=direction==='up',sign=up?-1:1;
  const anchor=lock+1-(up?0:radius);
  cut.paths.push(capsule(back,top-anchor,2*radius+2.4,1.8));
  // Opposite winding for holes: the preview uses nonzero fill to keep
  // the open semicircular cut attached to the front, just like the SVG.
  for(const hole of cut.paths.slice(1))hole.reverse();
  cut.openFrom=cut.paths.length;
  const hinge=top+anchor;
  cut.paths.push([[front+sign*radius,hinge],...thumbNotch(front,hinge,radius,-sign,sign)]);
  p.direction=up?'up':'down';
  p.pleat=pleat;
  p.total=body;
  return p;
}

// Keep the four score strokes clear of the cut corners.
function envelopeFolds(left,right,top,bottom){
  const gap=.7;
  return [
    ...[top,bottom].map(y=>[[left+gap,y],[right-gap,y]]),
    ...[left,right].map(x=>[[x,top+gap],[x,bottom-gap]])
  ];
}

// Outside view. Both side tabs and the lower back panel fold behind
// the central front. The shorter back leaves a lip for inserting a card.
function envelopePattern(w,h,heart='none'){
  const width=w+4,height=h+4,tab=Math.min(8,width*.18);
  const flap=Math.min(32,height*.28),taper=Math.min(width*.24,flap*.7);
  const left=tab,right=left+width,bottom=flap+height,end=bottom+height-3;
  const outline=[[left,flap],[left+taper,0],[right-taper,0],[right,flap],
    [right+tab,flap+4],[right+tab,bottom-4],[right,bottom],
    [right-1,end],[left+1,end],[left,bottom],[0,bottom-4],[0,flap+4]];
  const folds=envelopeFolds(left,right,flap,bottom);
  const cut=[outline];
  if(heart!=='none'){
    const size=Math.min(13,.16*Math.min(width,height));
    const inset=tab+3+size/2;
    const cx=heart==='left'?left+inset:right-inset;
    // Two rounded lobes and a pointed base, one closed cut.
    const half=Array.from({length:33},(_,i)=>{
      const t=i/32,u=1-t;
      return [size*(3*u*u*t*.31+3*u*t*t*.94),
        bottom-6-size*(u*u*u*.72+3*u*u*t*1.25+3*u*t*t*.61)];
    });
    const full=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
    cut.push(full.map(([x,y])=>[cx+x,y]));
  }
  return {width:right+tab,height:end,finished:[width,height],layers:layersFor(cut,folds)};
}

// One lobe in closed coordinates. x measures distance from the hinge,
// y distance from the horizontal centre line (positive towards the tip).
function lobe(size,span){
  const curve=Array.from({length:49},(_,i)=>{
    const t=i/48,u=1-t;
    return [3*t*u*(.42*u+.82*t),
      size*(-.21*u**3-3*.65*u*u*t-3*.19*u*t*t+.36*t**3)];
  });
  const peak=Math.max(...curve.map(pt=>pt[0]));
  return curve.map(([x,y])=>[x*span/peak,y]);
}

// The fixed bridge stays in the lower flap. Two opposing relief cuts
// free the lobes but leave each attached along its own vertical hinge.
function heartWrap(w,h,size){
  const W=w+4,H=h+4,side=.39*W;
  const bridge=Math.max(3,Math.min(11,size*.15)),span=(size-bridge)/2;
  const curve=lobe(size,span);
  // Size the two elliptical flaps for the entire heart, including
  // the waste strips, even on narrow portrait envelopes.
  const extent=sign=>Math.max(...curve.map(([x,y])=>{
    const radial=(x*(1+.55/span)+bridge/2)/(W/2-2);
    return 3+(H/2+sign*y*(1+1.9/size))/Math.sqrt(1-radial**2);
  }));
  const top=Math.max(.66*H+.30*size,extent(1));
  const reach=Math.max(.65*H+.30*size,extent(-1));
  const left=side,right=left+W,cx=left+W/2,bottom=top+H;
  const outline=[
    ...arc(cx,top,W/2,top,pi,2*pi,80),
    ...arc(right,top+H/2,side,H/2,-pi/2,pi/2,64).slice(1),
    ...arc(cx,bottom,W/2,reach,0,pi,80).slice(1),
    ...arc(left,top+H/2,side,H/2,pi/2,1.5*pi,64).slice(1,-1)
  ];
  const folds=envelopeFolds(left,right,top,bottom);
  // A point (y,z) in the standing wing crosses the rotating lid at
  // distance hypot(y,z) from the lid hinge. Include the whole sweep.
  const near=Math.min(...curve.map(([,y])=>H/2+y))-1.2;
  const far=Math.max(...curve.map(([z,y])=>Math.hypot(H/2+y,z)))+1.2;
  const width=bridge+2.4;
  const slot=capsule(top-(near+far)/2,cx,far-near+width,width).map(([y,x])=>[x,y]);
  const cut=[outline,slot];
  for(const sign of [-1,1]){
    const axis=cx+sign*bridge/2;
    const edge=curve.map(([x,y])=>[axis+sign*x,bottom+H/2-y]);
    const waste=curve.map(([x,y])=>[axis+sign*x*(1+.55/span),bottom+H/2-y*(1+1.9/size)]);
    cut.push([...edge,...waste.reverse()]);
    folds.push([[axis,edge[0][1]-.35],[axis,edge.at(-1)[1]+.35]]);
  }
  return {width:right+side,height:bottom+reach,finished:[W,H],layers:layersFor(cut,folds)};
}

// Each side carries the opposite half of the closed heart. These open
// notches are part of the outer contour, not two enclosed slot holes.
function interlockWrap(w,h,size){
  const W=w+4,H=h+4,top=.59*H,side=(W+size)/2;
  const left=side,right=left+W,cx=left+W/2,bottom=top+H,cy=top+H/2;
  const gap=.45,meet=.075*size;
  const curve=lobe(size,size/2-gap);
  function wing(sign){
    const seam=cx+sign*W;
    const edge=curve.map(([x,y])=>[seam+sign*(x+gap),cy+y]);
    const notch=(mouth,tip)=>[
      [seam-sign*gap,cy+mouth],[seam-sign*gap,cy+tip],
      [seam+sign*gap,cy+tip],[seam+sign*gap,cy+mouth]
    ];
    // Right flap opens at the top, left flap at the bottom.
    return sign===1?[...notch(curve[0][1],meet+.5),...edge.slice(1)]:
      [...notch(curve.at(-1)[1],meet-.5),...edge.reverse().slice(1)];
  }
  const outline=[[left,top],[cx-.06*W,0],[cx+.06*W,0],[right,top],
    ...wing(1),[right,bottom],[cx+.06*W,bottom+top],[cx-.06*W,bottom+top],
    [left,bottom],...wing(-1)];
  return {width:right+side,height:bottom+top,finished:[W,H],
    layers:layersFor([outline],envelopeFolds(left,right,top,bottom))};
}

// Diagonal side wings and a broad lower flap form a glued pocket.
function giftEnvelope(w,h){
  const W=w+4,H=h+4,side=.49*W,top=.72*H;
  const left=side,right=left+W,cx=left+W/2,bottom=top+H,end=bottom+.58*H;
  // Quadratic cap tangent to the two straight edges of the lid.
  const cap=Array.from({length:25},(_,i)=>{
    const t=i/12-1;
    return [cx+.07*W*t,top*.07/.93*t*t];
  });
  const outline=[[left,top],...cap,[right,top],[right+side,top+H/2],
    [right,bottom],[cx+.16*W,end],[cx-.16*W,end],[left,bottom],[0,top+H/2]];
  return {width:right+side,height:end,finished:[W,H],
    layers:layersFor([outline],envelopeFolds(left,right,top,bottom))};
}

// The top tongue passes under the lower flap at the reflected slot.
function tuckEnvelope(w,h){
  const W=w+4,H=h+4,side=.34*W,half=Math.min(19,W*.115);
  const reach=H*.585,length=Math.min(22,H*.16,half*1.35);
  const left=side,right=left+W,cx=left+W/2,top=reach+length,bottom=top+H;
  const outline=[
    ...arc(cx-half,top,W/2-half,reach,pi,1.5*pi),
    ...arc(cx,length,half,length,pi,2*pi).slice(1),
    ...arc(cx+half,top,W/2-half,reach,1.5*pi,2*pi).slice(1),
    ...arc(right,top+H/2,side,H/2,-pi/2,pi/2,64).slice(1),
    ...arc(cx,bottom,W/2,.53*H,0,pi,72).slice(1),
    ...arc(left,top+H/2,side,H/2,pi/2,1.5*pi,64).slice(1,-1)
  ];
  const slot=capsule(cx,bottom+H-reach,2*half+2,1.5);
  return {width:right+side,height:bottom+.53*H,finished:[W,H],
    layers:layersFor([outline,slot],envelopeFolds(left,right,top,bottom))};
}

// Slider limits in millimetres. Leave 3 mm to either side of the
// handle slot and the folded gussets; reserve 2 mm slot clearance.
function featureSize(kind,w,h,d,requested){
  let min,max,initial;
  if(kind==='arch'){
    min=8;max=Math.min(65,(d-16)/1.2);initial=Math.min(27,.43*d);
  }else if(kind==='grip'){
    min=16;max=Math.min(120,w-d-6);initial=Math.min(72,w*.52);
  }else if(kind==='heartWrap'){
    min=16;max=Math.min(100,(w+4)*.51,(h+4)*.5);
    initial=Math.min(43,(w+4)*.32,(h+4)*.34);
  }else return null;
  max=Math.floor(max+1e-8);
  const value=Math.max(min,Math.min(max,Math.round(requested??initial)));
  return {min,max,value};
}

// Separate shallow tray. The four corner tabs fold behind the short walls.
function addLid(p,w,h,d){
  const W=w+2,D=d+2,rim=Math.min(18,h*.26,W*.28);
  appendTray(p,W,D,rim);
  p.lid={W,D,rim};
  return p;
}
function appendTray(p,W,D,rim){
  const glue=Math.min(11,rim*.8,D*.4),l=rim,r=l+W,t=rim,b=t+D;
  const border=[[l,0],[r,0],[r+glue,1.5],[r+glue,t-1.5],[r,t],
    [r+rim,t],[r+rim,b],[r,b],[r+glue,b+1.5],[r+glue,b+rim-1.5],
    [r,b+rim],[l,b+rim],[l-glue,b+rim-1.5],[l-glue,b+1.5],[l,b],
    [0,b],[0,t],[l,t],[l-glue,t-1.5],[l-glue,1.5]];
  const folds=[[[l,0],[l,b+rim]],[[r,0],[r,b+rim]],[[l,t],[r,t]],[[l,b],[r,b]]];
  const dx=(p.width-W-2*rim)/2,dy=p.height+6;
  const move=points=>points.map(([x,y])=>[x+dx,y+dy]);
  p.layers[0].paths.push(move(border));
  p.layers[1].paths.push(...folds.map(move));
  p.height=dy+b+rim;
}

// Approximate the length of a half ellipse from hole to hole.
function cordEstimate(p,rise,allowance){
  const {spacing,drop}=p.cord;
  const a=spacing/2,b=rise+drop;
  const q=((a-b)/(a+b))**2;
  const curve=Math.PI*(a+b)/2*(1+3*q/(10+Math.sqrt(4-3*q)));
  const each=Math.ceil(curve+2*allowance);
  return {each,total:2*each};
}

// A semicircular bite into a horizontal edge, drawn as two cubic arcs.
function thumbNotch(x,y,r,dir,inside){
  const k=.5522847498307936,dx=dir*r,dy=inside*r;
  return [[x-dx,y+k*dy,x-k*dx,y+dy,x,y+dy],
    [x+k*dx,y+dy,x+dx,y+k*dy,x+dx,y]];
}

// W is flat panel width. H is the shortest distance between scores.
// Each opposing pair of parabolas forms a lens of centre depth D.
function pillowBox(W,H,D){
  const s=D/2,tab=Math.min(13,W*.16),height=H+2*D;
  const notch=Math.min(10,.12*W,.34*D);
  const cut=[],folds=[[[W,s],[W,height-s]],[[2*W,s],[2*W,height-s]]];
  for(const sign of [1,-1]){
    const y=sign===1?s:height-s,dir=sign;
    for(const panel of sign===1?[0,1]:[1,0]){
      const x=panel*W+(dir===1?0:W);
      // Convert any interval of the outer quadratic exactly to cubic form.
      const point=t=>[x+dir*W*t,y-sign*4*s*t*(1-t)];
      function section(a,b){
        const [u,v]=point(a),[m,n]=point(b),q=(b-a)/3;
        return [u+dir*W*q,v-sign*4*s*(1-2*a)*q,
          m-dir*W*q,n+sign*4*s*(1-2*b)*q,m,n];
      }
      if(!cut.length)cut.push([x,y]);
      if(panel===0){
        const half=notch/W,t=.5-half;
        cut.push(section(0,t),...thumbNotch(W/2,point(t)[1],notch,dir,sign),section(1-t,1));
      }else cut.push(section(0,.5),section(.5,1));
      const control=y+sign*4*s/3;
      folds.push([[x,y],[x+dir*W/3,control,x+dir*2*W/3,control,x+dir*W,y]]);
    }
    if(sign===1){
      // Bevel beyond the slope of the adjacent curved score.
      const trim=tab*2*D/W+1;
      cut.push([2*W+tab,s+trim],[2*W+tab,height-s-trim],[2*W,height-s]);
    }
  }
  // Estimate the chord of a bowed panel of arc length W and sag D/2.
  let lo=0,hi=W;
  for(let i=0;i<36;i++){
    const c=(lo+hi)/2,k=2*D/c;
    const length=c/2*(Math.hypot(1,k)+Math.asinh(k)/k);
    if(length<W)lo=c;else hi=c;
  }
  return {width:2*W+tab,height,layers:layersFor([cut],folds),chord:hi};
}

function drawerBox(w,length,stack){
  const W=w+4,L=length+4,rim=Math.max(6,stack+2);
  // One millimetre on each side and above/below the tray.
  const face=W+2,spine=rim+2,tab=Math.min(12,W*.21);
  const a=tab,b=a+spine,c=b+face,e=c+spine,end=e+face;
  const middle=(b+c)/2,r=Math.min(12,face*.17,L*.18);
  const outline=[[0,3],[a,0],[middle-r,0],...thumbNotch(middle,0,r,1,1),
    [end,0],[end,L],[a,L],[0,L-3]];
  const folds=[a,b,c,e].map(x=>[[x,0],[x,L]]);
  const p={width:end,height:L,layers:layersFor([outline],folds),tray:[W,L,rim],sleeve:[face,L,spine]};
  // Orient the shorter tray dimension vertically, centring both pieces.
  const long=Math.max(L,W),short=Math.min(L,W);
  if(long+2*rim>end){
    p.width=long+2*rim;
    for(const layer of p.layers)for(const path of layer.paths)for(const pt of path)
      for(let i=0;i<pt.length;i+=2)pt[i]+=(p.width-end)/2;
  }
  appendTray(p,long,short,rim);
  return p;
}
