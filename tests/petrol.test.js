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
    assert(!labels.includes('Fuel')&&!labels.includes('Average')&&labels.includes('Regeneration status unavailable'));
    opts.showModel=false;
    render({substrate:610,filterTemp:500,inlet:805},true);
    assert.equal(bar.value,932);assert.equal(bar.zoneFrom,1382);
    render({inlet:805});assert.equal(bar.value,805);assert(labels.includes('OPF inlet sensor'));
    bar=null;
    render({});assert.equal(bar,null);assert(!labels.includes('Before OPF'));
    render({filterTemp:500,before:701});assert(labels.includes('Internal OPF temperature'));
    render({before:701,inlet:805});assert.equal(bar.value,701);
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
 const hits=sheet.draw(r,theme);assert.equal(hits.length,2);
 hits[1].act();r.reset();assert(sheet.draw(r,theme).length>=2);
 const draft=qr.pages(payload,true);
 assert(draft[0].startsWith('mailto:?body='));
 assert(decodeURIComponent(draft[0]).includes('B58'));
 const big=qr.pages(Array(100).fill(payload).join('\n'),true);
 assert(big.length>1&&big.every(p=>Buffer.byteLength(p)<1800));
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
    rd:{key:c=>c.did,raws:{'434A':{ok:true,bytes:'62 43 4A 01 02'},'44D1':{ok:false,why:'no reply'},'44D2':{ok:false,why:'',bytes:''},'5042':{ok:false,bytes:'7F 22 31'}}}});
 assert(diesel.rows()[1].value.includes('B47'));
 assert(diesel.rows()[2].value.includes('D83BX7C0'));
 assert.equal(diesel.rows().length,5);
 assert.equal(diesel.rows()[3].value,'UDS 22 44D1');
 assert.equal(diesel.rows()[4].reason,'NRC 31');
 const diagnostic=qr.text(diesel.rows());
 assert(diagnostic.includes('D83BX7C0')&&diagnostic.includes('0F267C'));
 assert(diagnostic.includes('UDS 22 5042')&&diagnostic.includes('NRC 31'));
 assert(diagnostic.includes('434A RAW 62 43 4A 01 02')&&!diagnostic.includes('44D2'));
}
readingReport();

