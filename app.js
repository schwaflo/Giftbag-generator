"use strict";
const $=id=>document.getElementById(id);
const variants={cord:['Kordel','#efb571','#c77c46'],open:['Offen','#9ccab4','#629885'],flap:['Lasche','#eaa39a','#bd6e65']};
const bottomStep='Falte die kurzen Bodenlaschen ein. Klebe die breiten darüber.';
const seam='Klebe die schmale Seitenlasche innen fest.';
const basicSteps={
  cord:[seam,bottomStep,'Zieh die Bänder durch die Lochpaare und verknote sie innen.'],
  open:[seam,bottomStep,'Lass die Oberkante offen.'],
  flap:[seam,bottomStep,'Knicke das abgeschrägte Ende am zweiten Falz nach unten.',
    'Lege den Deckel über die Öffnung. Lege die Lasche außen auf die Vorderwand und fixiere sie mit einem Sticker.']
};
const pleatSteps=[
  'Lege den rechten Streifen innen hinter die linke Kante. Stecke die Pfeile von innen nach außen durch die Schlitze, eine Ecke nach der anderen.',
  'Klappe zuerst den Boden mit U-Ausschnitt ein. Lege beide Seitenhaken darüber in die Ecken des U.',
  'Drücke die abgerundete Zunge der letzten Klappe durch das U nach innen. Lass den Boden flach zurückfedern.',
  'Drück die Seitenfalten nach innen und forme die Dreiecke.'];
