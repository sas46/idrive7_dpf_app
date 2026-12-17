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
