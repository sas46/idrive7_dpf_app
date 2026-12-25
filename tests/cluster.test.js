'use strict';
// Run after build; test the actual packaged JS with a fake renderer.
const assert=require('assert'), E=require('events'), path=require('path');
const {Notifications,frame}=require(path.resolve(process.argv[2], 'cluster_notifications.js'));
let now=100, opts={clusterEnabled:true,clusterRequested:true,clusterRunning:true,clusterCompleted:true,clusterDuration:5,clusterMode:'icon'}, last;
class Mock extends E {connect(){this.ready=true;this.emit('ready');} close(){} drop(){} image(o){last=o;return 1;} pixels(r,d,p){assert.equal(p.length,last.w*last.h*4);return true;}}
const n=new Notifications({get:k=>opts[k]},console,()=>now,()=>new Mock());
n.update(6,true,false);assert.equal(last.w,460);assert.equal(last.exclusive,false);assert.equal(last.contend,true);assert.equal(last.target,'map');assert.equal(last.y,372);
now+=5001;n.update(6,true,false);assert.equal(last.w,80);
n.update(4,true,false);assert.equal(last.w,460);n.update(4,false,false);assert.equal(n.cr,null);
n.complete();n.update(0,true,false);assert.equal(last.w,460);now+=6000;n.update(0,true,false);assert.equal(n.cr,null);
opts.clusterMode='temporary';n.update(6,true,false);now+=6000;n.update(6,true,false);assert.equal(n.cr,null);
opts.clusterMode='bar';n.update(4,true,false);now+=6000;n.update(4,true,false);assert.equal(last.w,460);opts.clusterEnabled=false;n.update(4,true,false);assert.equal(n.cr,null);
opts.clusterEnabled=true;n.test(true);n.update(0,false,false);assert.equal(last.w,460);assert.equal(n.testActive,true);n.test(false);n.update(0,false,true);assert.equal(n.testActive,false);assert.equal(n.cr,null);
n.update(1,true,false);assert.equal(n.state,'requested');
n.update(2,true,false);assert.equal(n.state,'running');
n.update(3,true,false);assert.equal(n.cr,null);
assert.equal(frame('requested',true,false)[(40*80+5)*4+3],220);
console.log('cluster notifications: OK');

opts.clusterEnabled=true;
for(const status of ['PASSIVE_CONDITIONS','WARM_UP','PASSIVE_REGEN_CONFIRMED','UNKNOWN']){
 n.updatePetrol(status);assert.strictEqual(n.cr,null);
}
for(const status of ['ACTIVE_REQUESTED','ACTIVE_RUNNING','ACTIVE_COMPLETED','ACTIVE_INTERRUPTED','HIGH_LOAD','FAULT']){
 n.updatePetrol(status,now);assert.strictEqual(n.cr,null);
 now+=1100;n.updatePetrol(status,now-1100);assert.strictEqual(n.cr,null);
 n.updatePetrol(status,now);assert(n.desired.title.startsWith('OPF '));
 const same=n.cr;now+=1100;n.updatePetrol(status,now);assert.strictEqual(n.cr,same);
}
n.updatePetrol('UNKNOWN',now);assert.strictEqual(n.cr,null);
opts.clusterMode='temporary';now+=7000;n.updatePetrol('FAULT',now);now+=1200;n.updatePetrol('FAULT',now);assert.strictEqual(n.cr,null);
opts.activeOPF=false;n.updatePetrol('ACTIVE_RUNNING',now);now+=1100;n.updatePetrol('ACTIVE_RUNNING',now);assert.strictEqual(n.cr,null);

// ADV routing requires the active scene, not just an enabled 0x111 slot.
const root=path.resolve(process.argv[2]),adv=require(root+'/cluster-adv');
const yes='target map: slot 0x100\nslot 0x111 status 2: 0x999 class 0 map 3, 0x1000360 class 0 map 1\n';
const no='slot 0x111 status 1: 0x01000360 class 1 map 3\n';
assert(adv.active(yes)&&adv.active('slot 0x111 status 1: 0x01000360 class 5 map 2'));
for(const line of [no,'',yes.replace('status 2','status 0'),yes.replace('1000360','1000310'),
    yes.replace('slot 0x111','slot 0x1110'),yes.replace('map 1','map 10')])assert(!adv.active(line));
