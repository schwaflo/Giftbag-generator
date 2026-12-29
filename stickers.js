"use strict";
// Original silhouettes. Coordinates in a 32-unit wide design box.
// The third and fourth fields are the safe centre for a 3 mm hanging hole.
function disk(x,y,r){
  const k=.55228475*r;
  return [[x+r,y],[x+r,y+k,x+k,y+r,x,y+r],[x-k,y+r,x-r,y+k,x-r,y],
    [x-r,y-k,x-k,y-r,x,y-r],[x+k,y-r,x+r,y-k,x+r,y]];
}
const motifs={
  camera:['Kamera',26,16,5,[
    [[0,8],[0,6,1,5,3,5],[8,5],[10,1],[11,0,12,0,13,0],[20,0],[22,0,22,1,23,2],[25,5],[29,5],[31,5,32,6,32,8],[32,23],[32,25,31,26,29,26],[3,26],[1,26,0,25,0,23]],
    disk(16,16,5.8),disk(26.5,9,1.55)]],
  heart:['Herz',30,16,11,[
    [[16,30],[11,26,0,17,0,9],[0,0,10,-3,16,5],[22,-3,32,0,32,9],[32,17,21,26,16,30]]]],
  cat:['Katze',29,16,10,[
    [[0,16],[0,12,1,2,2,1],[4,-1,9,4,11,5],[14,4,18,4,21,5],[23,4,28,-1,30,1],[31,2,32,12,32,16],[32,33,0,33,0,16]],
    disk(9,16,1.65),disk(23,16,1.65),[[13.6,20],[18.4,20],[16,23]]]],
  flower:['Blüte',32,16,5.5,[
    [[16,0],[20,0,22,3,22,6],[28,4,35,11,30,16],[35,21,28,28,22,26],[22,34,10,34,10,26],[4,28,-3,21,2,16],[-3,11,4,4,10,6],[10,3,12,0,16,0]],disk(16,16,4.7)]],
  cloud:['Wolke',22,16,5.5,[
    [[7,22],[-2,22,-2,9,6,9],[7,-2,22,-3,25,8],[34,8,35,22,25,22]],
    disk(10,14,1.5),disk(22,14,1.5)]],
  bunny:['Hase',40,16,19,[
    [[6,17],[-2,-3,11,-7,14,14],[18,14],[21,-7,34,-3,26,17],[38,27,30,40,16,40],[2,40,-6,27,6,17]],
    disk(9,27,1.65),disk(23,27,1.65),disk(16,31,1.55)]],
  star:['Stern',31,16,11,[
    [[14,1.5],[15,-.4,17,-.4,18,1.5],[22,9],[30,10],[32,10,33,12,31,14],[25,20],[26.5,28],[27,31,25,32,23,30.5],[16,27],[9,30.5],[7,32,5,31,5.5,28],[7,20],[1,14],[-1,12,0,10,2,10],[10,9]]]],
  fish:['Fisch',22,13,5.5,[
    [[0,11],[3,-2,17,-3,24,7],[30,3],[32,2,32,4,32,5],[32,17],[32,19,31,20,29,18],[24,15],[17,25,3,24,0,11]],disk(7,11,1.6)]],
  ghost:['Geist',34,16,6.5,[
    [[0,16],[0,-5,32,-5,32,16],[32,31],[32,37,26,30,24,30],[21,30,19,34,16,34],[13,34,11,30,8,30],[6,30,0,37,0,31]],
    disk(10,15,2),disk(22,15,2),disk(16,22,2.4)]],
  mushroom:['Pilz',32,16,5.5,[
    [[0,15],[0,8,6,0,16,0],[26,0,32,8,32,15],[32,20,26,19,22,19],[27,34,22,32,16,32],[10,32,5,34,10,19],[6,19,0,20,0,15]],
    disk(7,13,2.2),disk(16,13,1.9),disk(25,13,2.2)]]
};

