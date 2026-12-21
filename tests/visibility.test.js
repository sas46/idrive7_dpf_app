'use strict';
// Run the built app, its actual display loop and the emulator's RHMI stub.
// Only replace the transport to the GPU and count calls into each model.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const { EventEmitter } = require('events');
const { headUnit } = require('../kit/tools/hu-stub');
const stage = path.resolve(process.argv[2] || 'dist/idrive7_dpf_app');
const app = path.join(stage, 'source/javascript');
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dpf-view-'));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const draws = [], errors = [];
let frames = 0, canvases = 0;
class Transport extends EventEmitter {
    static available() { return true; }
    connect() {
        this.native = this.touch = this.ready = true;
        this.screen = {w:1920,h:720};
        setImmediate(() => this.emit('ready'));
    }
    grab() {} claim() {} place() {} dropLayer() {}
    show(on) { this.visible = on; }
    frame() { frames++; }
}
require(path.join(app,'kit/renderd')).RenderClient = Transport;
for (const [file,key] of [['illustration','drawDpf'],['glow-plugs','drawGlowPlugs'],['egr','drawEgr']]) {
    const mod = require(path.join(app,file)), draw = mod[key];
    mod[key] = (...args) => {
        draws.push(key === 'drawDpf' && !args[5] ? 'overview' : key);
        return draw(...args);
    };
}
const opts = {live:true,closed:true,dataDir,image:async()=>{},sets:{demo:'on',language:'it'},
    log:{debug(){},info(){},warn(){},error(...e){errors.push(e.join(' '));}}};
async function run() {
    fs.writeFileSync(path.join(dataDir,'settings.json'),JSON.stringify({showGlowPlugs:false}));
    const hu = headUnit(stage,opts), d = hu.display, ui = hu.ui;
    const field = hu.settings.item('showGlowPlugs');
    assert(field.default && field.group==='Various settings' && hu.settings.get(field.key));
    const canvas = hu.ctx.canvas;
    hu.ctx.canvas = (...args) => { canvases++; return canvas(...args); };
    hu.start();
    await delay(120);
    assert.deepStrictEqual([canvases,frames],[0,0]);
    await ui.open('MAIN');
    await delay(380);
    assert(canvases > 0 && canvases < 5);
    assert.deepStrictEqual(errors,[]);
    function only(name) {
        assert.deepStrictEqual([...new Set(draws)],name ? [name] : []);
        draws.length = 0;
    }
    only('overview');
    await d.pageTargets.find(t=>t.key==='issues').run();
    assert.equal(d.sheet.title,'Diagnostic readings');
    d.sheetTargets[1].act();
    d._paintSheet();
    assert.equal(d.sheetTargets.length,2);
    d.sheetTargets[1].act();
    d._paintSheet();
    assert(d.sheetTargets.length>=2);
    assert.equal(d.sheetTargets[0].act(),null);
    d._paintSheet();
    assert.equal(d.sheetTargets[0].act(),'close');
    d.closeSheet();
    await delay(120);
    only('overview');
    assert.strictEqual(d.tabInfo.tabs[1],'3D VIEW');
    for (const [index,key] of [[0,'drawDpf'],[1,'drawGlowPlugs'],[2,'drawEgr']]) {
        if (!index) await d.onTab(1);
        else await d.pageTargets.find(t=>t.key==='view-'+index).run();
        await delay(280);
        only(key);
    }
    async function idle(ms) {
        const before = [canvases,frames];
        d.gpu.emit('tick');
        await delay(ms);
        assert.deepStrictEqual([canvases,frames],before);
        only(null);
    }
    d.gpu.emit('state',{front:false});
    await idle(330);
    d.gpu.emit('state',{front:true});
    await delay(120); only('drawEgr');
    ui.hasFocus = () => false; d._pageChanged();
    await idle(330);
    ui.hasFocus = () => true; d._pageChanged();
    await delay(120); only('drawEgr');
    d._openTab(d._tabList().settings);
    await delay(340);
    assert(d.sheet);
    only(null);
    hu.settings.set(field.key,false);
    assert(!d._tabList().tabs.includes('3D VIEW'));
    d._openTab(1); // Live Data, with 3D VIEW disabled
    await delay(320); only(null);
    for (const index of [1,2,0]) {
        await d.pageTargets.find(t=>t.key==='live-'+index).run();
        await delay(120);
        only(null);
    }
    hu.settings.set('raw',true);
    await d.onTab(1);
    for(let i=0;i<3;i++)await d.pageTargets.find(t=>t.key==='raw-next').run();
    only(null);
    hu.settings.set('raw',false);
    hu.settings.set(field.key,true);
    await d.onTab(1);
    await delay(150); only('drawEgr');
    ui.home();
    await idle(1550); // includes renderer keepalive
    assert(!d.keepTimer && !d.last, 'hidden renderer retained its watchdog or frame');
    assert.deepStrictEqual(errors,[]);
    hu.settings.set(field.key,false);
    assert.strictEqual(headUnit(stage,opts).settings.get(field.key),false);
    console.log('Visibility, model isolation, idle GPU and saved 3D VIEW preference: OK');
}
run().then(()=>process.exit(0),e=>{console.error(e,errors);process.exit(1);});
