"use strict";
// Millimetres. [x,y] is an endpoint. Six coordinates describe
// a cubic Bézier segment (two control points followed by the endpoint).
function pattern(kind,w,h,d,heart,options={}) {
  if(kind==='pillow')return pillowBox(w,h,d);
  if(kind==='drawer')return drawerBox(w,h,d);
  const size=featureSize(kind,w,h,d,options.size)?.value;
  if(kind==='giftEnvelope')return giftEnvelope(w,h);
  if(kind==='tuckEnvelope')return tuckEnvelope(w,h);
  if(kind==='heartWrap')return options.closure==='interlock'?interlockWrap(w,h,size):heartWrap(w,h,size);
  if(kind==='envelope')return envelopePattern(w,h,heart);
  if(kind==='arch')return archPattern(w,h,d,size);
  if(kind==='grip'||kind==='round')return pleated(kind,w,h,d,size,options.pleat,options.direction);
  const tab=Math.min(12,d*.45), tuck=Math.min(h*.4,w*.4,30);
  const top=kind==='flap'?d+tuck:0;
  const a=tab,b=a+w,c=b+d,e=c+w,end=e+d,y=top+h;
  const inset=Math.min(3,d*.1), side=Math.min(w*.46,d*.75);
  const border=[[0,top+tab*.4],[a,top],[c,top]];
  if(top){
    border.push([c,tuck],[c+1,tuck],[c+1+tuck*.22,0],[e-1-tuck*.22,0],
      [e-1,tuck],[e,tuck],[e,top]);
  }
  border.push([end,top],[end,y]);
  const folds=[a,b,c,e].map(x=>[[x,top],[x,y]]);
  if(top)folds.push([[c,top],[e,top]],[[c+1,tuck],[e-1,tuck]]);
  folds.push([[a,y],[end,y]]);
  for(const [right,left,length] of [[end,e,side],[e,c,d],[c,b,side],[b,a,d]]){
    border.push([right-inset,y+length],[left+inset,y+length],[left,y]);
  }
  border.push([0,y-tab*.4]);
  const cut=[border];
  const p={width:end,height:y+d, layers:layersFor(cut,folds)};
  if(kind==='flap'&&options.slot){
    // After both folds the wide flap ends at top+tuck. Keep the
    // uncut base 2 mm lower so the free edge slips behind the lip.
    const cx=a+w/2,base=top+tuck+2,r=Math.min(14,w*.2,tuck*.55);
    p.layers[0].openFrom=cut.length;
    cut.push([[cx-r,base],...thumbNotch(cx,base,r,1,-1)]);
  }
  if(kind==='cord'){
    p.cord={spacing:w*.52,drop:Math.min(12,h*.2)};
    const r=Math.min(2.5,w/18,h/22);
    for(const start of [a,c])for(const x of [start+(w-p.cord.spacing)/2,start+(w+p.cord.spacing)/2]){
      cut.push(Array.from({length:64},(_,i)=>{
        const angle=i*Math.PI/32;
        return [x+r*Math.cos(angle),top+p.cord.drop+r*Math.sin(angle)];
      }));
    }
  }
  return kind==='open'&&options.lid?addLid(p,w,h,d):p;
}
function layersFor(cut,folds){
  return [
    {id:'Schneiden',color:'#263d36',paths:cut,closed:true},
    {id:'Falzen_Praegen',color:'#3378bd',paths:folds,closed:false},
  ];
}
const n=v=>Number(v.toFixed(5));
// An open subpath must stay open in every export, even within a
// compound cut path containing a closed outer boundary.
function closedPath(layer,index){
  return layer.closed && index < (layer.openFrom ?? Infinity);
}
function drawing(p,preview=false){
  return p.layers.map((layer,i)=>{
    const {id,color,paths}=layer;
    if(!paths.length)return '';
    const data=paths.map((points,index)=>points.map((pt,j)=>
      (j===0?'M':pt.length===6?'C':'L')+pt.map(n).join(' ')).join(' ')+(closedPath(layer,index)?' Z':'')).join(' ');
    const style=preview?(' vector-effect="non-scaling-stroke" stroke-width="1.6"'+
      (i===2?' fill="#f3c6d9" fill-rule="evenodd"':'')+(i===1?' stroke-dasharray="6 5"':'')+(i===0?` fill="#ffebce" fill-rule="${layer.openFrom==null?'evenodd':'nonzero'}"`:'')):' stroke-width="0.2"';
    return '<g id="'+id+'"><path stroke="'+color+'"'+style+' d="'+data+'"/></g>';
  }).join('');
}
function svgFile(p,margin=0){
  const w=n(p.width+2*margin),h=n(p.height+2*margin);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${-margin} ${-margin} ${w} ${h}" fill="none" stroke-linejoin="round">${drawing(p)}</svg>`;
}
// On a selected sticker sheet the page must equal the paper size.
 // Plain patterns retain the original 5 mm print margin.
function pdfFile(p){
  const margin=p.stickerSheet?0:5;
  const unit=72/25.4, width=n((p.width+2*margin)*unit),height=n((p.height+2*margin)*unit);
  let stream='1 j 0.57 w\n';
  for(const layer of p.layers){
    stream+=layer.color.slice(1).match(/../g).map(v=>n(parseInt(v,16)/255)).join(' ')+' RG\n';
    stream+=layer.id==='Falzen_Praegen'?'[6 4] 0 d\n':'[] 0 d\n';
    for(const [index,points] of layer.paths.entries()){
      points.forEach((point,i)=>{
        const coords=point.map((v,k)=>n(k%2?height-(margin+v)*unit:(margin+v)*unit));
        stream+=coords.join(' ')+(i===0?' m\n':point.length===6?' c\n':' l\n');
      });
      stream+=closedPath(layer,index)?'s\n':'S\n';
    }
  }
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << >> /Contents 4 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`];
  return pdfObjects(objs);
}
function pdfImage(art){
    const bytes=atob(art.toDataURL('image/jpeg',.98).split(',')[1]);
    const hex=Array.from(bytes,b=>b.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'>';
    return `<< /Type /XObject /Subtype /Image /Width ${art.width} /Height ${art.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${hex.length} >>\nstream\n${hex}\nendstream`;
}
function pdfObjects(objs){
  let file='%PDF-1.4\n',xref='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n';
  objs.forEach((obj,i)=>{
    xref+=String(file.length).padStart(10,'0')+' 00000 n \n';
    file+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  return file+xref+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF\n';
}
