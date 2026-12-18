'use strict';

const assert = require('assert');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const { DidReader } = require(path.join(dir, 'kit/dids'));
const { monitor, demoSample } = require(path.join(dir, 'glow-data'));

for (const layout of ['3','4','6']) {
    const off = demoSample(layout,9,0), full = demoSample(layout,0,100);
    assert.strictEqual(off.power,0);
    assert.strictEqual(full.power,95*full.count);
    assert.strictEqual(demoSample(layout,5,50).power,full.power/2);
    assert(full.temperatures.every(t=>t>1000));
    assert.deepStrictEqual(demoSample(layout,9,null),demoSample(layout,9));
}

// Check the actual tip and halo paints independently of display units.
const { drawGlowPlugs } = require(path.join(dir, 'glow-plugs'));
function paints(temp, shared) {
    const result = [];
    const cv = { blit(){}, text(){}, roundRect(x,y,w,h,r,c){ result.push(c); } };
    drawGlowPlugs(cv, {}, {count:3,temperatures:Array(3).fill(shared ? null : temp),
        shared:shared ? temp : null}, v => v*1.8+32, 'F');
    return result;
}
assert.strictEqual(paints(60).length,0);
const hot = paints(1030);
assert(hot.length && hot.every(([r,g,b])=>r>=4*g && r>=4*b));
assert.deepStrictEqual(paints(1350,true),hot);
assert(paints(600)[0][3]<hot[0][3]);

async function check(count) {
    const calls = [];
    const raw = { 0x5956: count, 0x56D2: 2, 0x56E2: 44490, 0x56E3: 38767 };
    for (let i = 0; i < count; i++) raw[0x56E4 + i] = 33940 + i;
    const reader = new DidReader({
        async physical(ecu, service, bytes) {
            assert.strictEqual(ecu, 18);
            assert.strictEqual(service, 0x22);
            const did = bytes[0] * 256 + bytes[1];
            calls.push(did);
            const v = raw[did];
            if (v == null) return [0x7f, 0x22, 0x31];
            return [0x62, ...bytes, ...(did === 0x5956 ? [v] : [v >> 8, v & 255])];
        }
    }, { ecu: 18 });
    const sample = monitor(reader, Date.now, { info() {} });
    const result = await sample('auto', () => true);
    assert.strictEqual(result.count, count);
    assert.strictEqual(result.target, 900);
    assert.strictEqual(Math.round(result.power), 300);
    assert.deepStrictEqual(result.temperatures.map(Math.round), Array.from({ length: count }, (_, i) => 900 + i));
    assert.strictEqual(calls[calls.length - 1], 0x56E3 + count);
    raw[0x56E4] = 65535;
    assert.strictEqual((await sample('auto', () => true)).temperatures[0], null);
    assert.strictEqual(sample.layout('auto'),count);
    assert.strictEqual(sample.layout('6'),6);
    const before = calls.length;
    await sample('auto', () => false);
    assert.strictEqual(calls.length, before);
    assert.strictEqual(demoSample(String(count), 9).temperatures.length, count);
    for (let did = 0x56E2; did <= 0x56E9; did++) delete raw[did];
    raw[0x56DD] = 1850;
    raw[0x56DF] = 9751;
    const common = await sample('auto', () => true);
    assert.strictEqual(common.draw, 185);
    assert.strictEqual(Math.round(common.shared), 702);
    assert(common.temperatures.every(value => value === null));
}

Promise.all([3, 4, 6].map(check)).then(() => console.log('Glow plug readings OK')).catch(err => {
    console.error(err);
    process.exitCode = 1;
});