class Renderer extends E {
    constructor(){super();this.backend='id7';this.targets='map:1088x480,panel:1920x720,hud:800x480';this.images=[];this.queries=0;}
    connect(){this.ready=true;this.emit('ready');}
    close(){this.ready=false;this.current=null;}
    status(){this.queries++;}
    drop(id){assert.equal(id,this.current.id);this.current=null;}
    image(o){assert(!this.current);this.current={id:this.images.length+1,...o};this.images.push(this.current);return this.current.id;}
    set(id,p){assert.equal(id,this.current.id);Object.assign(this.current,p);}
    pixels(id,rect,data){assert.equal(data.length,this.current.iw*this.current.ih*4);assert.equal(data[(this.current.iw*45+40)*4+3],220);return true;}
}
const prefs={...opts,activeOPF:true,clusterMode:'icon',clusterDuration:5};
const settings={get:k=>prefs[k],set:(k,v)=>prefs[k]=v};
let mock;
const ctrl=new Notifications(settings,{},()=>now,()=>mock=new Renderer());
function status(line){ctrl.probe(mock);mock.emit('status',line);}
try{
    ctrl.update(6,true,false);
    assert(!mock.current);assert.equal(mock.queries,1);status(no);assert.equal(mock.current.target,'map');
    now+=6000;ctrl.update(6,true,false);assert.equal(mock.current.w,80);
    status(yes);assert.equal(mock.current.target,'panel');assert(!mock.current.exclusive&&!mock.current.contend);
    assert.equal(mock.current.w,352);assert.equal(mock.current.h,400);
    now+=2000;status(no);assert.equal(mock.current.target,'map');assert.equal(mock.current.w,80);
    status(yes);now+=3001;ctrl.update(6,true,false);assert(!mock.current);
    status(yes);assert(!mock.current);status(no);assert.equal(mock.current.target,'map');
    ctrl.update(4,true,false);status(yes);assert.equal(mock.current.target,'panel');
    ctrl.probe(mock);now+=1501;ctrl.probe(mock);assert.equal(mock.current.target,'map');
    mock.emit('status',yes);assert.equal(mock.current.target,'map'); // stale reply
    status(yes);assert.equal(mock.current.target,'panel');
    mock.ready=false;mock.emit('disconnected');assert(!mock.current);
    mock.connect();assert(!mock.current);status(no);assert.equal(mock.current.target,'map');
    ctrl.update(null,false,false);assert(!ctrl.cr);
    const group='Instrument cluster notification settings';
    const extra=adv.row(group,settings,ctrl);
    settings.schema=require(root+'/kit/app-spec.json').settings.filter(s=>s.group===group);
    const menu=require(root+'/kit/sheet').listSheet(settings,null,{extra:()=>[extra]});
    settings.display=()=>'';menu.group=group;
    assert.equal(menu.rows().slice(-1)[0].label,extra.label);
    const sheet=extra.open();
    sheet.press();assert(ctrl.testing());status(no);assert(!mock.current);
    status(yes);assert.equal(mock.current.target,'panel');
    const before=mock.current.id;
    sheet.tilt('E');sheet.tilt('N');assert.equal(mock.current.x,1254);assert.equal(mock.current.y,90);
    sheet.move(1);sheet.press();sheet.tilt('W');assert.equal(mock.current.x,1253);
    assert.equal(mock.current.id,before);
    sheet.move(1);sheet.press();assert.equal(mock.current.x,1244);
    assert.equal(mock.current.y,100);
    sheet.move(1);sheet.press();assert.equal(mock.current.h,360);
    sheet.move(1);sheet.press();sheet.press();assert.equal(mock.current.h,440);
    assert.equal(mock.current.id,before);
    for(let i=0;i<8;i++)sheet.press();
    assert.equal(mock.current.h,560);
    assert.equal(adv.position(settings).zoom,140);
    sheet.move(-2);sheet.press();assert.equal(mock.current.h,400);
    assert.equal(sheet.back(),'close');assert(!ctrl.cr&&!ctrl.testing());
    ctrl.updatePetrol('ACTIVE_RUNNING',now);now+=1000;ctrl.updatePetrol('ACTIVE_RUNNING',now);
    status(yes);assert.equal(mock.current.target,'panel');
    now+=5001;ctrl.updatePetrol('ACTIVE_RUNNING',now);assert(!mock.current);
    status(no);assert.equal(mock.current.w,80);
    ctrl.close();
    const id8=new Renderer();id8.backend='id8';
    assert(!adv.supported(id8));id8.backend='id7';id8.targets='map:1088x480';assert(!adv.supported(id8));
    console.log('ADV routing, timed card, joystick, test teardown, stale status and reconnect OK');
}finally{ctrl.close();}

// Verify the common test clock independently of the polling loop.
const realInterval=global.setInterval,realClear=global.clearInterval;
try{
    let next;
    global.setInterval=(fn,ms)=>{assert.equal(ms,2000);next=fn;return fn;};
    global.clearInterval=id=>{if(id===next)next=null;};
    const shown=[];
    const stop=require(root+'/notification-test').cycle(stage=>shown.push(stage));
    next();next();next();stop();
    assert.deepEqual(shown,['requested','running','completed','requested']);
    assert.equal(next,null);
}finally{global.setInterval=realInterval;global.clearInterval=realClear;}