const envelopes=['envelope','heartWrap','giftEnvelope','tuckEnvelope'];
const boxes=['pillow','drawer'];
const models={
  pillow:['Kissenbox',[90,115,28],
    ['Falte die geraden Linien vor. Klebe die schmale Lasche innen an die freie Längskante.',
     'Drücke die langen Kanten leicht zusammen, bis sich die Box wölbt.',
     'Drücke an einem Ende zuerst die glatte Bogenklappe ein, dann die mit der Mulde.',
     'Befülle die Box und schließe das zweite Ende genauso.'],
    '<g transform="rotate(-17 40 43)"><path fill="#92bbd6" d="M5 22Q39 29 75 22Q66 45 74 66Q41 58 6 66Q15 46 5 22Z"/><path fill="#c6e2f5" d="M5 22Q40 30 75 22Q52 42 74 66Q40 56 6 66Q27 44 5 22Z"/><path fill="#6494b6" d="M75 22Q68 35 71 38Q64 43 71 48L74 66Q52 42 75 22Z"/></g>'],
  drawer:['Schiebeschachtel',[100,150,6],
    ['Falte am unteren Zuschnitt die vier Wände hoch. Klebe die Ecklaschen innen fest.',
     'Falte die Hülle an den vier parallelen Linien um das Fach. Die Mulde liegt oben.',
     'Klebe die schmale Lasche innen an die Bodenfläche der Hülle. Halte das Fach frei.',
     'Ziehe das Fach an der Mulde heraus und lege den Inhalt ein.'],
    '<path fill="#bb7656" d="M6 48 41 22 75 35 75 49 39 76 6 62Z"/><path fill="#ffeacb" d="M6 48 41 22 75 35 39 62Z"/><path fill="#d89168" d="M6 48 39 62 39 76 6 62Z"/><path fill="#faaf82" d="M19 36 45 14 78 27 52 50 42 46Q39 38 32 41Z"/><path fill="#b46b47" d="M52 50 78 27 78 43 52 66Z"/>'],
  giftEnvelope:['Geschenkumschlag',[140,85,40],
    ['Falte die seitlichen Dreiecke nach innen.',
     'Klappe das Unterteil hoch. Verklebe nur die schrägen Ränder mit den Seiten.',
     'Schiebe den Inhalt ein und schließe die lange Klappe mit einem Klebepunkt.'],
    '<g transform="rotate(-7 40 44)"><rect x="4" y="21" width="72" height="46" rx="2" fill="#d2a463"/><path d="M4 67 34 39H46L76 67Z" fill="#f3cf95"/><path d="M4 21H76L44 51Q40 55 36 51Z" fill="#ffebbc"/></g>'],
  tuckEnvelope:['Steckumschlag',[100,95,40],
    ['Lege den Inhalt in die Mitte. Falte die Seiten nach innen.',
     'Klappe die untere Rundung mit dem Schlitz hoch.',
     'Schiebe die obere Lasche durch den Schlitz nach innen.'],
    '<g transform="rotate(-6 40 42)"><rect x="9" y="14" width="62" height="56" rx="3" fill="#679e98"/><path d="M9 70C10 26 70 26 71 70Z" fill="#8ec6bb"/><path d="M9 14H71Q69 47 49 47H31Q11 47 9 14Z" fill="#caf0d9"/><path d="M28 47H52" stroke-width="2"/></g>'],
  heartWrap:['Herzumschlag',[110,110,40],
    ['Lege den Inhalt ein. Falte die Seiten ein und die untere Klappe hoch.',
     'Stelle beide Herzflügel senkrecht auf. Lass den Mittelsteg flach.',
     'Senke die obere Klappe über beide Flügel. Klappe sie über dem Schlitz nach außen.',
     'Zum Öffnen beide Flügel aufstellen und die Klappe abheben.'],
    '<g transform="rotate(5 40 44)"><rect x="10" y="13" width="60" height="59" rx="2" fill="#c87982"/><path d="M10 72Q10 35 40 36Q70 35 70 72Z" fill="#f3adb3"/><path d="M10 13C12 66 68 66 70 13Z" fill="#ffd6d2"/><path d="M38 48C14 31 34 24 38 32ZM42 48C66 31 46 24 42 32Z" fill="#f9f2e7"/></g>'],
  envelope:['Briefumschlag',[150,100,40],
    ['Lege die Außenseite nach unten.',
     'Falte beide Seitenlaschen ein. Trage Kleber dünn auf die Laschen auf.',
     'Klappe die untere Hälfte hoch und drücke die Ränder fest.',
     'Schiebe den Inhalt ein und schließe die obere Klappe mit einem Klebepunkt.'],
    '<g transform="rotate(-8 40 43)"><rect x="7" y="23" width="64" height="44" rx="2" fill="#c99557"/><path d="M7 25 39 48 71 25" fill="#f3d09d"/></g><g transform="rotate(8 40 52)"><rect x="11" y="34" width="63" height="42" rx="2" fill="#eac08a"/></g>'],
  arch:['Bogentasche',[60,38,54],
    ['Stell die Bogenwände auf und klapp die vier Laschen nach innen.',
     'Klebe die Bänder nur an den geraden Seiten fest.',
     'Wölbe die Bänder über einem Stift vor.',
     'Klapp den Ring hoch und steck ihn durch den Schlitz.'],
    '<path fill="#9584b9" d="M7 64V48Q8 23 30 22L50 26Q74 34 71 69L32 78Z"/><path fill="#d2c4ed" d="M30 77V54C30 21 70 15 71 54V69Z"/><path fill="#f3eafd" d="M19 27Q33 16 53 24L45 31Z"/><path fill="#bea6df" fill-rule="evenodd" d="M28 25C16 1 54 -4 43 23L38 24H34ZM32 20C26 6 46 5 39 19Z"/>'],
  grip:['Grifftasche',[85,75,40],
    [...pleatSteps,'Schlage die spitze Klappe nach vorn. Lege alle drei Grifföffnungen übereinander.'],
    '<path fill="#ab713b" d="M18 10 69 17 74 68 56 77 9 66Z"/><path fill="#e1af70" d="M18 10 69 17 56 77 9 66Z"/><path fill="none" d="M69 17 63 55 74 68M63 55 56 77"/><path fill="#f4cc94" d="M18 10 69 17 65 34 37 47 15 27Z"/><rect transform="rotate(8 42 23)" x="29" y="19" width="27" height="8" rx="4" fill="white"/><path id="gripTab" fill="#dfab68" d="M33 35q6 10 11 1Z"/>'],
  round:['Standtüte',[85,120,40],
    [...pleatSteps,'Schlage die runde Klappe nach vorn.'],
    '<path fill="#8f5365" d="M23 6 65 12 73 69 52 78 7 68Z"/><path fill="#db91a3" d="M23 6 65 12 52 78 7 68Z"/><path fill="none" d="M65 12 60 49 73 69M60 49 52 78"/><path fill="#ffbfcc" d="M23 6 65 12C60 46 17 40 23 6Z"/><path id="roundTab" fill="#cf8197" d="M34 23q6 11 12 2Z"/>']
};

const interlockSteps=[
  'Falte zuerst die obere und die untere Klappe über den Inhalt.',
  'Wölbe die Seitenklappen leicht. Führe die Schlitzöffnungen zueinander.',
  'Schiebe den nach unten offenen Schlitz von oben in den anderen. Beide Herzhälften liegen außen.',
  'Zum Öffnen die Schlitze vorsichtig in Gegenrichtung lösen.'
];
models.hand=['Handfalttüte',handExamples.A4,[],
  '<path fill="#c8e5dc" d="M5 19H48V62H5Z"/><path fill="#71ad95" d="M23 27L57 34L75 24V65L56 77L23 68Z"/><path fill="#f3bf80" d="M23 27L57 34L56 77L23 68Z"/><path fill="#fae8c6" d="M23 27L40 17L75 24L57 34Z"/><path fill="none" d="M66 30V56L56 77M66 56L75 65M23 34L57 41"/>'];
