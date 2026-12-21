'use strict';
// Exercise the real UI with a petrol-only transport.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const { EventEmitter } = require('events');
const { headUnit } = require('../kit/tools/hu-stub');
const stage = path.resolve(process.argv[2] || 'dist/idrive7_dpf_app');
const app = path.join(stage, 'source/javascript');
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dpf-view-'));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const errors = [];

class Transport extends EventEmitter {
    static available() { return true; }
    connect() {
        this.native = this.touch = this.ready = true;
        this.screen = {w:1920,h:720};
        setImmediate(() => this.emit('ready'));
    }
    grab() {} claim() {} place() {} dropLayer() {}
    show(on) { this.visible = on; }
    frame() {}
}
require(path.join(app,'kit/renderd')).RenderClient = Transport;

async function run() {
    const hu = headUnit(stage,{live:true,closed:true,dataDir,image:async()=>{},
        sets:{demo:'off',experimentalRegen:true,engineProfile:'petrol'},
        log:{info(){},debug(){},warn(){},error(...e){errors.push(e.join(' '));}}});
    const reads=[],calls = [], writes = [], listeners = [];
    hu.ctx.app = {};
    let slot=0;
    const changes=[];
    hu.ctx.widget={active:()=>slot>0,instances:()=>slot?[{visible:true,big:slot===2}]:[],
        onChange:fn=>changes.push(fn),loop(){}};
    function place(size){slot=size;changes.forEach(fn=>fn('resize'));}
    Object.assign(hu.ctx.signals,{
        proxy: async()=>({}),
        onAvailable: async(p,cb)=>cb(true),
        on: async(p,name,cb)=>listeners.push(cb),
        call: async(p,name,q)=>{
            assert.strictEqual(name,'sendTasuRequest');
            calls.push(q.serviceID);
            const did = q.udsData[0];
            const bytes = did === 0 ? [0,16,0,0] : [31,64];
            
            if(q.serviceID===34){
                const id=did*256+q.udsData[1];
                reads.push(id);
                const reply=[98,did,q.udsData[1],...(id===0xf150?[15,38,180]:[0,100])];
                setImmediate(()=>listeners.forEach(cb=>cb({udsResponse:Buffer.from([0,0,0,0,0,0,18,0,0,...reply])})));
                return 'NO_ERROR';
            }
            if(q.serviceID !== 1) writes.push(q);
            const uds = [q.serviceID+64,...q.udsData.slice(0,2),...(q.serviceID===1?bytes:[])];
            setImmediate(()=>listeners.forEach(cb=>cb({udsResponse:Buffer.from([0,0,0,0,0,0,18,0,0,...uds])})));
            return 'NO_ERROR';
        }
    });
    hu.start();
    await delay(180);
    await hu.ui.open('MAIN');
    await delay(400);
    const d = hu.display;
    await d.pageTargets.find(t=>t.key==='issues').run();
    assert.equal(d.sheet.title,'Diagnostic readings');
    assert.equal(d.sheetTargets[0].act(),'close');
    d.closeSheet();
    await delay(120);

    await d.onTab(d.tabInfo.tabs.indexOf('Live data'));

    await delay(2400);
    assert(calls.includes(1)&&calls.every(id=>id===1||id===34));
    assert(reads[0]===0xf150&&reads.includes(0x5444)&&reads.every(id=>[0xf150,0x5444,0x5446,0x5448,0x54b7,0x579b,0x55c8,0x55ce,0x54b6,0x57cc].includes(id)),JSON.stringify(reads));
    assert(!d.tabInfo.tabs.includes('Regeneration'));
    hu.ui.home();await delay(200);
    reads.length=calls.length=0;
    // DME8FF_R has no validated OPF regen DID. No substitute OBD or diesel polling.
    await delay(2200);
    assert.deepStrictEqual(calls,[]);
    place(1);await delay(350);
    assert.deepStrictEqual(reads.slice().sort(),[0x5444,0x579b].sort());
    reads.length=0;place(2);await delay(350);
    assert.deepStrictEqual(reads.slice().sort(),[0x5444,0x579b,0x57cc].sort());
    place(0);assert(calls.every(sid=>sid===34));
    assert.equal(writes.length,0);
    assert(!hu.settings.shown(hu.settings.item('experimentalRegen')));
    assert(!hu.settings.shown(hu.settings.item('glowCylinders')));
    assert(!hu.settings.shown(hu.settings.item('sootMax')));
    assert(!hu.settings.shown(hu.settings.item('widgetDpf')));
    assert(hu.settings.shown(hu.settings.item('widgetOpf')));
    hu.settings.set('engineProfile','diesel');
    assert(hu.settings.get('experimentalRegen'));
    assert(hu.settings.shown(hu.settings.item('widgetDpf')));
    assert(!hu.settings.shown(hu.settings.item('widgetOpf')));
    assert.deepStrictEqual(errors,[]);
    console.log('Petrol UI: no diesel requests, no writes, preferences retained');
}
run().then(()=>process.exit(0),e=>{console.error(e,errors);process.exit(1);});