// De Casteljau subdivision. When the two controls are within 0.05 mm
// of their chord, the whole curve is inside the same convex capsule.
function contour(path){
  const result=[path[0]];
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  function curve(a,b,c,d){
    const dx=d[0]-a[0],dy=d[1]-a[1];
    const close=p=>{
      const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)<.05;
    };
    if(close(b)&&close(c)){result.push(d);return}
    const ab=mid(a,b),bc=mid(b,c),cd=mid(c,d),u=mid(ab,bc),v=mid(bc,cd),m=mid(u,v);
    curve(a,ab,u,m);curve(m,v,cd,d);
  }
  for(const pt of path.slice(1)){
    if(pt.length===2)result.push(pt);
    else curve(result.at(-1),pt.slice(0,2),pt.slice(2,4),pt.slice(4));
  }
  return result;
}
// Normalize to actual silhouette width and add a small rounding reserve.
function decalShape(key,width,hole){
  const [name,,hx,hy,art]=motifs[key];
  const points=contour(art[0]),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const l=Math.min(...xs),t=Math.min(...ys),scale=width/(Math.max(...xs)-l);
  const paths=art.map(path=>path.map(pt=>pt.map((v,i)=>(v-(i%2?t:l))*scale)));
  if(hole)paths.push(disk((hx-l)*scale,(hy-t)*scale,1.5));
  return {name,paths,w:width,h:(Math.max(...ys)-t)*scale};
}
function stickerBoard(p,width,height){
  // Only outer boundaries count. All internal cut-outs remain occupied.
  const outlines=p.layers[0].paths.slice(0,p.lid||p.tray?2:1).map(contour);
  return {width,height,outlines,items:[]};
}
// Project each solid polygon within a horizontal band onto the x axis.
// Boundary projections plus interior spans cover the entire strip.
function blocked(board,y,h,skip){
  const intervals=[],pad=2.3,low=y-pad,high=y+h+pad,mid=(low+high)/2;
  for(const polygon of board.outlines){
    const crossings=[];
    for(let i=0;i<polygon.length;i++){
      let [x1,y1]=polygon[i],[x2,y2]=polygon[(i+1)%polygon.length];
      if(y1>y2){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1]}
      if(y1>high||y2<low)continue;
      const at=v=>x1+(x2-x1)*(v-y1)/(y2-y1);
      if(y1<=mid&&mid<y2)crossings.push(at(mid));
      const l=y1<low?at(low):x1,r=y2>high?at(high):x2;
      intervals.push([Math.min(l,r)-pad,Math.max(l,r)+pad]);
    }
    crossings.sort((a,b)=>a-b);
    for(let i=1;i<crossings.length;i+=2)intervals.push([crossings[i-1]-pad,crossings[i]+pad]);
  }
  for(const it of board.items)if(it!==skip&&it.y<high&&it.y+it.h>low)
    intervals.push([it.x-pad,it.x+it.w+pad]);
  return intervals;
}
const stickerMargin=2.2;
function fitsSticker(board,it,x,y){
  const m=stickerMargin;
  return x>=m&&y>=m&&x+it.w<=board.width-m&&y+it.h<=board.height-m&&
    blocked(board,y,it.h,it).every(([l,r])=>x>=r||x+it.w<=l);
}
function locateSticker(board,it){
  if(fitsSticker(board,it,it.x,it.y))return true;
  const m=stickerMargin;
  for(let y=m;y+it.h<=board.height-m;y+=1){
    let x=m;
    for(const [l,r] of blocked(board,y,it.h,it).sort((a,b)=>a[0]-b[0])){
      if(x+it.w<=l)break;
      x=Math.max(x,r);
    }
    if(x+it.w<=board.width-m){
      it.x=x;it.y=y;return true;
    }
  }
  return false;
}
function stickerPaths(it){
  return it.paths.map(path=>path.map(pt=>pt.map((v,i)=>v+(i%2?it.y:it.x))));
}
function withStickers(p,board){
  if(!board.items.length)return p;
  const layer={id:'Sticker',closed:true,color:'#ad4a72',paths:board.items.flatMap(stickerPaths)};
  return {...p,stickerSheet:true,width:board.width,height:board.height,layers:[...p.layers,layer]};
}
