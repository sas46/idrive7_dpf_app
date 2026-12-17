'use strict';
const assert=require('assert');
const {calibration,cycle,presets}=require('../apps/idrive7_dpf_app/vanos-kinematics');
const sim=require('../apps/idrive7_dpf_app/opf-flow').simulation();
for(const name of Object.keys(presets)){
    const c=calibration(name);
    let inlet=0,outlet=0;
    for(let i=0;i<720;i++){
        const m=cycle(i,c);
        assert.deepStrictEqual(m,cycle(i+720,c));
        assert.strictEqual(m.cam,i/2);
        if(m.intake)inlet++;
        if(m.exhaust)outlet++;
        assert(258+2.25*Math.max(m.intake,m.exhaust)+9<300+m.drop);
        if(m.back||m.out)assert(m.exhaust>0);
        if(m.fresh)assert(m.intake>0);
        if(m.back)assert(c.pe>c.pc&&i<180);
        if(m.purge)assert(m.fresh&&m.out&&!m.back);
        const off=cycle(i,c,false);
        assert(!off.inject&&!off.spark&&!off.burn&&!off.out&&!off.back&&!off.fresh);
    }
    assert.equal(inlet,199);assert.equal(outlet,199);
    for(let i=0;i<=720;i+=180)assert(Math.abs(cycle(i,c).drop-(i%360?90:0))<1e-6);
}
const at=name=>cycle(15,calibration(name));
assert(at('return').back&&at('return').overlap===40);
assert(at('purge').purge&&!at('balanced').back&&!at('balanced').purge);
assert(at('retain').residual&&!at('retain').back);
assert.equal(at('minimum').overlap,0);
const first=sim({temp:900},0),second=sim({temp:900,mode:'ACTIVE_RUNNING'},1000);
assert(second.substrate>first.substrate&&second.substrate<878&&second.remaining<1);
assert.equal(sim({mode:'ENGINE_OFF'},2000).remaining,second.remaining);
console.log('720 deg / cam phase / seat clearance / pressure gates / thermal lag OK');
