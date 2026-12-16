'use strict';
const assert = require('assert');
const dir = require('path').resolve(process.argv[2]);
const { Diag } = require(dir + '/kit/diag');
const { observe, regenerationState } = require(dir + '/regeneration-status');
const { createRequest, serviceRecord, blocked } = require(dir + '/driving-request');
const variant = 0x0F267C, idle = { variant, lock:0, regenReq:0 };
let writes = [], response, opened = 0;
Diag.prototype.init = async function () { opened++; this.p = {}; this.available = true; };
Diag.prototype.physical = async (target,sid,data,ms,match,opts) => {
    writes.push({target,sid,data,opts});
    return response;
};
const ctx = { app:{}, log:{warn() {}} };
function make(changes, store={}, view=ctx) {
    const values = Object.assign({ F150:variant, '44C2':0, '44BB':0, '467E':0, '5372':0 }, changes);
    return createRequest(view, { read:async c=>values[c.did] }, ()=>1000, store, ()=>{});
}
(async () => {
    const flags = {};
    assert(!observe(flags,{variant,opMode:2,afterTreatment:1}));
    assert(!observe(flags,{variant,opMode:0,afterTreatment:0}));
    assert(observe(flags,{variant,opMode:2}));
    assert(observe(flags,{variant,afterTreatment:1}));
    assert(!observe(flags,{variant,afterTreatment:255,opMode:0xffffffff}));
    assert(!observe(flags,{variant:0x0F1F70,opMode:2}));
    assert.equal(regenerationState(null,null,true),'running');
    assert.equal(regenerationState(6,470),'requested');
    assert.equal(regenerationState(1,471),'running');
    assert.equal(serviceRecord(1),null);
    const ok = ()=>true;
    for (const change of [{variant:0},{lock:1},{lock:null},{regenReq:255},{regenReq:1},{regenReq:4},{active:true}]) {
        assert(blocked(Object.assign({},idle,change)));
        await make().send(Object.assign({},idle,change),ok);
    }
    await make().send(Object.assign({},idle,{demo:true}),ok);
    await make({}, {}, {app:{},dpfPreview:true}).send(idle,ok);
    assert.equal(opened,0);
    for(const change of [{F150:0},{'44BB':6},{'44BB':null},{'44C2':1},{'44C2':null},{'467E':2},{'5372':1}])
        await make(change).send(idle,ok);
    let count=0;
    await make().send(idle,()=>++count<4);
    await make({'467E':null}).send({...idle,opMode:0},ok);
    await make({'5372':255}).send(idle,ok);
    assert.equal(writes.length,0);
    for(const [r,msg] of [[[110,95,180],'DDE accepted the request'],[[127,46,34],'DDE refused the request'],[null,'No confirmation from DDE'],[[110,95,181],'No confirmation from DDE']]) {
        response = r;
        const store = {}, request = make({},store);
        const first = request.send(idle,ok);
        assert.equal(await request.send(idle,ok),'Checking DDE...');
        assert.equal(await first,msg);
        assert.equal(await make({},store).send(idle,ok),'Request cooldown');
        assert.equal(writes.length,1);
        const w = writes.pop();
        assert.equal(w.target,18); assert.equal(w.sid,46); assert.equal(w.opts.maxRetries,0);
        const expected = Buffer.alloc(97);
        expected.writeUInt16BE(0x5fb4,0); expected.writeUInt16BE(20000,45);
        assert.deepEqual(Buffer.from(w.data),expected);
    }
    for (const id of [0x0F1F80,0x0F2C80]) {
        const expected = Buffer.alloc(99);
        expected.set([95,180,4,6,5]); expected.writeUInt16BE(20000,47);
        assert.deepEqual(Buffer.from(serviceRecord(id)),expected);
    }
    console.log('Offline DDE, status flags, rechecks, lifecycle, replies and cooldown: OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
