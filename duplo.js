"use strict";
// Normalised cubic shoulders estimated from the end-on photo. Use
// the supplied dimensions for scale, not a pixel-to-mm conversion.
const duCrown=8;
function duShoulder(t,h){
  const u=1-t,run=12-duCrown/2;
  const y=3*u*u*t*.96+3*u*t*t*4.2+t*t*t*run;
  const z=h*(3*u*u*t*.85+3*u*t*t*.825+t*t*t);
  const dy=3*(u*u*.96+2*u*t*3.24+t*t*(run-4.2));
  const dz=3*h*(u*u*.85-2*u*t*.025+t*t*.175);
  return {y,z,dy,dz,ds:Math.hypot(dy,dz)};
}
function duDistance(h,t){
  const step=t/32;
  let sum=0;
  for(let i=0;i<32;i++){
    const a=step*i;
    sum+=duShoulder(a,h).ds+4*duShoulder(a+step/2,h).ds+duShoulder(a+step,h).ds;
  }
  return step*sum/6;
}
function duProfile(cover){
  let lo=1,hi=30;
  for(let i=0;i<30;i++){
    const h=(lo+hi)/2;
    if(2*duDistance(h,1)+duCrown<cover)lo=h;else hi=h;
  }
  const rise=(lo+hi)/2;
  return {rise};
}
function duPattern(length,cover=39,guides=true,angle=75){
  const base=24,tab=9,seam=6.5,flat=(base+cover)/2,edge=base+cover;
  const {rise}=duProfile(cover);
  const rad=angle*Math.PI/180,sin=Math.sin(rad),cot=Math.cos(rad)/sin;
  const setback=rise*cot,face=rise/sin,root=length-setback,heel=root+face,width=heel+tab;
  // Approximate only the end by a trapezoid with the same height,
  // base and wrap length. Leave the printed body smoothly curved.
  // Each side runs inward by u and has length u+d (Pythagoras).
  const centre=base+cover/2,d=(cover-base)/2;
  const u=(rise*rise-d*d)/(2*d),top=base/2-u;
  const outline=[[0,0],[length,0],[length,base]];
  const folds=[[[0,base],[length,base]],[[0,edge],[length,edge]],
    [[root,centre-top],[root,centre+top]],
    [[heel,centre-base/2],[heel,centre+base/2]]];
  // A is the shoulder. B (body corner) and H (hem corner) coincide
  // after closing. AB and AH are equal, so fold on their bisector.
  // Reflect its tip about AH to check clearance from the underside.
  const mx=(face+setback)/2,my=u+d/2;
  const projection=2*(mx*face+my*u)/(face*face+u*u);
  const inwardX=projection*face-mx;
  const scale=Math.min(1,(face-.6)/inwardX);
  for(const sign of [-1,1]){
    const A=[root,centre+sign*top],B=[length,centre+sign*cover/2];
    const H=[heel,centre+sign*base/2];
    const tip=[root+scale*mx,A[1]+sign*scale*my];
    folds.push([A,B],[A,tip],[A,H]);
    if(sign<0){
      if(scale<1)outline.push(tip);
      outline.push(H,[width,centre-base/2+1.5],[width,centre+base/2-1.5]);
    }else{
      outline.push(H);
      if(scale<1)outline.push(tip);
      outline.push(B);
    }
  }
  outline.push([length-2,edge+seam],[2,edge+seam],[0,edge]);
  const layers=layersFor([outline],folds);
  layers[0].color='#727272';
  return {length,cover,flat,tab,seam,width,height:edge+seam,base,angle,rise,face,setback,
    artTop:centre-flat/2,artWidth:root,layers:guides?layers:layers.slice(0,1)};
}
// Use the orientation that fits more copies without scaling the motif.
function duLayout(p,qty){
  if(!Number.isInteger(qty)||qty<1||qty>999)throw RangeError('Stückzahl 1–999');
  return [[210,297],[297,210]].map(([w,h])=>{
    const cols=Math.floor((w-14)/p.width),rows=Math.floor((h-14)/p.height);
    const capacity=cols*rows;
    return {w,h,cols,rows,capacity,pages:Math.ceil(qty/capacity)};
  }).sort((a,b)=>b.capacity-a.capacity)[0];
}
function duPage(p,layout,count){
  const {w,h,cols}=layout,rows=Math.ceil(count/cols);
  const x=(w-Math.min(count,cols)*p.width)/2,y=(h-rows*p.height)/2;
  const copies=[],cuts=[],folds=[];
  const path=p.layers[0].paths[0];
  for(let i=0;i<count;i++){
    const col=i%cols,left=x+col*p.width,top=y+Math.floor(i/cols)*p.height;
    copies.push([left,top]);
    for(let j=0;j<path.length;j++){
      // Adjacent copies meet along the edge of the overlap. The
      // following copy owns that edge. The seam's long edge abuts
      // only the middle of the next row's top edge.
      const [a,b]=path[j].slice(-2),next=path[(j+1)%path.length];
      if(a===p.width&&next[0]===p.width&&col+1<cols&&i+1<count)continue;
      if(b===p.height&&next[1]===p.height&&i+cols<count)continue;
      cuts.push([left+a,top+b,...next.map((v,k)=>v+(k%2?top:left))]);
    }
    for(const [[a,b],[c,d]] of p.layers[1]?.paths??[])
      folds.push([left+a,top+b,left+c,top+d]);
  }
  return {copies,cuts,folds};
}
function duPdf(p,canvas,qty,order=null){
  const images=Array.isArray(canvas)?canvas:[canvas];
  const name=index=>index?'Art'+index:'Art';
  const resources=images.map((_,i)=>'/'+name(i)+' '+(3+i)+' 0 R').join(' ');
  const layout=duLayout(p,qty),unit=72/25.4,pt=v=>n(unit*v);
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','',...images.map(pdfImage)],kids=[];
  for(let i=0;i<layout.pages;i++){
    const count=Math.min(layout.capacity,qty-i*layout.capacity);
    const {copies,cuts,folds}=duPage(p,layout,count);
    let stream='';
    for(const [slot,[x,y]] of copies.entries()){
      const image=name(order?.[i*layout.capacity+slot]??0);
      stream+='q '+[pt(p.artWidth),0,0,pt(p.flat),pt(x),pt(layout.h-y-p.artTop-p.flat)].join(' ')+' cm /'+image+' Do Q\n';
    }
    // Draw the grid last, once per edge, even where white images touch.
    stream+='0.42 G 0.35 w\n';
    for(const [x,y,...rest] of cuts){
      const coords=rest.map((v,k)=>pt(k%2?layout.h-v:v));
      stream+=pt(x)+' '+pt(layout.h-y)+' m '+coords.join(' ')+(rest.length===6?' c S\n':' l S\n');
    }
    if(folds.length){
      stream+='0.48 0.62 0.72 RG 0.30 w [3 3] 0 d\n';
      for(const [x,y,u,v] of folds)stream+=pt(x)+' '+pt(layout.h-y)+' m '+pt(u)+' '+pt(layout.h-v)+' l S\n';
    }
    const id=objs.length+1;
    kids.push(id+' 0 R');
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(layout.w)} ${pt(layout.h)}] /Resources << /XObject << ${resources} >> >> /Contents ${id+1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  return pdfObjects(objs);
}

