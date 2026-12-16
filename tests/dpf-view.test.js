'use strict';
const assert = require('assert');
const path = require('path');
const app = path.resolve(process.argv[2] || 'dist/idrive7_dpf_app/source/javascript');
const { DemoDpf } = require(path.join(app,'demo'));
const { drawDpf } = require(path.join(app,'illustration'));
const { Recorder, layerById } = require(path.join(app,'kit/record'));
const palette = require(path.join(app,'id7')).palette('red');

function layers(temp, soot, large = false) {
    const cv = new Recorder(1600,520,{textScale:1});
    drawDpf(cv,palette,0,0,{soot,sootMax:24,tDpf:temp,ash:41.7,dp:18,T:t=>t,tUnit:'°C'},large);
    const ids = [...cv.layersUsed];
    assert.strictEqual(ids.length,2);
    assert(ids.every(id => layerById.has(id)));
    return ids;
}
const cold = layers(300,0);
assert.deepStrictEqual(layers(200,0),cold);
assert.notStrictEqual(layers(300,22)[1],cold[1]);
const hot = layers(600,22);
assert.strictEqual(hot[0],cold[0]);
assert.deepStrictEqual(layers(650,23),hot);
assert.notStrictEqual(layers(600,0)[1],hot[1]);
for (let i=0;i<15;i++) layers(305+i*20,i,i%2===0);
assert(layerById.size<=5);
layers(null,null);
// Dynamic layer must be transparent on the upper bridge but cover the mesh below it.
const { softLayer } = require(path.join(app,'kit/record'));
for (const large of [false,true]) {
    const housing = softLayer(layerById.get(layers(300,0,large)[0]));
    const original = require('zlib').inflateSync(Buffer.from(require(path.join(app,'dpf-art'))[housing.w], 'base64'));
    let blue = 0;
    for (let i=0; i<original.length; i+=4) {
        // The base ceramic is intentionally neutralised before drawing.
        const x = (i/4 % housing.w)/housing.w, y = Math.floor(i/4/housing.w)/housing.h;
        if (x>.37 && x<.76 && y>.24 && y<.79) continue;
        if (original[i+3]) {
            assert.strictEqual(housing.d[i+2],original[i+2]);
        } else if (housing.d[i+3]) {
            assert(housing.d[i+2] > housing.d[i]);
            assert(i >= housing.w*4 && i < original.length-housing.w*4);
            blue++;
        }
    }
    assert(blue > housing.w*10);
}
const core = softLayer(layerById.get(layers(600,12,true)[1]));
const alpha = (x,y) => core.d[((Math.floor((y-150)*1160/1774)-Math.floor(145*1160/1774))*core.w+
    Math.floor(x*1160/1774)-Math.floor(669*1160/1774))*4+3];
assert.strictEqual(alpha(900,305),0);
assert.strictEqual(alpha(900,400),255);
const clock = Date.now;
let now = 0;
try {
    Date.now = () => now;
    for (const speed of [1,2,4,8,16]) {
        const d = new DemoDpf(24);
        d.speed = speed;
        d.restartCycle();
        assert.strictEqual(d.sample().regenReq,6);
        let sample, peak=0, running=false;
        for (let n=0;n<800/speed;n++) {
            now+=100;
            sample=d.sample();
            peak=Math.max(peak,sample.tDpf);
            if(sample.regenReq===4) running=true;
            if(running && !sample.regenReq) break;
        }
        assert(running && peak>600 && sample.regenReq===0 && sample.soot<1 && sample.distSince===0);
        d.restartCycle();
        assert.strictEqual(d.sample().regenReq,6);
    }
} finally { Date.now=clock; }
console.log('DPF model, cache, thermal limits and demo cycles OK');