async function audioTest(){
    const calls=[],prefs={clusterEnabled:false};
    const settings={get:k=>prefs[k],set:(k,v)=>{prefs[k]=v;}};
    const signals={proxy:async(name,instance)=>{
        assert(name.endsWith('.IGPCommand'));assert.equal(instance,'1');return {};
    },call:async(p,method,args)=>{assert.equal(method,'requestGong');calls.push(args);}};
    const create=require(path.resolve(process.argv[2],'audio-notification.js')).create;
    const audio=create(settings,signals,console,()=>now);
    for(const s of ['idle','requested','requested',null,'running','running','completed','completed'])await audio.update(s);
    assert.deepEqual(calls.map(c=>c.identifier),[208,208,208]);
    assert(calls.every(c=>c.duration==='SINGLE'&&c.type==='SAMPLE_GONG'));
    assert.equal(new Set(calls.map(c=>c.handle)).size,3);
    const integerSignals={...signals,loadConfig:()=>({methods:{requestGong:{schema:{e:[
        {n:'type',t:'UInt8'},{n:'duration',t:'UInt8'}]}}}}),
        call:async(p,m,args)=>{assert.equal(args.type,16);assert.equal(args.duration,0);}};
    assert(await create(settings,integerSignals,console,()=>now).update('requested'));
    const menu=audio.row('cluster').open();
    menu.press();assert.strictEqual(prefs.audioNotification,false);
    await audio.update('running');menu.move(4);menu.press();
    assert.equal(calls.length,3);
    menu.move(-4);menu.press();menu.move(1);menu.press();
    assert.strictEqual(prefs.audioNotification_requested,false);
    await audio.update('requested');assert.equal(calls.length,3);
    await audio.update('running');assert.equal(calls.length,4);
    menu.move(3);menu.press();
    await new Promise(resolve=>setImmediate(resolve));
    menu.onClose();assert.equal(calls.length,5);
    audio.reset();audio.petrol('ACTIVE_RUNNING',10);now+=1000;
    audio.petrol('ACTIVE_RUNNING',10);assert.equal(calls.length,5);
    await audio.petrol('ACTIVE_RUNNING',11);await audio.petrol('ACTIVE_RUNNING',12);
    assert.equal(calls.length,6);
    assert.strictEqual(await create(settings,{},{warn(){}},()=>now).update('completed'),false);
    console.log('Audio stages, deduplication, independent switch, test, unavailable service OK');
}
audioTest().catch(e=>{console.error(e);process.exitCode=1;});

async function centralTest(){
    const create=require(root+'/central-notification').create;
    const prefs={},settings={get:k=>prefs[k],set:(k,v)=>{prefs[k]=v;}};
    const wait=()=>new Promise(resolve=>setImmediate(resolve));
    const calls=[],written=[];
    const log={warn:()=>{}};
    let gear,ok;
    const signals={watch:async(i,n,h)=>{gear=h.statusGearboxDrive;}};
    const rhmiApplication={getByName:()=>true,openState:async k=>calls.push(k),closeState:async k=>calls.push('close '+k)};
    const app={rhmiApplication};
    const central=create({settings,signals,log,app});
    central.attach({onClick:(k,f)=>{ok=f;},text:async(k,msg)=>written.push(msg)});
    central.event('running');assert.equal(calls.length,0);
    const menu=central.row.open();menu.press();
    central.event('running');await wait();
    assert.equal(calls[0],'REGEN_POP');assert.equal(written.length,1);
    ok();await wait();assert.equal(calls[1],'close REGEN_POP');
    menu.move(3);menu.press();
    central.event('running');await wait();assert.equal(written.length,1);
    gear({statusActualStageDrive:'R'});central.event('completed');await wait();assert.equal(written.length,1);
    gear({statusActualStageDrive:'D'});
    menu.move(-2);menu.press();
    let notify,beat;
    const commands=[];
    const proxy={
        init:async()=>{},waitUntilAvailable:async()=>{},
        interactionState:{getValue:async()=>'READY'},
        heartBeat:{subscribe:async fn=>{beat=fn;return 1;},unsubscribe:async()=>{}},
        notify:{subscribe:async fn=>{notify=fn;return 2;},unsubscribe:async()=>{}},
        start:async()=>{},abort:async()=>{},keepAlive:async()=>{},
        proceed:async({responseParameters:m})=>{
            const name=m.get(100);commands.push(name);
            const id={createResource:150,createBanner:152,createNotification:151}[name];
            if(name==='createNotification'){
                assert.strictEqual(m.get(4),'150');assert.strictEqual(m.get(5),'152');
                assert.strictEqual(m.get(18),'true');
            }
            notify({interactionParameters:new Map([[id,String(id)]])});
        }
    };
    app.getUseCaseFactory=async()=>({create:async()=>({proxy,token:123})});
    central.event('completed');await wait();beat();
    assert.deepEqual(commands,['createResource','createBanner','createNotification']);
    assert.equal(central.error(),'');central.close();
    app.getUseCaseFactory=async()=>{throw Error('service unavailable');};
    central.event('requested');await wait();assert(central.error().includes('unavailable'));
    central.close();
    console.log('Central display: popup, reverse, preferences, banner/entry handshake and service refusal OK');
}
centralTest().catch(e=>{console.error(e);process.exitCode=1;});
