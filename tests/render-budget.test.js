'use strict';
const assert=require('assert'),path=require('path');
const app=path.resolve(process.argv[2]||'dist/idrive7_dpf_app/source/javascript');
const kit=require(app+'/kit/record'),P=require(app+'/id7').palette('red');
const opts={demo:'on',sparkLayout:'B38'};
const view=require(app+'/petrol').create({get:k=>opts[k]},()=>time);
let time=0;
const buttons={},cv=new kit.Recorder(1600,520,{textScale:1});
cv.own=true;cv.target=(x,y,w,h,fn,k)=>buttons[k]=fn;
function draw(tab='3D VIEW'){
 cv.reset();time+=80;view.tick({});
 view.draw(cv,P,tab,()=>{},x=>x,()=>'°C',x=>x,()=>'km');
}
function report(name){
 const bytes=[...kit.layerById.values()].reduce((s,l)=>s+l.words.byteLength,0);
 console.log(name,kit.layerById.size,bytes);
 return bytes;
}
draw();
const base=report('OPF');
buttons.Ignition();
draw();
assert(!view.keys().includes('rpm'));
assert.equal(report('Disabled'),base);
opts.ignitionAnimation=true;
for(let i=0;i<200;i++)draw();
const ign=report('Ignition');
buttons.VANOS();
for(let i=0;i<80;i++)draw();
const vanos=report('VANOS');
draw('Live data');
const end=report('Live');
assert(ign-base<7000000 && vanos-base<4000000 && end===base);

for(const layout of ['B48','B58','S63']){
 opts.sparkLayout=layout;
 buttons.Ignition();
 for(let i=0;i<120;i++)draw();
 assert(report(layout)-base<7000000);
 view.suspend();
 assert.equal(report('Suspended'),base);
}
opts.raw=true;
for(const title of ['OPF','Combustion','VANOS','Air / Turbo','Ignition']){
 draw('Live data');
 assert(!view.keys().includes('soot')||title==='OPF');
 buttons[title+'  >']();
}
