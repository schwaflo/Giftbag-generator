"use strict";
let stickerItems=[],selectedItem=null,paperBoard=null,stickerMessage='',dragSticker=null;
function panelOpen(){return !$('stickerPanel').hidden}
function notifySticker(message){
  stickerMessage=message;
  $('placement').textContent=message;
}
function resetStickers(){
  stickerItems=[];selectedItem=null;paperBoard=null;dragSticker=null;
  $('paperSize').value='fit';$('paperW').value=$('paperH').value=320;
  $('stickerPanel').hidden=true;$('stickers').setAttribute('aria-expanded','false');
  $('stickerWidth').value=28;$('tagHole').checked=false;
  notifySticker('');
}
function updatePicker(){
  const picker=$('pickSticker');
  picker.replaceChildren(new Option('Neuer Sticker','-1'),...stickerItems.map((it,i)=>
    new Option((it.pending?'⚠ ':'')+(i+1)+' · '+it.name+' · '+it.w+' mm',i)));
  picker.value=String(stickerItems.indexOf(selectedItem));
  $('removeSticker').disabled=!selectedItem;
  if(selectedItem){
    $('stickerWidth').value=selectedItem.w;
    $('tagHole').checked=selectedItem.hole;
  }
  $('stickerSlider').min=$('stickerWidth').min=$('tagHole').checked?26:18;
  $('stickerSlider').value=$('stickerWidth').value;
}
function setDownloadState(disabled){
  for(const id of ['svg','pdf','jpg'])$(id).disabled=disabled;
}
function prepareSheet(p){
  const show=panelOpen()||stickerItems.length>0;
  let width=p.width,height=p.height,warning='';
  const paper=$('paperSize').value;
  $('paperFields').hidden=paper!=='free';
  if(show&&paper==='free'){
    width=$('paperW').valueAsNumber;height=$('paperH').valueAsNumber;
    if(!['paperW','paperH'].every(id=>$(id).value&&$(id).validity.valid))
      warning='Papiermaße von 30 bis 2.000 mm mit höchstens einer Nachkommastelle eingeben.';
  }else if(show&&paper!=='fit')[width,height]=paper.split('x').map(Number);
  if(!warning&&(width+1e-7<p.width||height+1e-7<p.height))
    warning='Papier zu klein. Benötigt werden mindestens '+fmt(p.width)+' × '+fmt(p.height)+' mm. Der Zuschnitt bleibt unverändert.';
  paperBoard=show&&!warning?stickerBoard(p,width,height):null;
  if(paperBoard){
    // Retain all still-valid positions before searching for displaced pieces.
    const displaced=[];
    for(const it of stickerItems){
      if(fitsSticker(paperBoard,it,it.x,it.y))paperBoard.items.push(it);
      else displaced.push(it);
    }
    for(const it of displaced.sort((a,b)=>b.w*b.h-a.w*a.h)){
      if(locateSticker(paperBoard,it))paperBoard.items.push(it);
    }
  }
  for(const it of stickerItems)it.pending=!paperBoard?.items.includes(it);
  const missing=stickerItems.filter(it=>it.pending).length;
  if(!warning&&missing)warning=missing+' Sticker ohne Platz. Bitte verkleinern, entfernen oder Papier vergrößern.';
  $('paperInfo').textContent=warning&&!paperBoard?'':show?'Bogen '+fmt(width)+' × '+fmt(height)+' mm · '+(stickerItems.length?'Zuschnitt '+fmt(p.width)+' × '+fmt(p.height)+' mm':'Ohne Sticker wird nur der Zuschnitt exportiert.'):'';
  $('placement').textContent=warning||stickerMessage;
  $('stickers').lastChild.textContent='Sticker'+(stickerItems.length?' ('+stickerItems.length+')':'');
  $('stickerKey').hidden=!paperBoard?.items.length;
  $('layerInfo').textContent=stickerItems.length?'SVG · Schneiden, Falzen / Prägen und Sticker':'SVG mit zwei Ebenen · Schneiden und Falzen / Prägen';
  $('stickers').title=warning;
  for(const button of $('palette').children)button.disabled=!paperBoard;
  $('removeSticker').disabled=!selectedItem;
  setDownloadState(!!missing);
  if(missing&&!panelOpen())$('status').textContent=warning+' Öffne „Sticker“.';
  updatePicker();
  return paperBoard?withStickers(p,paperBoard):p;
}
function stickerHandles(){
  if(!paperBoard)return '';
  return paperBoard.items.map(it=>`<rect data-sticker="${stickerItems.indexOf(it)}" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="transparent" ${it===selectedItem&&panelOpen()?'stroke="#ad4a72" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"':''}/>`).join('');
}
function changeSticker(key){
  const hole=$('tagHole').checked,w=$('stickerWidth').valueAsNumber;
  const min=hole?26:18;
  if(!Number.isInteger(w)||w<min||w>80){
    notifySticker('Breite von '+min+' bis 80 mm in ganzen Millimetern wählen.');return;
  }
  const editing=!key&&selectedItem;
  if(!key&&!editing){notifySticker('');return}
  if(!paperBoard)return;
  const it={key:key||editing.key,hole,...decalShape(key||editing.key,w,hole)};
  if(editing){
    it.x=editing.x;it.y=editing.y;
    paperBoard.items=paperBoard.items.filter(item=>item!==editing);
  }
  if(!locateSticker(paperBoard,it)){
    notifySticker('Kein freier Platz für '+it.name+' mit '+w+' mm. Kleinere Breite oder größeres Papier wählen.');
    if(editing)render();
    return;
  }
  if(editing)stickerItems[stickerItems.indexOf(editing)]=it;
  else stickerItems.push(it);
  selectedItem=it;notifySticker('');render();
}
function initStickers(){
  for(const [key,[name]] of Object.entries(motifs)){
    const button=document.createElement('button'),art=decalShape(key,32,false);
    button.id='add-'+key;
    button.title=name+' hinzufügen';
    const paths=art.paths.map(path=>path.map((pt,i)=>(i?pt.length===6?'C':'L':'M')+pt.map(n).join(' ')).join(' ')+'Z').join(' ');
    button.innerHTML=`<svg viewBox="-1 -1 34 ${art.h+2}" aria-hidden="true"><path fill-rule="evenodd" d="${paths}"/></svg>${name}`;
    button.onclick=()=>changeSticker(key);
    $('palette').append(button);
  }
  $('stickers').onclick=()=>{
    $('stickerPanel').hidden=panelOpen();
    $('stickers').setAttribute('aria-expanded',String(panelOpen()));
    notifySticker('');render();
    if(panelOpen())$('stickerPanel').scrollIntoView({block:'nearest'});
  };
  for(const id of ['paperSize','paperW','paperH'])$(id).oninput=()=>{notifySticker('');render()};
  $('pickSticker').onchange=()=>{
    selectedItem=stickerItems[+$('pickSticker').value]||null;notifySticker('');render();
  };
  $('removeSticker').onclick=()=>{
    stickerItems=stickerItems.filter(it=>it!==selectedItem);
    selectedItem=null;notifySticker('');render();
  };
  $('tagHole').onchange=()=>{
    if($('tagHole').checked&&+$('stickerWidth').value<26)$('stickerWidth').value=26;
    $('stickerWidth').min=$('stickerSlider').min=$('tagHole').checked?26:18;
    $('stickerSlider').value=$('stickerWidth').value;changeSticker();
  };
  $('stickerSlider').oninput=()=>{$('stickerWidth').value=$('stickerSlider').value;changeSticker()};
  $('stickerWidth').onchange=()=>{$('stickerSlider').value=$('stickerWidth').value;changeSticker()};
  function position(e){
    return new DOMPoint(e.clientX,e.clientY).matrixTransform($('sheet').firstElementChild.getScreenCTM().inverse());
  }
  $('sheet').addEventListener('pointerdown',e=>{
    if(!e.target.hasAttribute('data-sticker')||e.button!==0)return;
    const it=selectedItem=stickerItems[+e.target.dataset.sticker],pt=position(e);
    dragSticker={id:e.pointerId,it,dx:pt.x-it.x,dy:pt.y-it.y};
    $('sheet').setPointerCapture(e.pointerId);
    notifySticker('');render();
  });
  $('sheet').addEventListener('pointermove',e=>{
    if(dragSticker?.id!==e.pointerId||!paperBoard)return;
    const pt=position(e),{it,dx,dy}=dragSticker;
    if(fitsSticker(paperBoard,it,pt.x-dx,pt.y-dy)){
      it.x=pt.x-dx;it.y=pt.y-dy;notifySticker('');render();
    }else notifySticker('Hier ist zu wenig Abstand. Der Sticker bleibt am letzten freien Platz.');
  });
  $('sheet').addEventListener('lostpointercapture',()=>{dragSticker=null});
}
