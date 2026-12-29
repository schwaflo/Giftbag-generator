"use strict";
const handExamples={A4:[101,185,40],A3:[132.5,257,70]};
// Each bottom flap crosses the centre by 5 mm. The centre of the
// opened diamond lies half a depth above the finished bottom fold.
function handPlan(w,h,d,seam=15){
  const flat=w+d,diamond=d+5,half=d/2;
  const width=2*flat+seam,height=h+half+5;
  const format=[['A4',297,210],['A3',420,297]].flatMap(([name,a,b])=>
    [[a,b,'quer'],[b,a,'hoch']].filter(([x,y])=>width<=x&&height<=y)
      .map(([x,y,o])=>name+' '+o+(x===width&&y===height?' · genau passend':' · auf Maß zuschneiden')))[0];
  return {flat,diamond,half,width,height,seam,format:Math.abs(width-height)<1e-7?'Quadrat · ohne Zuschnitt':format||'Größeres Blatt erforderlich'};
}
function renderHand(w,h,d){
  const labels=['Breite','Höhe','Tiefe'],mins=[80,85,30],maxs=[220,340,90];
  $('measure').textContent='Fertige Tüte';
  inputs.forEach((el,i)=>{
    el.min=mins[i];el.max=maxs[i];
    const min=[d+30,Math.max(85,d*1.5+5),30][i];
    const max=i===2?Math.min(90,w-30,(h-5)/1.5):maxs[i];
    syncField(el,labels[i],Number.isFinite(min)?Math.min(maxs[i],Math.ceil(min*10-1e-7)/10):mins[i],
      Number.isFinite(max)?Math.max(mins[i],Math.floor(max*10+1e-7)/10):maxs[i]);
  });
  const bad=inputs.findIndex(el=>!el.validity.valid);
  const error=bad>=0?labels[bad]+' zwischen '+mins[bad]+' und '+maxs[bad]+' mm eingeben.':
    w<d+30-1e-7?'Für den Boden mindestens '+fmt(d+30)+' mm Breite wählen oder die Tiefe verringern.':
    h<1.5*d+5-1e-7?'Zum Öffnen der Raute mindestens '+fmt(Math.ceil((1.5*d+5)*10-1e-7)/10)+' mm Höhe wählen oder die Tiefe verringern.':'';
  showHand(w,h,d,15,error);
}
// Keep 10 mm of straight tape area between the two 45° corner folds.
function squarePlan(side,d){
  const flat=(side-10)/2,max=Math.floor((flat-20)*5)/10;
  return {w:flat-d,h:side-d/2-5,d,max};
}
function renderSquare(){
  $('measure').textContent='Origamipapier';
  const side=squareSide.valueAsNumber,ok=squareSide.validity.valid;
  const {max}=squarePlan(ok?side:150,0);
  syncField(squareSide,'Blattseite',100,400);
  for(const btn of $('squareSizes').children)btn.classList.toggle('chosen',side===+btn.dataset.side);
  squareDepth.max=max;
  if(ok&&document.activeElement!==squareDepth&&squareDepth.valueAsNumber>max)squareDepth.value=max;
  syncField(squareDepth,'Tiefe',12,max);
  const {w,h,d}=squarePlan(side,squareDepth.valueAsNumber);
  const error=!ok?'Blattseite von 100 bis 400 mm in ganzen Millimetern eingeben.':
    !squareDepth.validity.valid?'Tiefe von 12 bis '+fmt(max)+' mm eingeben.':'';
  showHand(w,h,d,10,error);
}
function showHand(w,h,d,seam,error){
  $('result').classList.toggle('error',!!error);
  $('handPrint').disabled=!!error;
  if(error){
    $('result').textContent=$('handIntro').textContent=error;
    $('handSteps').replaceChildren();return;
  }
  const plan=handPlan(w,h,d,seam);
  const {width,height,flat,diamond,half,format}=plan;
  const mm=x=>fmt(x)+' mm',paper=fmt(width)+' × '+mm(height);
  const square=seam===10;
  $('result').innerHTML=square?'<b>Tüte ca. '+[w,h,d].map(fmt).join(' × ')+' mm</b><br>Breite × Höhe × Tiefe · Blatt '+paper:'<b>Blatt '+paper+'</b><br>'+format;
  $('handIntro').innerHTML='<b>Blatt '+paper+' · '+format+'</b><p>Tüte ca. '+[w,h,d].map(fmt).join(' × ')+' mm (B × H × T). Im Blattmaß enthalten sind '+seam+' mm für die Naht und '+mm(half+5)+' für den Boden.</p><p>Blau gestrichelt sind die Falten, gelb ist das Klebeband.</p>';
  const steps=[
    ['Schlauch kleben',(square?'Lege die Außenseite nach unten. ':'Lege die '+fmt(width)+'-mm-Kante quer. ')+'Lass die Seiten mittig '+seam+' mm überlappen und klebe die Naht mit Klebeband zu. Flachbreite '+mm(flat)+'.'],
    ['Ecken vorfalten','Falte unten '+mm(diamond)+' hoch und wieder auf. Knicke beide unteren Ecken bis zur Querfalte und öffne sie wieder.'],
    ['Raute öffnen','Öffne den Schlauch unten und klappe die obere Lage an der Querfalte nach oben. Drücke die Seiten entlang der Diagonalen nach innen und streiche die Raute flach.'],
    ['Boden zukleben','Falte beide Klappen an den blauen Linien nach innen, je '+mm(half)+' von der Mitte entfernt. Die Klappen überlappen sich um 10 mm. Sichere die Naht mit Klebeband.'],
    ['Tüte aufstellen','Falte links und rechts je '+mm(half)+' nach innen und wieder auf. Öffne die Tüte von oben und drücke die Bodenecken heraus.']
  ];
  $('handSteps').innerHTML=steps.map(([title,text],i)=>'<li><h3><span>'+(i+1)+'</span>'+title+'</h3>'+handImage(i,plan)+'<p>'+text+'</p></li>').join('');
}
function handImage(i,{flat,diamond,half}){
  const ink='#244d43',mint='#bfdfd0',sand='#f8d7a3';
  const path=(d,fill='none',attr='')=>'<path d="'+d+'" fill="'+fill+'" '+attr+'/>';
  const fold=d=>path(d,'none','stroke-dasharray="4 3" stroke="#2456aa"');
  const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+ink+'" stroke="none" font-size="12">'+t+'</text>';
  const arrow=d=>path(d,'none','marker-end="url(#ha'+i+')" stroke="#a64925" stroke-width="2"');
  const tape=d=>path(d,'#ffcc42','stroke="#ae7d12" opacity=".85"');
  // Project the 45-degree corner folds and their reflected edges.
  const scale=Math.min(208/flat,56/diamond),b=diamond*scale,a=half*scale;
  const l=120-flat*scale/2,r=240-l,x=l+b,z=r-b,t=66-b,v=66+b;
  const tube=path('M62 7H178V111H62Z',mint);
  const end=path('M'+l+' 5H'+r+'V66L'+(r-a)+' '+(66+a)+'H'+(l+a)+'L'+l+' 66Z',mint);
  const shapes=[
    tube+path('M126 7V111')+tape('M120 9H132V109H120Z')+
      arrow('M29 59H56M211 59H184')+label(120,127,fmt(flat)+' mm'),
    path(`M${l} 5H${r}V122H${l}Z`,mint)+fold(`M${l} ${122-b}H${r}M${l} ${122-b}L${x} 122M${r} ${122-b}L${z} 122`)+
      arrow(`M${l+3} 119L${x-3} ${125-b}M${r-3} 119L${z+3} ${125-b}`)+path(`M${r+3} ${122-b}h6m-3 0v${b}m-3 0h6`)+label(120,110-b,fmt(diamond)+' mm'),
    end+path(`M${l} 66L${x} ${t}H${z}L${r} 66L${z} ${v}H${x}Z`,sand)+
      path(`M${l} 66L${x} ${t}V${v}ZM${r} 66L${z} ${t}V${v}Z`,mint)+
      fold(`M${l+a} ${66-a}H${r-a}M${l+a} ${66+a}H${r-a}`)+
      arrow(`M120 68V${t+5}M${l+4} 66H${x-3}M${r-4} 66H${z+3}`),
    end+path(`M${l+a} ${66+a}H${r-a}L${z} ${66-5*scale}H${x}Z`,sand)+
      path(`M${l+a} ${66-a}H${r-a}L${z} ${66+5*scale}H${x}Z`,sand)+
      tape(`M${x-4} ${61+5*scale}H${z+4}v10H${x-4}Z`)+
      label(120,123,'10 mm Überlappung'),
    path('M57 25L103 6L182 17L138 39Z','#537968')+path('M57 25L138 39V123L57 108Z',mint)+path('M138 39L182 17V101L138 123Z',sand)+fold('M160 28V87L138 123M160 87L182 101')+arrow('M201 84L170 88M36 72L67 77')
  ];
  return '<svg viewBox="0 0 240 132" aria-hidden="true"><defs><marker id="ha'+i+'" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path fill="#a64925" d="M0 0L5 2.5L0 5Z"/></marker></defs><g stroke="'+ink+'" stroke-width="1.4" stroke-linejoin="round">'+shapes[i]+'</g></svg>';
}
