'use strict';
// Exercise both confirmations through the built UI and diagnostic stack with an in-memory TASU stub.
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
        sets:{demo:'off',experimentalRegen:true},
        log:{info(){},debug(){},warn(){},error(...e){errors.push(e.join(' '));}}});
    const calls = [], writes = [], listeners = [];
    hu.ctx.app = {};
    Object.assign(hu.ctx.signals,{
        proxy: async()=>({}),
        onAvailable: async(p,cb)=>cb(true),
        on: async(p,name,cb)=>listeners.push(cb),
        call: async(p,name,q)=>{
            assert.strictEqual(name,'sendTasuRequest');
            const did = q.udsData.readUInt16BE(0);
            const bytes = did === 0xf150 ? [15,38,124] : [0,0,0,0];
            calls.push(did);
            if(q.serviceID !== 0x22) writes.push(q);
            const uds = [q.serviceID+64,...q.udsData.slice(0,2),...(q.serviceID===34?bytes:[])];
            setImmediate(()=>listeners.forEach(cb=>cb({udsResponse:Buffer.from([0,0,0,0,0,0,18,0,0,...uds])})));
            return 'NO_ERROR';
        }
    });
    hu.start();
    await delay(180);
    await hu.ui.open('MAIN');
    await delay(400);
    const d = hu.display;
    await d.onTab(d.tabInfo.tabs.indexOf('Regeneration'));
    const button = () => d.pageTargets.find(t=>t.key==='request-regen');
    for(let i=0;i<60&&!button();i++) await delay(100);
    assert(button(),'No request target, reads: '+calls.map(v=>v.toString(16)));
    await button().run();
    await delay(100);
    assert.strictEqual(writes.length,0);
    await button().run();
    await delay(200);
    assert.strictEqual(writes.length,1);
    const index = calls.indexOf(0x5fb4);
    assert.deepStrictEqual(calls.slice(index-5,index),[0xf150,0x44bb,0x467e,0x5372,0x44c2]);
    assert(!button(),'A second request must be blocked by cooldown');
    assert.strictEqual(writes[0].targetAddress,18);
    assert.strictEqual(writes[0].serviceID,46);
    assert.strictEqual(writes[0].udsData.readUInt16BE(0),0x5fb4);
    assert.deepStrictEqual(errors,[]);
    console.log('Non-demo UI to simulated TASU: one write after two confirmations OK');
}
run().then(()=>process.exit(0),e=>{console.error(e,errors);process.exit(1);});
