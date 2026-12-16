'use strict';
const assert = require('assert');
const path = require('path');
const EventEmitter = require('events');
const app = path.resolve(process.argv[2] || 'dist/idrive7_dpf_app/source/javascript');
const {query, installRow} = require(path.join(app,'cluster-install'));
const {listSheet} = require(path.join(app,'kit/sheet'));
const component = {id:'cluster-render',kind:'tool',status:'available',compat:'yes',
    from:'robertnisipeanu/idrive-apps',version:'0.8.9',source:'apps'};
function mock(version) {
    const socket = new EventEmitter(), writes = [];
    let result;
    socket.setEncoding = () => {};
    socket.destroy = () => {socket.closed = true;};
    socket.write = data => writes.push(JSON.parse(data));
    query(version,(...r)=>{result=r;}, p=>{
        assert.strictEqual(p,'/dev/shm/mgu-updater/updater.sock');
        return socket;
    },50);
    socket.emit('connect');
    assert.deepStrictEqual(writes,[{op:'status'}]);
    return {socket, writes, status:()=>result && result[0], state(changes={}, other={}) {
        const data = JSON.stringify({type:'state',components:[{...component,...changes}],...other})+'\n';
        socket.emit('data',data.slice(0,20));
        socket.emit('data',data.slice(20));
    }};
}
for(const [c,s] of [[{from:'untrusted'}],[{compat:'no'}],[{blocked:true}],[{version:'1'}],
    [{installAs:'other'}],[{}, {online:false}],[{}, {components:[]}],[{}, {busy:{id:'another'}}],
    [{}, {sources:[{id:'apps',type:'github',label:'other'}]}]]) {
    const m=mock('0.8.9'); m.state(c,s);
    assert.strictEqual(m.status(),'Check MGU Store');
    assert.strictEqual(m.writes.length,1);
}
for (const [c,expected] of [[{error:'failed'},'Installation failed'],[{installed:'0.8.9'},'Service unavailable'],
    [{pendingReboot:true},'Restart required']]) {
    const m=mock('0.8.9');
    m.state(); m.state(); m.state({queued:true}); m.state(c);
    assert.strictEqual(m.status(),expected);
    assert.deepStrictEqual(m.writes.slice(1),[{op:'install',id:'cluster-render'}]);
    assert(m.socket.closed);
}
const read=mock(); read.state(); assert.strictEqual(read.status(),'Not installed');
assert.strictEqual(read.writes.length,1);
const missing=mock(); missing.socket.emit('error',new Error()); assert.strictEqual(missing.status(),'Service unavailable');
let sends=0, finish;
const row=installRow(cb=>cb(false),(version,done)=>{
    if (!version) return done('Not installed','0.8.9');
    assert.strictEqual(version,'0.8.9'); sends++; finish=done;
});
const schema=require(path.join(app,'kit/app-spec.json')).settings.filter(s=>s.key==='clusterEnabled');
const sh=listSheet({schema,get:()=>false},null,{extra:()=>[row]});
assert.strictEqual(sh.rows().length,1);
sh.press(); assert.strictEqual(sh.rows()[1].value,'Not installed');
sh.move(1); sh.press(); sh.press(); sh.press(); // cancel
sh.press(); sh.back(); assert.strictEqual(sends,0);
sh.press(); sh.press(); sh.move(1); assert.strictEqual(sends,0);
sh.press(); sh.press(); assert.strictEqual(sends,1);
assert.strictEqual(row.value(),'Installing');
finish('Restart required'); assert.strictEqual(row.value(),'Restart required');
assert.strictEqual(installRow(cb=>cb(true),()=>assert.fail()).value(),'Ready');
const timeout=mock('0.8.9');timeout.state();
setTimeout(()=>{assert.strictEqual(timeout.status(),'Check MGU Store');console.log('Cluster install tests passed');},90);
