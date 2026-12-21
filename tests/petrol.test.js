'use strict';
const assert=require('assert'),path=require('path');
const app=path.resolve('dist/idrive7_dpf_app/source/javascript');
const {isPetrol,orders}=require(app+'/engine-profile'), {motion}=require(app+'/ignition');
const {state,tracker}=require(app+'/opf-status'),{create}=require(app+'/petrol-data');
const {createRequest}=require(app+'/driving-request');
assert(isPetrol(0x0f1090)&&!isPetrol(0x0f267c)&&!isPetrol(null));
for(const order of Object.values(orders)){
 assert.equal(new Set(order).size,order.length);
 for(let i=0;i<720;i++){
    const m=motion(i,0);
    assert.deepEqual(m,motion(i+720,0));
    assert.equal(m.cam*2,i);
    assert(m.piston>229+Math.max(m.intake,m.exhaust));
    assert(!(m.intake&&m.exhaust));
    if(m.intake)assert(i>360&&i<540);
    if(m.exhaust)assert(i>180&&i<360);
 }
}
assert.equal(state({rpm:0,cut:true}),'ENGINE_OFF');
assert.equal(state({lost:true,ACTIVE_RUNNING:true}),'UNKNOWN');
assert.equal(state({cut:true,substrate:700,timing:-12}),'UNKNOWN');
assert.equal(state({heating:true,cut:true}),'WARM_UP');
assert.equal(state({rpm:800,cut:true,substrate:700,lambda:2,flow:12},{validated:true,hot:650,lean:1.5}),'PASSIVE_CONDITIONS');
const h=tracker();
h.update({ACTIVE_RUNNING:true},0);h.update({rpm:0},1000);h.update({ACTIVE_COMPLETED:true},2000);
h.update({ACTIVE_RUNNING:true},3000);h.update({lost:true},4000);h.update({ACTIVE_COMPLETED:true},5000);
assert(!h.log.length);
h.update({ACTIVE_RUNNING:true},6000);h.update({ACTIVE_COMPLETED:true},7000);assert.equal(h.log.length,1);
async function test(){
 let time=0,calls=[],lost=false;
 const p=create({diag:{physical:async(ecu,sid,data)=>{
    assert.equal(ecu,18);if(sid===34){assert.deepEqual(data,[241,80]);return [98,241,80,1,2,3];}assert.equal(sid,1);calls.push(data[0]);
    if(lost)return null;
    return data[0]===0?[65,0,0,16,0,0]:[65,12,31,64];
 }}},()=>time);
 await p.poll(()=>true,['timing','lambda']);
 assert.deepEqual(calls,[0,12]);assert.equal(p.snapshot().rpm,2000);
 lost=true;time+=16000;assert(!p.snapshot().rpm);
 await p.poll(()=>true,['timing']);assert.equal(p.snapshot().rpm,null);
 const wide=create({diag:{physical:async(ecu,sid,q)=>{
    if(sid===34)return [98,241,80,1,2,3];
    return {0:[65,0,0,0,0,1],32:[65,32,0,0,16,0],52:[65,52,128,0,0,0]}[q[0]];
 }}},()=>time);
 await wide.poll(()=>true,['lambda']);
 assert.equal(wide.snapshot().lambda,1);
 const req=createRequest({app:{},settings:{get:()=> 'petrol'}},null,()=>0,{},()=>{});
 assert.equal(await req.send({variant:0x0f267c,lock:0,regenReq:0},()=>true),'Vehicle request unavailable');
 console.log('Petrol isolation, OBD support, loss, stops, OPF history and 720 degree cycle OK');
}
test().catch(e=>{console.error(e);process.exitCode=1;});

