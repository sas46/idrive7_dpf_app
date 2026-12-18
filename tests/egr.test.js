'use strict';
const assert = require('assert');
const path = require('path');
const app = path.resolve(process.argv[2] || 'dist/idrive7_dpf_app/source/javascript');
const {monitor, simulate} = require(path.join(app,'egr'));
const {DidReader} = require(path.join(app,'kit/dids'));

const config = {valve:70,inlet:null,bypass:false};
const demo = opts => simulate({tDpf:430,coolant:88},{...config,...opts});
assert.strictEqual(demo({}).outlet,330);
assert.strictEqual(demo({bypass:true}).outlet,430);
assert.strictEqual(demo({inlet:350}).outlet,250);
assert.strictEqual(demo({inlet:110}).outlet,88);
assert.strictEqual(demo({valve:0}).outlet,null);
for (const bypass of [0,25,50,100]) {
    assert.strictEqual(demo({bypass}).outlet,330+bypass);
    assert.strictEqual(demo({bypass}).bypass,bypass);
}

async function check() {
    const calls = [];
    const replies = {F150:[15,38,124], '4D8C':[143,255], '5042':[159,255],
        '484D':[73,36], '49A3':[131,111]};
    let now = 0;
    const reader = new DidReader({async physical(ecu,service,bytes) {
        assert.strictEqual(ecu,18);
        assert.strictEqual(service,34);
        const did = Buffer.from(bytes).toString('hex').toUpperCase();
        calls.push(did);
        return replies[did] ? [98,...bytes,...replies[did]] : [127,34,49];
    }},{ecu:18});
    const make = () => monitor(reader,()=>now);
    const get = make();
    await get(()=>false);
    assert.strictEqual(calls.length,0);
    const data = await get(()=>true,true);
    assert.strictEqual(data.valve,50);
    assert.strictEqual(data.bypass,100);
    assert.strictEqual(Math.round(data.coolant),88);
    assert.strictEqual(Math.round(data.outlet),250);
    replies['484D'] = [0x2F,0x8B];
    const warm = await get(()=>true,true);
    assert.equal(reader.raws[reader.key({did:'484D'})].bytes,'62 48 4D 2F 8B');
    assert.equal(Math.round(warm.outlet),145);
    assert.equal(Math.round(warm.coolant),88);
    replies['49A3']=[0x85,0xA8];
    replies['484D']=[0x28,0x89];
    const observed=await get(()=>true,true);
    assert.equal(observed.coolant.toFixed(1),'144.9');
    assert.equal(observed.outlet.toFixed(1),'116.3');
    calls.length=0;
    const standard=await get(()=>true);
    assert(!calls.includes('49A3') && standard.coolant===undefined);
    delete replies['484D'];
    replies['5042']=[255,255];
    const missing = await get(()=>true,true);
    assert.strictEqual(missing.outlet,null);
    assert.strictEqual(missing.bypass,null);
    calls.length=0;
    await get(()=>true,true);
    assert.deepStrictEqual(calls,['4D8C','49A3']);
    now=61000;
    replies.F150=[15,31,112];
    calls.length=0;
    await make()(()=>true);
    assert.deepStrictEqual(calls,['F150','484D']);
    replies.F150=[0,0,1];
    calls.length=0;
    assert.deepStrictEqual(await make()(()=>true),{});
    assert.deepStrictEqual(calls,['F150']);
    console.log('EGR demo, read-only decoding, variants, missing data and backoff OK');
}
check().catch(e=>{console.error(e);process.exitCode=1;});