async function opfReport(){
 const {create,temperatureKey,maps}=require(app+'/petrol-dids');
 const {report}=require(app+'/reading-report'),qr=require(app+'/reading-qr');
 const settings={get:k=>({sparkLayout:'B58',demo:'off'})[k]};
 for(const family of Object.keys(maps)){
    const map=maps[family],data={};
    for(const k of ['inlet','before','substrate','filterTemp']){
        if(!map[k])continue;
        data[k]=0;
        assert.equal(temperatureKey(data),k);
    }
 }
 for(const dual of [false,true]){
    const sent=[];
    const r=create({diag:{physical:async(addr,sid,q)=>{
        const id=q[0]*256+q[1];
        if(id===0xf150)return [98,...q,15,38,180];
        sent.push(id);
        if(id===0x50d0)return [98,...q,0,0,0,4];
        if(id===0x55ce)return [98,...q,0x13,0x3c];
        return [127,34,49];
    }}},()=>1000,()=>dual);
    await r.poll(()=>true,['substrate','before','verifyOpf','injection','injectionTarget','outlet']);
    assert.equal(sent.length,4);
    assert(sent.includes(0x54b6)&&sent.includes(0x54b7)===!dual);
    assert.equal(r.snapshot().injectionTarget,4);
    assert.equal(r.snapshot().injection,null);
    sent.length=0;
    await r.poll(()=>true,['substrate','before','outlet']);
    assert.deepEqual(sent.sort(),dual?[0x55ce,0x55d1]:[0x55ce]);
    assert(Math.abs((dual?r.snapshot().banks[0]:r.snapshot()).outlet-219.26)<.001);
    const payload=qr.text(report({settings,petrol:true,raw:r.snapshot().raw}));
    assert(payload.includes('50D0 Injection duration target RAW 62 50 D0 00 00 00 04'));
 }
 for(const rate of [1,2,5,10]){
    let now=0;
    const reader=create({diag:{physical:async(addr,sid,q)=>{
        const id=q[0]*256+q[1];
        if(id===0xf150)return [98,...q,15,38,180];
        if(id===0x54b6||id===0x54b7)return [127,34,49];
        return [98,...q,30,52];
    }}},()=>now,()=>false,()=>rate);
    const keys=require(app+'/petrol').create(settings,()=>now).keys();
    for(;now<60000;now+=1000){
        if(now%(rate*1000)===0)await reader.poll(()=>true,keys);
        assert.equal(temperatureKey(reader.snapshot()),'filterTemp');
        if(now===rate*1000){
            const raw=reader.snapshot().raw;
            const rows=report({petrol:true,raw,settings});
            assert.equal(rows.length,4);
            const payload=qr.text(rows);
            assert(payload.includes('manual only: 54B6 54B7'));
            assert(!raw['54B6']&&!raw['54B7']);
            assert(payload.includes('579B Internal OPF temperature RAW 62 57 9B 1E 34'));
            assert(payload.includes('55C8 OPF inlet sensor RAW 62 55 C8 1E 34'));
            assert(payload.includes('62 54 44')&&payload.includes('55CE After OPF RAW 62 55 CE'));
            qr.encode(rows);
        }
    }
    assert.equal(temperatureKey(reader.snapshot()),undefined);
 }
 console.log('OPF temperature selection, B58 NRC 31, QR and rotating polling OK');
}
async function qualityChecks(){
 const {create,temperatureKey}=require(app+'/petrol-dids');
 const {report}=require(app+'/reading-report'),qr=require(app+'/reading-qr');
 const settings={get:k=>({sparkLayout:'B58',demo:'off',rate:2})[k]};
 let time=0,mode='ok',count=0,id=0xb4,ref=0,ab=true;
 const reader=create({diag:{physical:async(addr,sid,q)=>{
    const did=q[0]*256+q[1];
    if(did===0xf150)return [98,...q,15,38,id];
    if(did===0x55c8)return [98,...q,10,ab?171:172];
    count++;
    if(mode==='timeout')return null;
    if(mode==='nrc')return [127,34,49];
    return [98,...q,25,81+ref];
 }}},()=>time,()=>false);
 async function poll(t){
    time=t;
    await reader.poll(()=>true,['filterTemp','inlet']);
    return reader.snapshot();
 }
 let d=await poll(0);
 assert.equal(temperatureKey(d),'filterTemp');
 ref++;await poll(2000);d=await poll(4000);
 assert(d.suspectInlet);
 assert(!temperatureKey({inlet:d.inlet,suspectInlet:true}));
 assert(qr.text(report({settings,petrol:true,raw:d.raw})).includes('CHECK repeated'));
 ab=false;mode='timeout';d=await poll(6000);
 assert(!d.suspectInlet&&d.raw['579B'].held&&Number.isFinite(d.filterTemp));
 assert.equal(d.raw['579B'].seconds,2);
 const text=qr.text(report({settings,petrol:true,raw:d.raw}));
 assert(text.includes('RAW 62 57 9B 19 52')&&text.includes('579B 3/1/0/0 held 2s'));
 await poll(7000);assert.equal(count,4);
 await poll(8000);await poll(12000);assert.equal(count,5);
 await poll(13000);assert.equal(count,6);
 time=19000;assert(!reader.snapshot().filterTemp);
 mode='ok';d=await poll(23000);assert(Number.isFinite(d.filterTemp));
 mode='nrc';d=await poll(25000);assert(!d.filterTemp);
 await poll(55000);d=await poll(85000);
 assert.equal(d.raw['579B'].refused,3);
 const attempts=count;await poll(150000);assert.equal(count,attempts);
 id=0xb8;mode='ok';d=await poll(211000);
 assert.equal(d.raw['579B'].ok,1);
 const view=require(app+'/petrol').create(settings,()=>time);
 view.tick({inActual:110.9,inTarget:110.3,outActual:120,outTarget:119.2,targetUnit:'°CA'});
 assert(Math.abs(view.widgetData().data.inDev-.6)<1e-6);
 assert(Math.abs(view.widgetData().data.outDev-.8)<1e-6);
 view.tick({inActual:110.9,inTarget:110.3,targetUnit:'°'});
 assert.equal(view.widgetData().data.inDev,null);
 console.log('Timeout retention and backoff, repeated inlet, NRC pause, DME change and VANOS units OK');
}
qualityChecks().catch(e=>{console.error(e);process.exitCode=1;});
opfReport().catch(e=>{console.error(e);process.exitCode=1;});