function overviewGauge(){
 const id7=require(app+'/id7'),art=require(app+'/opf-art');
 const saved=[id7.card,id7.value,id7.slantBar,art.drawDpf];
 const opts={demo:'off',showModel:true};
 let clock=100,bar,labels=[];
 const view=require(app+'/petrol').create({get:k=>opts[k]},()=>clock);
 function render(sample,f=false){
    labels=[];clock+=1000;view.tick(sample);
    view.draw({w:1600,text:s=>labels.push(s)}, {},'Overview',()=>{},v=>f?v*1.8+32:v,()=>f?'°F':'°C',v=>v,()=>'km');
 }
 try{
    id7.card=id7.value=art.drawDpf=()=>{};
    id7.slantBar=(cv,p,x,y,w,h,g)=>{if(g.zoneColor)bar=g;};
    render({substrate:610,inlet:805});
    assert.equal(bar.value,610);assert.equal(bar.zoneFrom,750);
    assert.deepEqual(labels.slice(-8,-2),['Since active regeneration','--','Fuel','--','Average','--']);
    opts.showModel=false;
    render({substrate:610,filterTemp:500,inlet:805},true);
    assert.equal(bar.value,932);assert.equal(bar.zoneFrom,1382);
    render({inlet:805});assert.equal(bar.value,805);assert(labels.includes('Before OPF'));
    render({});assert.equal(bar.value,null);
    opts.demo='on';render({});assert(labels.includes('384 km'));
    view.controls({mode:'ACTIVE_RUNNING'});render({});
    view.controls({mode:'ACTIVE_COMPLETED'});render({});
    assert(labels.includes('0.0 l') && labels.includes('0 km') && labels.includes('118 km'));
 }finally{[id7.card,id7.value,id7.slantBar,art.drawDpf]=saved;}
}
overviewGauge();

function readingReport(){
 const {open}=require(app+'/reading-report');
 const ctx={settings:{get:()=> 'B58'},petrol:true,demo:true,raw:{}};
 let failures=true;
 ctx.previewFailures=()=>failures;
 const sheet=open(ctx);
 assert(!sheet.rows().some(r=>r.kind==='toggle'));
 assert(sheet.rows()[0].label.startsWith('If you have troubles/errors'));
 assert(sheet.rows()[1].value.includes('B58'));
 const r=new (require(app+'/kit/record').Recorder)(1600,520,{textScale:1});
 const theme=require(app+'/id7').palette('red');
 sheet.draw(r,theme);
 sheet.scroll(1000);
 assert(!sheet.top());
 sheet.move(-40);
 assert(sheet.top());
 const qr=require(app+'/reading-qr');
 const payload=qr.text(sheet.rows());
 assert(payload.includes('B58')&&payload.includes('UDS 22 55C8'));
 assert(payload.includes(sheet.rows().slice(-1)[0].value));
 assert(!payload.includes('MGULOG'));
 sheet.press();r.reset();
 assert.equal(sheet.draw(r,theme).length,1);
 assert.equal(sheet.back(),null);
 r.reset();sheet.draw(r,theme)[1].act();
 r.reset();assert.equal(sheet.draw(r,theme)[0].act(),null);
 assert.equal(sheet.back(),'close');
 assert(sheet.rows().some(r=>r.value==='UDS 22 55C8'));
 failures=false;
 assert(sheet.rows().some(r=>r.label==='All attempted readings succeeded.'));
 ctx.demo=false;
 assert.equal(open(ctx).rows()[3].label,'No readings attempted yet.');
 ctx.raw={F150:{value:'DME8FF_R',index:0xf26b4},'452B':{key:'inTarget',value:null},'5444':{key:'soot',value:0}};
 const rows=open(ctx).rows();
 assert.equal(rows.length,4);
 assert(rows[2].value.includes('DME8FF_R')&&rows[2].value.includes('0F26B4'));
 assert.equal(rows[3].value,'UDS 22 452B');
 const diesel=open({settings:{get:()=> '4'},petrol:false,variant:0x0F267C,
    cfg:{tDpf:[{did:'434A'}],history:['44D1','44D2']},names:{tDpf:'Before DPF'},glow:{},egr:{bypass:{did:'5042'}},
    rd:{key:c=>c.did,raws:{'434A':{ok:true},'44D1':{ok:false,why:'no reply'},'44D2':{ok:false,why:'',bytes:''},'5042':{ok:false,bytes:'7F 22 31'}}}});
 assert(diesel.rows()[1].value.includes('B47'));
 assert(diesel.rows()[2].value.includes('D83BX7C0'));
 assert.equal(diesel.rows().length,5);
 assert.equal(diesel.rows()[3].value,'UDS 22 44D1');
 assert.equal(diesel.rows()[4].reason,'NRC 31');
 const diagnostic=qr.text(diesel.rows());
 assert(diagnostic.includes('D83BX7C0')&&diagnostic.includes('0F267C'));
 assert(diagnostic.includes('UDS 22 5042')&&diagnostic.includes('NRC 31'));
 assert(!diagnostic.includes('434A')&&!diagnostic.includes('44D2'));
}
readingReport();