models.duplo=['DU-PLO-Generator',[85,120,40],[],
  '<g transform="rotate(-12 40 43)"><rect x="3" y="28" width="74" height="28" rx="4" fill="white"/><path d="M4 47Q35 61 76 48V55H4Z" fill="#db1230" stroke="none"/><text x="9" y="46" font-size="21" font-family="GiftbagPoppins,Arial" font-weight="700" stroke="none" fill="#151d2b">d<tspan fill="#d61928">u</tspan></text><path d="M56 37C46 28 40 41 56 48C72 41 66 28 56 37" stroke="none" fill="#d61928"/></g>'];
const saved={};
const fmt=v=>n(v).toLocaleString('de-DE');
function selectModel(id){
  saved[kind]=[inputs.map(el=>el.value),$('mode').value];
  const previousKind=kind,previous=inputs.map(el=>el.value);
  kind=id;
  const [values,mode]=saved[id]||[(id==='grip'?[85,120,40]:models[id]?.[1])||(models[previousKind]?specs.map(s=>s[1]):previous),'height'];
  $('mode').value=mode;
  inputs.forEach((el,i)=>el.value=values[i]);
  scale(1);
  render();
}
for(const id of ['arch','grip','round',...envelopes,...boxes,'hand','duplo'])variants[id]=[models[id][0]];
let kind='cord',zoom=1,current;
for(const [id,[label,front,side]] of Object.entries(variants)){
  const button=document.createElement('button');
  button.id=id;
  if(envelopes.includes(id)||boxes.includes(id))button.className='mail';
  button.innerHTML=`<svg width="65" height="70" viewBox="0 0 80 86" aria-hidden="true">
  <ellipse cx="40" cy="76" rx="31" ry="5" fill="#213a3120"/>
  <g stroke="#463e35" stroke-width="1.3" stroke-linejoin="round">
  ${models[id]?.[3] || ` ${id==='cord'?'<path d="M37 26 Q38 -8 56 22" fill="none" stroke-width="2.6"/>':''}
  <path fill="${side}" d="M10 23 30 17 70 23 69 70 51 77 10 69Z"/>
  <path fill="${front}" d="M10 23 51 29 51 77 10 69Z"/>
  <path fill="#53392b" d="M10 23 30 17 70 23 51 29Z"/>
  <path d="M61 26V61L51 77M61 61 69 70" fill="none" opacity=".55"/>
  ${id==='cord'?'<path d="M20 33 C20 -1 42 3 42 36" stroke-width="2.8" fill="none"/><circle cx="20" cy="33" r="2"/><circle cx="42" cy="36" r="2"/>':''}
  ${id==='flap'?'<path d="M10 23 30 17 70 23 51 29 48 46 13 40Z" fill="#ffc4b6"/><circle id="stickerIcon" cx="30" cy="42" r="5" fill="#ffe2a2"/><path id="lipIcon" d="M24 46C24 37 36 37 36 46" fill="#eaa39a"/>':''}
  `} </g></svg>${label}`;
  if(id==='hand')button.innerHTML+='<small>Origami · 5 Schritte</small>';
  button.onclick=()=>selectModel(id);
  $('templates').append(button);
}
const specs=[['Breite',85,30,300],['Höhe',120,30,500],['Tiefe',40,10,200]];
const customSizes={};
const pleatChoices={};
function pleatChoice(){
  return pleatChoices[kind]??={mode:'floor',direction:'down'};
}
const sizeLabels={arch:'Ringgriff · Innen-Ø',grip:'Griffbreite',heartWrap:'Herzgröße'};
function makeField(container,id,label,value,min,max,step=0.1){
  const row=document.createElement('div');
  row.className='field';
  row.innerHTML=`<label for="${id}">${label}</label><div class="step"><button type="button">−</button><input id="${id}" type="number" step="${step}" required min="${min}" max="${max}" value="${value}"><button type="button">+</button></div><input class="slider" id="${id}Range" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
  $(container).append(row);
  const input=$(id),slider=$(id+'Range');
  function change(){
    if(id==='pleatLength'&&input.validity.valid)pleatChoice().length=input.valueAsNumber;
    if(id==='featureNumber'&&input.validity.valid)customSizes[kind]=input.valueAsNumber;
    render();
  }
  input.oninput=change;
  slider.oninput=()=>{input.value=slider.value;change()};
  row.querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{
    const old=Number.isFinite(input.valueAsNumber)?input.valueAsNumber:value;
    input.value=n(Math.max(+slider.min,Math.min(+slider.max,old+(j?1:-1))));
    change();
  });
  return input;
}
function syncField(input,label,min,max){
  const row=input.closest('.field'),slider=$(input.id+'Range');
  row.querySelector('label').textContent=label;
  slider.setAttribute('aria-label',label);
  slider.setAttribute('aria-valuetext',input.value+(label.includes('ml')?' ml':' mm'));
  row.querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-label',label+(i?' erhöhen':' verringern')));
  slider.min=n(min);slider.max=n(max);
  if(Number.isFinite(input.valueAsNumber)&&+slider.value!==input.valueAsNumber)slider.value=input.value;
}
const inputs=specs.map(([label,value,min,max],i)=>makeField('fields','m'+i,label,value,min,max));
const squareSide=makeField('squareFields','squareSide','Blattseite',150,100,400,1);
const squareDepth=makeField('squareFields','squareDepth','Tiefe',20,12,87.5);
$('handMode').onchange=render;
for(const btn of $('squareSizes').children)btn.onclick=()=>{
  squareSide.value=btn.dataset.side;
  render();
};
const featureInput=makeField('featureField','featureNumber','Breite',30,1,100,1);
const pleatInput=makeField('pleatField','pleatLength','Länge (mm)',50,1,500,1);
for(const control of [pleatInput,$('pleatLengthRange')])control.setAttribute('aria-describedby','pleatHelp pleatInfo');
$('direction').onchange=()=>{
  pleatChoice().direction=$('direction').value;
  render();
};
$('pleatMode').onchange=()=>{
  const choice=pleatChoice(),next=$('pleatMode').value;
  const floor=next==='floor';
  if(floor!==(choice.mode==='floor')){
    choice[floor?'straight':'full']=[inputs[1].value,$('mode').value];
    const [value,mode]=choice[floor?'full':'straight']??[floor?120:models[kind][1][1],'height'];
    inputs[1].value=value;
    $('mode').value=mode;
  }
  choice.mode=next;
  render();
};
function renderPleat(w,h,d,hand){
  const choice=pleatChoice(),manual=choice.mode==='manual';
  const spec=pleatSettings(kind,w,h,d,hand,manual?choice.length:choice.mode==='floor'?'floor':undefined);
  $('pleatMode').value=choice.mode;
  $('pleatField').hidden=!manual;
  pleatInput.min=spec.min;pleatInput.max=spec.max;
  if(!manual||document.activeElement!==pleatInput||pleatInput.dataset.kind!==kind){
    pleatInput.value=spec.length;
    pleatInput.dataset.kind=kind;
    if(manual)choice.length=spec.length;
  }
  syncField(pleatInput,'Länge (mm)',spec.min,spec.max);
  $('pleatInfo').textContent=(manual?spec.min+'–'+spec.max+' mm möglich':'Seitenfalte '+fmt(spec.length)+' mm')+
    ' · Dreieck darunter '+fmt(d/2)+' mm hoch';
  return manual&&!pleatInput.validity.valid?'Seitenfalte in ganzen Millimetern von '+spec.min+' bis '+spec.max+' eingeben.':'';
}
const riseInput=makeField('ribbon','rise','Henkelhöhe',75,5,500,1);
const knotInput=makeField('ribbon','knot','Je Bandende',35,0,200,1);
for(const id of ['lid','calculator','slot'])$(id).onchange=render;
function showFeatures(p,size){
  if(size){
    const detail=kind==='grip'?' · Höhe '+fmt(Math.min(26,size.value*.38))+' mm':kind==='heartWrap'?' · aufgeklappte Breite':' · innen';
    $('limits').textContent=size.min+'–'+size.max+' mm'+detail;
  }
  if(p.lid){
    const {W,D,rim}=p.lid;
    $('lidSize').textContent='Deckel '+fmt(W)+' × '+fmt(D)+' mm · Rand '+fmt(rim)+' mm · 1 mm Spiel je Seite.';
  }
  if(p.cord&&$('calculator').checked){
    if(!riseInput.validity.valid||!knotInput.validity.valid){
      $('bandResult').textContent='Ganze mm eingeben. Henkelhöhe 5–500, Zugabe je Ende 0–200.';
      return;
    }
    const {each,total}=cordEstimate(p,+riseInput.value,+knotInput.value);
    $('bandResult').innerHTML='<b>Ca. 2 × '+each+' mm = '+total+' mm</b><br>Halbe Ellipse mit '+fmt(p.cord.spacing)+' mm Lochabstand. Höhe ab Oberkante plus '+fmt(p.cord.drop)+' mm bis zu den Löchern. Knotenzugabe je Ende inklusive.';
  }
}
for(const [format,values] of Object.entries(handExamples))$('hand'+format).onclick=()=>{
  inputs.forEach((el,i)=>el.value=values[i]);
  render();
};
$('handPrint').onclick=()=>window.print();
function render(){
  const duMode=kind==='duplo';
  document.body.classList.toggle('duMode',duMode);
  $('standardControls').hidden=duMode;
  $('duForm').hidden=$('duView').hidden=!duMode;
  const handMode=kind==='hand';
  document.body.classList.toggle('handMode',handMode);
  const square=handMode&&$('handMode').value==='square';
  $('handGuide').hidden=$('handFormat').hidden=!handMode;
  $('handPresets').hidden=!handMode||square;
  $('squareControls').hidden=!square;
  $('fields').hidden=square;
  $('guide').hidden=$('layerInfo').hidden=handMode;
  if(duMode){
    current=null;paperBoard=null;
    $('status').textContent='';
    for(const btn of $('templates').children)btn.setAttribute('aria-pressed',btn.id===kind);
    duEditor.render();
    return;
  }
  const envelope=envelopes.includes(kind);
  const pillow=kind==='pillow',drawer=kind==='drawer',box=pillow||drawer;
  const floorMode=(kind==='grip'||kind==='round')&&pleatChoice().mode==='floor';
  const model=models[kind],volume=!floorMode&&!box&&!envelope&&model&&$('mode').value==='volume';
  const shaped=kind==='grip'||kind==='round';
  $('measure').textContent=pillow?'Maße der Kissenbox':envelope||drawer?'Maße des Inhalts':'Maße der Tüte';
  $('measureHelp').hidden=!box;
  $('measureHelp').textContent=drawer
    ?'Miss den Inhalt so, wie er im Fach liegen soll, ohne Zugabe. Die Höhe misst du von der Unterseite bis zum höchsten Punkt.'
    :pillow?'Die gewölbte Box ist in der Mitte am höchsten. Zu den Seiten wird sie flacher.':'';

  $('capacity').hidden=floorMode||!model||envelope||box;
  $('closureOptions').hidden=kind!=='heartWrap';
  const interlock=kind==='heartWrap'&&$('closure').value==='interlock';
  $('heartOptions').hidden=kind!=='envelope';
  inputs[2].closest('.field').hidden=envelope;
  inputs[2].disabled=envelope;
  const labels=pillow?['Flachbreite','Länge zwischen den Falzen','Höhe in der Mitte (ca.)']:drawer?['Breite des Inhalts','Länge des Inhalts','Höhe des Inhalts']:['Breite',floorMode?'Körperhöhe':volume?'Volumen (ml)':model&&!envelope?'Nutzhöhe':'Höhe','Tiefe'];
  const mins=pillow?[40,30,6]:drawer?[30,30,.1]:(kind==='heartWrap'||kind==='tuckEnvelope')?[60,60,10]:[shaped?60:30,volume?1:30,model?30:10];
  inputs.forEach((el,i)=>{
    el.min=mins[i];
    el.max=pillow?[260,400,80][i]:drawer?[300,400,40][i]:i===1&&volume?30000:specs[i][3];

  });
  const withSlot=kind==='flap'&&$('slot').checked;
  $('stickerIcon').style.display=$('slot').checked?'none':'';
  $('lipIcon').style.display=$('slot').checked?'':'none';
  $('slotOptions').hidden=kind!=='flap';
  $('slotHint').textContent=withSlot?'Der Bogenschnitt bildet eine anhebbare Lippe auf der Vorderwand.':'Glatte Vorderwand zum Verschließen mit einem Sticker.';
  const withLid=kind==='open'&&$('lid').checked;
  $('lidOptions').hidden=kind!=='open';
  $('cordOptions').hidden=kind!=='cord';
  $('cordFields').hidden=!$('calculator').checked;
  $('lidSize').textContent=$('bandResult').textContent='';
  $('directionOptions').hidden=!shaped;
  const direction=shaped?pleatChoice().direction:'down';
  const up=direction==='up';
  $('direction').value=direction;
  $('directionHint').textContent=up?'Die Lasche bleibt unten befestigt.':'Die Lasche bleibt oben befestigt.';
  $('gripTab').setAttribute('d',pleatChoices.grip?.direction==='up'?'M33 36q6-10 11 1Z':'M33 35q6 10 11 1Z');
  $('roundTab').setAttribute('d',pleatChoices.round?.direction==='up'?'M34 25q6-11 12 2Z':'M34 23q6 11 12 2Z');
  const steps=shaped?[...model[2],
    'Hebe die runde Spitze an und führe sie von innen durch den Schlitz. Lege sie nach '+(up?'oben':'unten')+'.']:withSlot?[seam,bottomStep,'Schließe den Deckel und falte die breite Lasche außen nach unten.',
    'Hebe die runde Lippe an. Schiebe die Unterkante der Lasche von oben zwischen Lippe und Vorderwand.']:interlock?interlockSteps:withLid?[seam,bottomStep,'Falte die vier Ränder des separaten Deckels nach unten.',
    'Klebe die Ecklaschen innen an die Seiten. Stecke den Deckel auf.']:model?model[2]:basicSteps[kind];
  for(const id of ['assembly','steps']){
    $(id).replaceChildren(...steps.map(text=>{
      const item=document.createElement('li');
      item.textContent=text;
      return item;
    }));
  }
  $('assemblyTitle').textContent=$('model').textContent=kind==='heartWrap'?'Herzumschlag · '+$('closure').selectedOptions[0].textContent:variants[kind][0]+' falten';
  $('about').textContent=pillow?'Die Flachbreite gilt für eine Seite vor dem Wölben. Die Länge ist der kürzeste Abstand zwischen den Bogenfalzen.':drawer?'Die längere Seite des Fachzuschnitts liegt in der Vorschau waagerecht.':envelope?'Die Vorschau zeigt die Außenseite. Gib die Maße des flachen Inhalts ohne Zugabe ein.':floorMode?'Die Körperhöhe reicht vom Boden bis zur oberen Kante. Für eine gerade Nutzhöhe oder ein Mindestvolumen wähle bei der Seitenfalte „Automatisch“ oder „Manuell“.':model?'Nutzraum ≈ Breite × Tiefe × gerade Nutzhöhe. Der Bereich darüber bleibt frei für '+(shaped?'Seitenfalten und Verschluss.':'Bogen und Griff.')+' Für festen Inhalt etwas Spiel einplanen.':'';

  for(const el of [riseInput,knotInput])syncField(el,el.closest('.field').querySelector('label').textContent,+el.min,+el.max);
  const [w,value,d]=inputs.map(el=>el.valueAsNumber);
  const validBase=inputs[0].validity.valid&&inputs[2].validity.valid;
  const maxVolume=validBase?Math.floor(w*d*5+1e-8)/10:30000;
  inputs.forEach((el,i)=>{
    let min=shaped&&i===0&&inputs[2].validity.valid?Math.max(60,d+28):mins[i];
    let max=+el.max;
    if(i===2&&shaped&&inputs[0].validity.valid)max=Math.min(max,w-28);
    if(pillow&&i===2&&inputs[0].validity.valid)max=Math.min(max,Math.floor(w*4.5+1e-8)/10);
    if(pillow&&i===0&&inputs[2].validity.valid)min=Math.max(min,Math.ceil(d*10/.45-1e-8)/10);
    if(i===1&&volume)max=maxVolume;
    if(volume&&validBase&&i!==1&&value<=maxVolume){
      const other=i===0?d:w;
      min=Math.max(min,Math.ceil(value*20/other-1e-8)/10);
    }
    syncField(el,labels[i],min,max);
  });
  if(handMode){
    current=null;paperBoard=null;
    $('status').textContent='';
    for(const id of ['capacity','feature','pleatOptions'])$(id).hidden=true;
    for(const btn of $('templates').children)btn.setAttribute('aria-pressed',btn.id==='hand');
    if(square)renderSquare();else renderHand(w,value,d);
    return;
  }
  const bad=inputs.findIndex(el=>!el.validity.valid);
  const h=volume?capacityHeight(value,w,d):value;
  let error='';
  if(bad!==-1)error=labels[bad]+' zwischen '+mins[bad]+' und '+inputs[bad].max+' eingeben (max. eine Nachkommastelle).';
  else if(pillow&&d>w*.45+1e-8)error='Die Höhe in der Mitte darf höchstens 45 % der Flachbreite betragen. Hier sind bis zu '+fmt(Math.floor(w*4.5+1e-8)/10)+' mm möglich.';
  else if(shaped&&d>w-28)error='Für Seitenfalten und Verschluss die Tiefe auf höchstens '+fmt(w-28)+' mm verringern oder die Breite erhöhen.';
  else if(h>500)error='Bei dieser Grundfläche sind bis zu '+fmt(w*d*.5)+' ml möglich. Breite oder Tiefe erhöhen.';
  const size=error?null:featureSize(kind,w,h,d,customSizes[kind]);
  $('feature').hidden=!size;
  if(size){
    featureInput.min=size.min;featureInput.max=size.max;
    if(document.activeElement!==featureInput||featureInput.dataset.kind!==kind){
      featureInput.value=size.value;
      featureInput.dataset.kind=kind;
    }
    syncField(featureInput,sizeLabels[kind],size.min,size.max);
    if(!featureInput.validity.valid)error='Bitte ganze Millimeter zwischen '+size.min+' und '+size.max+' eingeben.';
    $('limits').textContent=size.min+'–'+size.max+' mm';
  }
  $('pleatOptions').hidden=!shaped;
  if(shaped){
    $('pleatMode').value=pleatChoice().mode;
    $('pleatField').hidden=pleatChoice().mode!=='manual'||!!error;
    $('pleatInfo').textContent='';
  }
  if(shaped&&!error)error=renderPleat(w,h,d,size?.value);
  for(const btn of document.querySelectorAll('#templates button'))btn.setAttribute('aria-pressed',btn.id===kind);
  setDownloadState(!!error);
  $('result').classList.toggle('error',!!error);
  $('result').textContent=error;
  if(error){
    $('status').textContent='';
    $('size').textContent='Maße prüfen';
    $('sheet').innerHTML='';
    paperBoard=null;
    for(const button of $('palette').children)button.disabled=true;
    $('placement').textContent=error;
    current=null;
    return;
  }
  const pleat=floorMode?'floor':shaped&&pleatChoice().mode==='manual'?pleatInput.valueAsNumber:undefined;
  const p=pattern(kind,w,h,d,$('heart').value,{pleat,direction,size:size?.value,lid:withLid,slot:withSlot,closure:$('closure').value});
  showFeatures(p,size);
  p.dimensions=envelope?[w,h]:[w,floorMode?p.total:h,d];
  if(pillow)$('result').innerHTML='<b>Gewölbte Breite ≈ '+fmt(Math.round(p.chord*10)/10)+' mm</b><br>Höhe in der Mitte ca. 6–'+fmt(Math.min(80,Math.floor(w*4.5+1e-8)/10))+' mm · max. 45 % der Flachbreite.';
  else if(drawer)$('result').innerHTML='<b>Fach '+p.tray.map(fmt).join(' × ')+' mm</b><br>Das Fach ist 4 mm breiter, 4 mm länger und 2 mm höher als der Inhalt, mindestens aber 6 mm hoch. Die Hülle hat rundum 1 mm Spiel.';
  else if(envelope)$('result').innerHTML='<b>Umschlag '+p.finished.map(fmt).join(' × ')+' mm</b><br>Breite und Höhe jeweils mit 4 mm Spiel.';
  else if(floorMode)$('result').innerHTML='<b>Körperhöhe '+fmt(p.total)+' mm</b>'+(p.total>h?' · für Verschluss und Falten erhöht':'')+'<br>Vom Boden bis zur Oberkante. Die Seitenfalten engen den Innenraum ein.';
  else if(model)$('result').innerHTML='<b>Nutzhöhe '+fmt(h)+' mm · ≈ '+fmt(Math.floor(w*d*h/100+1e-8)/10)+' ml</b><br>Gesamthöhe '+(shaped?'geschlossen':'mit Griff')+' ≈ '+fmt(Math.round(p.total*10)/10)+' mm';
  $('size').textContent=fmt(p.width)+' × '+fmt(p.height)+' mm';
  $('status').textContent=Math.max(p.width,p.height)>290?'Prüfe die nutzbare Schnittfläche deiner Matte.':'';
  current=prepareSheet(p);
  const x=paperBoard?.width??p.width,y=paperBoard?.height??p.height,m=Math.max(x,y)/9;
  $('sheet').innerHTML=`<svg viewBox="${-m*1.35} ${-m} ${x+m*2.35} ${y+m*2.15}" fill="none" stroke-linejoin="round">
  <g stroke="#75867e" stroke-width="${m*.024}" transform="translate(0 ${-m*.46})"><path d="M0 0H${x} M0 -2v4 M${x} -2v4"/></g>
  <g stroke="#75867e" stroke-width="${m*.024}" transform="translate(${-m*.46} 0)"><path d="M0 0V${y} M-2 0h4 M-2 ${y}h4"/></g>
  <g fill="#4a6156" font-size="${m*.25}" text-anchor="middle" stroke="#fafbf8" stroke-width="${m*.11}" paint-order="stroke">
  <text x="${x/2}" y="${-m*.61}">${fmt(x)} mm</text>
  <text transform="translate(${-m*.62} ${y/2}) rotate(-90)">${fmt(y)} mm</text></g>
  ${paperBoard?'<rect width="'+x+'" height="'+y+'" fill="#fff" stroke="#9aa89f" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>':''}
  ${drawing(current,true)}${stickerHandles()}</svg>`;
}
const viewport=$('scroll'),sheet=$('sheet');
function scale(value,clientX,clientY){
  const area=viewport.getBoundingClientRect(),before=sheet.getBoundingClientRect();
  const x=clientX??(area.left+area.width/2),y=clientY??(area.top+area.height/2);
  const u=(x-before.left)/before.width,v=(y-before.top)/before.height;
  zoom=Math.min(5,Math.max(.5,value));
  sheet.style.width=sheet.style.height=zoom*100+'%';
  $('fit').textContent=Math.round(zoom*100)+' %';
  const after=sheet.getBoundingClientRect();
  viewport.scrollBy(after.left+u*after.width-x,after.top+v*after.height-y);
}
let gesture=null;
const board=viewport.parentElement;
// Chromium and Firefox send trackpad magnification as Ctrl+wheel.
// Leave regular wheel events to native two-axis scrolling.
board.addEventListener('wheel',event=>{
  if(!event.ctrlKey)return;
  event.preventDefault();
  if(gesture)return;
  const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
  scale(zoom*Math.exp(-event.deltaY*unit*.01),event.clientX,event.clientY);
},{passive:false});
// Safari reports cumulative magnification relative to gesturestart.
board.addEventListener('gesturestart',event=>{
  event.preventDefault();
  gesture={initial:zoom,x:event.clientX,y:event.clientY};
},{passive:false});
board.addEventListener('gesturechange',event=>{
  if(!gesture)return;
  event.preventDefault();
  if(Number.isFinite(event.scale))scale(gesture.initial*event.scale,gesture.x,gesture.y);
},{passive:false});
board.addEventListener('gestureend',event=>{
  event.preventDefault();
  gesture=null;
},{passive:false});
window.addEventListener('blur',()=>gesture=null);
$('minus').onclick=()=>scale(zoom-.25);
$('plus').onclick=()=>scale(zoom+.25);
$('fit').onclick=()=>scale(1);
$('guide').onclick=()=>kind==='duplo'?$('duGuide').scrollIntoView():document.querySelector('dialog').showModal();
$('closure').onchange=render;
$('heart').onchange=render;
$('mode').onchange=()=>{
  if(current){
    const [w,h,d]=current.dimensions;
    inputs[1].value=$('mode').value==='volume'?Math.floor(w*h*d/100+1e-8)/10:h;
  }else inputs[1].value=models[kind][1][1];
  render();
};
$('reset').onclick=()=>{
  $('handMode').value='square';
  for(const el of [squareSide,squareDepth])el.value=el.defaultValue;
  duEditor.reset();
  resetStickers();
  inputs.forEach(el=>el.value=el.defaultValue);
  for(const id in saved)delete saved[id];
  for(const id in customSizes)delete customSizes[id];
  for(const id in pleatChoices)delete pleatChoices[id];
  $('slot').checked=$('lid').checked=$('calculator').checked=false;
  for(const el of [riseInput,knotInput])el.value=el.defaultValue;
  $('closure').value='wings';$('heart').value='none';$('mode').value='height';kind='cord';render();scale(1);
};
async function jpeg(p){
  const img=new Image(),margin=p.stickerSheet?0:2;
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgFile(p,margin));
  await img.decode();
  const canvas=document.createElement('canvas'),s=Math.min(12,5000/(2*margin+Math.max(p.width,p.height)));
  canvas.width=Math.round((p.width+2*margin)*s);
  canvas.height=Math.round((p.height+2*margin)*s);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));
}
for(const ext of ['svg','pdf','jpg'])$(ext).onclick=async()=>{
  if(!current||$(ext).disabled)return;
  const link=document.createElement('a');
  const suffix=kind==='flap'&&$('slot').checked?'-Bogenschnitt':current.lid?'-Deckel':sizeLabels[kind]?'-'+featureInput.value+'mm':kind==='envelope'?'-'+({left:'Herz-links',right:'Herz-rechts',none:'ohne-Herz'})[$('heart').value]:'';
  const closure=kind==='heartWrap'?'-'+$('closure').selectedOptions[0].textContent:'';
  link.download='Giftbag Generator-'+variants[kind][0]+closure+'-'+current.dimensions.join('x')+'mm'+suffix+(current.pleat?'-Falte'+current.pleat.length+'mm-'+(current.direction==='up'?'Oben':'Unten'):'')+(current.layers.length===3?'-Sticker':'')+'.'+ext;
  try{
    const blob=ext==='jpg'?await jpeg(current):ext==='svg'?new Blob([svgFile(current)],{type:'image/svg+xml'}):new Blob([pdfFile(current)],{type:'application/pdf'});
    link.href=URL.createObjectURL(blob);
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }catch{ $('status').textContent='Export fehlgeschlagen. Bitte erneut versuchen.'; }
};
const duEditor=initDuplo();
initStickers();
render();