// Rasterise only the artwork so the chosen local font and the photo
// print the same on another computer. The cut and crease paths stay vector.
function duArtwork(p,opts){
  const {lines,sub,font,color,gold,picture,size}=opts;
  const scale=32,pad=1.6,space=p.artWidth-2*pad-(picture?size+1.5:0);
  const c=document.createElement('canvas');
  c.width=Math.round(p.artWidth*scale);c.height=Math.round(p.flat*scale);
  const ctx=c.getContext('2d');
  ctx.scale(c.width/p.artWidth,c.height/p.flat);
  ctx.fillStyle='white';ctx.fillRect(0,0,p.artWidth,p.flat);
  ctx.translate(0,p.flat/2);
  const fonts=['700 100px GiftbagPoppins,Arial,sans-serif','900 100px "Arial Rounded MT Bold","Avenir Next",Arial,sans-serif',
    'bold 100px Arial,sans-serif','bold 100px "Chalkboard SE","Comic Sans MS",cursive',
    'bold italic 100px Georgia,serif','bold 100px "Courier New",monospace'];
  let smallest=Infinity,printed=Infinity;
  function line(text,y,h){
    if(!text.trim())return;
    ctx.save();ctx.font=fonts[font];
    if(font===0)ctx.letterSpacing="3px";
    // Calibrate to the ink height of a lowercase d, not the em box.
    const ref=ctx.measureText('d'),m=ctx.measureText(text);
    const dh=ref.actualBoundingBoxAscent+ref.actualBoundingBoxDescent;
    const ascent=Math.max(ref.actualBoundingBoxAscent,m.actualBoundingBoxAscent);
    const descent=Math.max(ref.actualBoundingBoxDescent,m.actualBoundingBoxDescent);
    const left=Math.max(0,m.actualBoundingBoxLeft);
    const right=Math.max(m.width,m.actualBoundingBoxRight)+(gold?7:1);
    const fit=space/(left+right);
    // Allow modest horizontal compression before reducing the height.
    const sy=Math.min((opts.target??17.5)/dh,h/(ascent+descent),fit/.68);
    const sx=Math.min(sy,fit);
    printed=Math.min(printed,sy*dh);
    smallest=Math.min(smallest,sy*(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    ctx.translate(pad+sx*left,y+sy*(ascent-descent)/2);
    ctx.scale(sx,sy);ctx.lineJoin='round';
    if(gold){
      ctx.fillStyle='#b69249';ctx.fillText(text,font===0?4.8:6,font===0?0:2);
      ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeText(text,0,0);
    }
    ctx.fillStyle=color;ctx.fillText(text,0,0);
    if(font===1){ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.strokeText(text,0,0)}
    ctx.restore();
  }
  if(lines.length===2){
    const row=p.flat/4;
    line(lines[0],-row,2*row-2);line(lines[1],row,2*row-2);
  }else{
    line(lines[0],sub?-3:0,p.flat-(sub?9:3));
    if(sub){
      ctx.save();
      ctx.font='bold 100px Arial,sans-serif';
      const letters=typeof Intl.Segmenter==='function'?
        Array.from(new Intl.Segmenter('de').segment(sub),s=>s.segment):Array.from(sub);
      const widths=letters.map(ch=>ctx.measureText(ch).width+3);
      const width=widths.reduce((a,b)=>a+b,0);
      const s=Math.min(.032,(space-1.6)/width),span=width*s;
      smallest=Math.min(smallest,s*72);
      ctx.textAlign='center';ctx.fillStyle='#482717';
      let x=-span/2;
      letters.forEach((ch,i)=>{
        const advance=widths[i]*s;x+=advance/2;
        ctx.save();ctx.translate(pad+space/2+x,p.flat/2-2.7-4*x*x/(span*span));
        ctx.rotate(Math.atan(-8*x/(span*span)));ctx.scale(s,s);
        ctx.fillText(ch,0,0);ctx.restore();x+=advance/2;
      });
      ctx.restore();
    }
  }
  if(picture){
    const ratio=size/Math.max(picture.width,picture.height);
    const w=picture.width*ratio,h=picture.height*ratio;
    ctx.drawImage(picture,p.artWidth-pad-(size+w)/2,-h/2,w,h);
  }
  return {canvas:c,space,smallest,printed};
}
function duSvg(p,src,preview=false){
  const lines=drawing(p).replace('id="Falzen_Praegen"', 'id="Falzen_Praegen" stroke-dasharray="1 1" opacity=".55"');
  const margin=preview?2:0;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(p.width+2*margin)}mm" height="${n(p.height+2*margin)}mm" viewBox="${-margin} ${-margin} ${n(p.width+2*margin)} ${n(p.height+2*margin)}" stroke-linejoin="round" fill="none"><image id="Druckmotiv" x="0" y="${p.artTop}" width="${p.artWidth}" height="${p.flat}" preserveAspectRatio="none" xlink:href="${src}"/>${lines}</svg>`;
}
function duShowProfile(p){
  const k=3.1,x=117,y=71,h=p.rise*k,front=x-p.setback*k;
  const r=p.angle*Math.PI/180;
  $('duAngleVal').textContent=p.angle+'°';
  $('duSection').innerHTML=`<svg viewBox="0 0 270 103" role="img" aria-label="Seitenansicht und rechte Stirnseite der Hülle">
  <g stroke="#245641" stroke-width="1.5" fill="#d2e8dd" stroke-linejoin="round">
    <path d="M12 ${y}V${y-h}H${front}L${x} ${y}Z"/>
    <path fill="#f2c689" d="M${x} ${y}h-26A26 26 0 0 1 ${x-26*Math.cos(r)} ${y-26*Math.sin(r)}Z"/>
    <path fill="none" stroke="#ad522a" d="M${front} ${y-h}L${x} ${y}"/>
    <path d="M162 ${y} c${.96*k} ${-.85*h} ${4.2*k} ${-.825*h} ${8*k} ${-h}h${duCrown*k} c${3.8*k} ${.175*h} ${7.04*k} ${.15*h} ${8*k} ${h}Z"/>
  </g><g font-size="12" text-anchor="middle" fill="#193d33">
  <text x="71" y="61" font-weight="700">${p.angle}°</text>
  <text x="64" y="91">Von der Seite</text><text x="199" y="91">Von rechts</text>
  </g></svg>`;
  const mm=v=>fmt(Math.round(v*10)/10)+' mm';
  $('duGeometry').textContent='Winkel zur flachen Unterseite. Bei '+mm(p.rise)+' Höhe endet die Wölbung oben '+mm(p.setback)+' vor der unteren Kante.';
  $('duOverlap').textContent=mm(p.tab);
}
function initDuplo(){
  const form=$('duForm'),status=$('duFileStatus'),hint=status.textContent;
  let picture=null,version=0,net,src;
  document.fonts.load('700 100px GiftbagPoppins').then(()=>{
    if(net&&$('duFont').selectedIndex===0){entries.forEach(item=>item.key=null);render()}
  }).catch(()=>{$('duFont').options[0].textContent='Geometrisch · Ersatzschrift'});
  const mobile=matchMedia('(max-width:730px)');
  function placePreview(){
    if(mobile.matches)form.querySelector('p').after($('duLive'));
    else $('duView').prepend($('duLive'));
  }
  mobile.addEventListener('change',placePreview);
  placePreview();
  // Only the text fields and quantity vary between wrappers.
  const fields=['duFirst','duCount','duSecond','duSub','duQty'];
  const read=()=>Object.fromEntries(fields.map(id=>[id,$(id).value]));
  let entries=[read()],active=0,page=0,order=[];
  function selectText(index){
    active=index;
    for(const id of fields)$(id).value=entries[index][id];
    render();
  }
  $('duAdd').onclick=()=>{
    entries.push({duFirst:'',duCount:'1',duSecond:'',duSub:'',duQty:'1'});
    selectText(entries.length-1);
    $('duFirst').focus();
  };
  $('duDelete').onclick=()=>{
    entries.splice(active,1);
    selectText(Math.min(active,entries.length-1));
  };
  function textList(){
    const many=entries.length>1;
    $('duShared').hidden=$('duDelete').hidden=!many;
    $('duAdd').disabled=entries.length>=8;
    $('duAdd').textContent=entries.length>=8?'8 Texte angelegt':'+ Text hinzufügen';
    $('duQtyLabel').textContent=many?'Stückzahl · Text '+(active+1):'Stückzahl';
    $('duTexts').replaceChildren(...entries.map((item,i)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.setAttribute('aria-pressed',String(i===active));
      btn.textContent=(i+1)+'. '+(item.duFirst.trim()||'Neuer Text')+' · '+(item.duQty||'?')+'×';
      btn.title=btn.textContent;
      btn.onclick=()=>selectText(i);
      return btn;
    }));
  }
  function reset(){
    $('duQty').value=1;$('duGuides').checked=true;form.reset();entries=[read()];active=page=0;version++;picture=null;status.textContent=hint;
    net=src=null;$('duNet').replaceChildren();$('duFace').removeAttribute('src');
  }
  function render(){
    const two=$('duCount').value==='2',size=Number($('duImg').value);
    $('duSecondRow').hidden=!two;$('duSubRow').hidden=two;
    $('duImageRow').hidden=!picture;
    net=duPattern(Number($('duLength').value),Number($('duArc').value),$('duGuides').checked,Number($('duAngle').value));
    $('duArcVal').textContent=fmt(net.cover)+' mm';
    const target=Number($('duHeight').value);
    $('duHeightVal').textContent=fmt(target)+' mm';
    Object.assign(entries[active],read());
    const style={target,size,color:$('duColor').value,font:$('duFont').selectedIndex,gold:$('duGold').checked};
    for(const item of entries){
      const lines=item.duCount==='2'?[item.duFirst,item.duSecond]:[item.duFirst];
      const sub=lines.length===2?'':item.duSub.trim();
      const key=JSON.stringify([lines,sub,style,net.artWidth,net.flat,version,!!picture]);
      if(item.key===key&&item!==entries[active])continue;
      item.art=duArtwork(net,{lines,sub,picture,...style});
      item.src=item.art.canvas.toDataURL();
      item.key=key;
    }
    const {art}=entries[active];
    src=entries[active].src;
    $('duImgVal').textContent=fmt(size)+' mm';
    $('duVal').textContent=fmt(net.length)+' mm';
    $('duSpace').textContent=fmt(art.space)+' mm Textbreite';
    $('duFace').src=src;
    $('duFace').style.marginRight=net.setback/1.15+'%';
    $('duBar').style.setProperty('--slope',net.setback/1.15+'%');
    $('duOriginal').classList.toggle('duRaised',!two&&!!$('duSub').value.trim());
    $('duOriginal').style.width=(115-net.length)/1.15+'%';
    $('duMeasures').textContent=fmt(Math.round(net.width*100)/100)+' × '+fmt(net.height)+' mm';
    const actual=Math.round(art.printed*10)/10;
    $('duFeedback').textContent=art.smallest<1.6?'Sehr kleiner Druck. Bitte Text kürzen.':
      actual<target?'Automatisch verkleinert · „d“ im Druck ca. '+fmt(actual)+' mm hoch.':
      'Das „du“ ist schon auf der Folie und wird nicht mitgedruckt.';
    duShowProfile(net);
    updateSheet();
  }
  function updateSheet(navigate=false){
    entries[active].duQty=$('duQty').value;
    textList();
    const invalid=entries.findIndex(({duQty})=>!Number.isInteger(+duQty)||+duQty<1||+duQty>999);
    const qty=entries.reduce((sum,item)=>sum+Number(item.duQty),0);
    const ok=invalid<0&&qty<=999;
    $('duPdf').disabled=!ok;
    $('duPages').hidden=true;
    if(!ok){
      $('duInfo').textContent=invalid<0?'Maximal 999 Hüllen insgesamt.':
        'Bitte für Text '+(invalid+1)+' eine ganze Stückzahl von 1 bis 999 eingeben.';
      $('duNet').replaceChildren();return;
    }
    order=entries.flatMap((item,i)=>Array(Number(item.duQty)).fill(i));
    const layout=duLayout(net,qty),{w,h,pages,capacity}=layout;
    const multi=entries.length>1;
    if(!navigate)page=Math.floor(order.indexOf(active)/capacity);
    $('duPages').hidden=!multi||pages===1;
    $('duPageNo').textContent='Seite '+(page+1)+' von '+pages;
    $('duPrev').disabled=page===0;
    $('duNext').disabled=page===pages-1;
    $('duPageTitle').textContent=multi||pages===1?'Druckvorschau':qty%capacity?'Erste und letzte Seite':'Alle Seiten gleich';
    $('duInfo').textContent=(multi?qty+' Hüllen · ':'')+pages+(pages===1?' Seite':' Seiten')+' · bis zu '+capacity+' Hüllen pro A4-Blatt';
    const preview=(count,start=0)=>{
      const {copies,cuts,folds}=duPage(net,layout,count);
      return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${count} Hüllen auf A4">
        ${copies.map(([x,y],j)=>`<use href="#duPrintArt${order[start+j]}" x="${x}" y="${y+net.artTop}"/>`).join('')}
        <path fill="none" stroke="#82a1b7" stroke-width=".28" stroke-dasharray="1 1" d="${folds.map(([x,y,u,v])=>'M'+x+' '+y+'L'+u+' '+v).join(' ')}"/>
        <path fill="none" stroke="#777" stroke-width=".35" d="${cuts.map(([x,y,...rest])=>'M'+x+' '+y+(rest.length===6?'C':'L')+rest.join(' ')).join(' ')}"/></svg>`;
    };
    $('duNet').innerHTML=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${entries.map((item,i)=>`<image id="duPrintArt${i}" width="${net.artWidth}" height="${net.flat}" preserveAspectRatio="none" href="${item.src}"/>`).join('')}</defs></svg>`+
      (multi?preview(Math.min(qty-page*capacity,capacity),page*capacity):
        preview(Math.min(qty,capacity))+(pages>1&&qty%capacity?preview(qty%capacity):''));
  }
  $('duPrev').onclick=()=>{page--;updateSheet(true)};
  $('duNext').onclick=()=>{page++;updateSheet(true)};
  $('duGuides').onchange=render;
  $('duQty').oninput=()=>updateSheet();
  for(const btn of $('duStepper').querySelectorAll('button'))btn.onclick=()=>{
    $('duQty').value=Math.min(999,Math.max(1,Math.round($('duQty').valueAsNumber||1)+Number(btn.value)));
    updateSheet();
  };
  form.onsubmit=e=>e.preventDefault();
  form.oninput=e=>{if(e.target.type!=='file')render()};
  $('duFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    const token=++version;
    const url=URL.createObjectURL(file);
    try{
      if(!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error();
      const img=new Image();img.src=url;await img.decode();
      if(token!==version)return;
      picture=img;status.textContent='Proportionen bleiben erhalten. Die Größe gilt für die längere Bildkante.';
      render();
    }catch{
      if(token===version){status.textContent='Bild nicht lesbar. Bitte PNG, JPEG oder WebP wählen.';e.target.value=''}
    }finally{URL.revokeObjectURL(url)}
  };
  $('duRemove').onclick=()=>{
    picture=null;version++;$('duFile').value='';status.textContent=hint;render();
  };
  async function download(type){
    const link=document.createElement('a');
    link.download='DU-PLO-'+net.length+'mm'+(type==='cut'?'-Schnitt.svg':'.'+type);
    let blob;
    if(type==='pdf'){
      const qty=order.length;
      link.download='DU-PLO-'+qty+'x-A4.pdf';
      blob=new Blob([duPdf(net,entries.map(item=>item.art.canvas),qty,order)],{type:'application/pdf'});
    }
    else if(type==='jpg'){
      const image=new Image();
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(duSvg(net,src,true));
      const out=document.createElement('canvas');
      out.width=Math.round((net.width+4)*20);out.height=Math.round((net.height+4)*20);
      await image.decode();
      const ctx=out.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,out.width,out.height);
      ctx.drawImage(image,0,0,out.width,out.height);
      blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.98));
    }else blob=new Blob([type==='cut'?svgFile(net):duSvg(net,src)],{type:'image/svg+xml'});
    link.href=URL.createObjectURL(blob);document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  for(const type of ['pdf','svg','cut','jpg']){
    $('du'+type[0].toUpperCase()+type.slice(1)).onclick=()=>download(type).catch(()=>{
      $('duFeedback').textContent='Export fehlgeschlagen. Versuche ein kleineres Bild.';
    });
  }
  return {render,reset};
}
