const assert=require('node:assert/strict');
const fs=require('node:fs');
const {handPlan,handExamples,squarePlan}=require('node:vm').runInNewContext(fs.readFileSync(__dirname+'/hand.js','utf8')+';({handPlan,handExamples,squarePlan})');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
for(const [format,dimensions] of Object.entries(handExamples)){
  const p=handPlan(...dimensions);
  assert.equal(p.format,format+' quer · genau passend');
}
let cases=0;
for(const d of [30,30.1,40,52,60.5,72,89.9,90])
for(const w of [Math.max(80,d+30),d+56.3,172,220])
for(const h of [Math.ceil(Math.max(85,d*1.5+5)*10)/10,198.7,340]){
  const {width,height,flat,diamond,half}=handPlan(w,h,d);
  eq(width-2*flat,15);eq(flat-2*half,w);
  assert(flat-2*diamond>=20-1e-7);
  assert(height>=2*diamond-1e-7);
  // Reflect the two raw edges in the finished bottom folds.
  const upper=2*half-diamond,lower=diamond-2*half;
  eq(lower-upper,10);eq(lower,5);eq(upper,-5);
  eq(height-(diamond-half),h);eq(2*half,d);
  cases++;
}
assert.match(handPlan(80,310,30).format,/A3 hoch/);
assert.match(handPlan(220,340,90).format,/Größeres/);
console.log(cases+' Handfaltmaße, beide Überlappungen, A4 und A3 geprüft');
let squares=0;
for(let side=100;side<=400;side++){
  const {max}=squarePlan(side,0);
  for(const depth of [12,(12+max)/2,max]){
    const {w,h,d}=squarePlan(side,depth);
    const p=handPlan(w,h,d,10);
    eq(p.width,side);eq(p.height,side);eq(2*(w+d)+10,side);
    assert(p.format.includes('Quadrat')&&p.flat-2*p.diamond>=10-1e-7);
    assert(2*p.diamond<side);
    squares++;
  }
}
console.log(squares+' quadratische Handfalttüten geprüft');
