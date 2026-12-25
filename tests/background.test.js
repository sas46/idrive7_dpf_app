'use strict';
// Exercise the built app without RHMI or a real vehicle, then attach a foreground UI.
const assert=require('assert'), fs=require('fs'), path=require('path'), vm=require('vm');
const dir=path.resolve(process.argv[2]);
let impl, queue=[], ticks=[], calls=[], miss=false, instances=0, listeners=[], now=1000, clusterUpdates=[], clusterTests=[], temperature=470, rawRegen=6, messages=[];
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'../apps/idrive7_dpf_app/app.json')));
const values=Object.fromEntries(spec.settings.map(s=>[s.key,s.default])); values.demo='off';
const settings={get:k=>values[k],set(k,v){values[k]=v;listeners.forEach(f=>f(k,v));},onChange:f=>listeners.push(f)};
class Link {constructor(){instances++;this.stats={sent:0,replies:0,missed:0};this.ready=this.available=true;} async init(){} }
class Reader {constructor(link){this.link=link;this.pick={};this.raws={};} key(c){return c.did;} static label(c){return String(c.did);} async value(k){calls.push(k);if(onRead)onRead(k);this.link.stats.sent++;if(miss){this.link.stats.missed++;return null;}this.link.stats.replies++;return k==='variant'?variant:k==='regenReq'?rawRegen:k==='tDpf'?temperature:1;} }
let completions=0,gongs=0;
class Notifications {complete(){completions++;}update(...a){clusterUpdates.push(a);} test(enabled){clusterTests.push(!!enabled);} close(){} status(){return 'test';}}
const sandbox={require(n){if(n==='./central-notification'||n==='./audio-notification'||n==='./cluster-adv'||n==='./home-widget')return require(path.join(dir,n));if(n==='./cluster-install')return {installRow:()=>({})};if(n==='./driving-request')return {createRequest:()=>({})};if(n==='./kit/i18n')return require(path.join(dir,'kit/i18n'));if(n==='./kit/mgu')return {run:x=>impl=x};if(n==='./kit/readonly-diag')return {ReadOnlyDiag:Link};if(n==='./kit/dids')return {DidReader:Reader};if(n==='./engine-profile')return require(path.join(dir,'engine-profile'));if(n==='./regeneration-status')return require(path.join(dir,'regeneration-status'));if(n==='./cluster_notifications')return {Notifications};if(n==='fs')return {readFileSync(){throw Error('empty');},writeFileSync(){}};if(n==='path')return path;if(n==='./kit/gauges')return {isNum:Number.isFinite,fmt:String};return {};},process:{hrtime:()=>[Math.floor(now/1000),now%1000*1e6],on(){}},setTimeout(f,ms){const t={f,ms};queue.push(t);return t;},clearTimeout(t){queue=queue.filter(x=>x!==t);},setInterval(f){ticks.push(f);},console};
vm.runInNewContext(fs.readFileSync(path.join(dir,'app.js'),'utf8'),sandbox);
let homeDraw, size=1, onVisible, onRead, variant=1;
const homeCells={};
const widget={active:()=>size>0,instances:()=>size?[{big:size===2,visible:true}]:[],onChange(){},loop(fps,fn){homeDraw=fn;},async set(id,k,v){homeCells[k]=v;}};
const ctx={widget,settings,log:{info(m){messages.push(m);},warn(){}},spec,dataDir:'/fake',app:{},signals:{watch:async()=>{},proxy:async()=>({}),call:async()=>{gongs++;}}};
async function next(){const t=queue.shift();assert(t);now+=t.ms;await t.f();return t.ms;}
(async()=>{const engine=await impl.background(ctx);assert.equal(instances,1);assert.equal(clusterTests.at(-1),false);settings.set('clusterTest',true);assert.equal(clusterTests.at(-1),true);settings.set('clusterTest',false);assert.equal(clusterTests.at(-1),false);await next();assert(calls.includes('regenReq'));ticks[0]();assert(clusterUpdates.some(a=>a[0]===6&&a[1]));
await homeDraw({spawnId:1,big:false,visible:true});
assert(homeCells.Title.startsWith('DPF'));
assert.equal(homeCells.TextCam,'Requested');assert.equal(gongs,1);
rawRegen=1;await next();ticks[0]();assert.equal(clusterUpdates.at(-1)[0],1);
assert(!messages.some(m=>m.startsWith('regeneration started')));
temperature=471;await next();ticks[0]();await Promise.resolve();assert.equal(gongs,2);
assert.equal(clusterUpdates.at(-1)[3],471);
await homeDraw({spawnId:1,big:false,visible:true});
assert.equal(homeCells.TextCam,'Running');
assert(messages.some(m=>m.startsWith('regeneration started')));
const decode=require(path.join(dir,'regeneration-status')).regenerationState;
for (const raw of [1,6]) {
    assert.equal(decode(raw,470),'requested');
    assert.equal(decode(raw,null),'requested');
    assert.equal(decode(raw,470.1),'running');
}
assert.equal(decode(0,550),'idle');
assert.equal(decode(3,550),null);
rawRegen=2;await next();ticks[0]();assert.equal(clusterUpdates.at(-1)[0],2);
assert(messages.some(m=>m.startsWith('regeneration started')));
settings.set('backgroundMonitor',false);let n=calls.length;await next();assert.equal(calls.length,n);assert.equal(clusterUpdates.at(-1)[1],false);
settings.set('backgroundMonitor',true);await next();assert(calls.length>n);miss=true; n=calls.length;await next();assert.equal(calls.length-n,1);assert.equal(queue[0].ms,10000);await next();assert.equal(queue[0].ms,20000);await next();assert.equal(queue[0].ms,60000);miss=false;await next();assert.equal(queue[0].ms,2000);await next();assert.equal(instances,1);
let visible=true;
engine.attach({...ctx,ui:{isVisible:name=>visible && name==="MAIN",onVisible(fn){onVisible=fn;},onClick(){}},hideButton(){},settingsRow(){},onTab(){},loop(){}});
settings.set('demo','auto');
await next();
miss=true;
for (const wait of [1000,2000,5000,5000]) {
    await next();
    assert.equal(queue[0].ms,wait);
}
now+=21000;
ticks[0](); // Auto must not load a DemoDpf during an extended stop.
assert.equal(clusterUpdates.at(-1)[1],false);
miss=false;
await next();
assert.equal(queue[0].ms,150);
calls=[];
await next();
assert(calls.includes('tDpf') && calls.includes('regenReq'));
now+=61000;
miss=true;
for(let i=0;i<4;i++) await next();
miss=false;
calls=[];
await next();
assert.deepStrictEqual(calls,['variant','regenReq']);
await next();
assert(calls.includes('soot'));
// Leaving MAIN midway through a full round must stop all remaining UI requests.
calls=[];size=0;onRead=k=>{if(k==='soot'){visible=false;onVisible();}};
await next();onRead=null;assert.deepStrictEqual(calls,['soot']);
async function expectReads(expected){
    calls=[];await next();assert.deepStrictEqual(calls,expected);
}
rawRegen=6;temperature=471;
await expectReads(['regenReq','tDpf']);ticks[0]();
assert.equal(clusterUpdates.at(-1)[3],471);
rawRegen=0;
await expectReads(['regenReq','tDpf']);ticks[0]();
await expectReads(['regenReq','tDpf','distSince']);ticks[0]();assert.equal(completions,1);await Promise.resolve();assert.equal(gongs,3);
await expectReads(['regenReq','tDpf']);
size=1;await expectReads(['regenReq','tDpf','soot','distSince']);
size=2;settings.set('widgetDpf','calc');
await expectReads(['regenReq','tDpf','sootSim','dp','distSince']);
size=0;await expectReads(['regenReq','tDpf']);
variant=0x0f267c;now+=61000;
await expectReads(['variant','regenReq','tDpf','opMode','afterTreatment']);
await expectReads(['regenReq','tDpf','opMode','afterTreatment']);
visible=true;onVisible();calls=[];await next();assert(calls.includes('ash')&&calls.includes('lock'));
console.log('headless autostart, pause/resume, notification freshness and timeout backoff: OK');})().catch(e=>{console.error(e);process.exitCode=1;});
