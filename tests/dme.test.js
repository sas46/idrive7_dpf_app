'use strict';
const assert=require('assert');
const {create,maps,decode,families}=require('../apps/idrive7_dpf_app/petrol-dids');
const a=maps.DME8FF_R,b=maps.DME98_R;
const {second}=require('../apps/idrive7_dpf_app/petrol-dids');
assert.equal(decode(a.total,[98,84,72,1,0]),2);
assert.equal(decode(second.total,[98,84,73,0,128]),1);
assert.equal(decode(a.lambda,[98,88,137,16,0]),1);
assert(Math.abs(decode(a.filterTemp,[98,87,155,0x1e,0x34])-500.06)<.001);
for(const map of [...Object.values(maps),second]){
 for(const spec of Object.values(map)){
    const bytes=[98,spec.id>>8,spec.id&255,...Array(spec.size).fill(0)];
    assert.equal(decode(spec,bytes.slice(0,-1)),null);
    assert.equal(decode(spec,bytes.concat(0)),null);
    assert.equal(decode(spec,bytes),spec.id===0xe854?null:spec.offset);
 }
}
assert.equal(families.size,26);
assert.equal(decode(b.lambda,[98,88,137,16,0]),1);
assert.equal(decode(maps.DME9FF_R.lambda,[98,239,112,16,0]),1);
assert.equal(decode(maps.DME9X2.lambda,[98,239,112,16,0]),1);
assert.equal(decode(a.injection,[98,80,207,0,0,0,3]),3);
assert.equal(decode(b.injection,[98,80,169,0,0,0,4]),4);
assert.equal(decode(b.distance,[98,238,44,0,0,9,196]),2.5);
assert.equal(decode(b.distance,[98,238,44,255,255,255,255]),null);
assert.equal(decode(b.total,[98,239,63,0,192]),1.5);
assert.equal(decode(maps.DME9X2.inTarget,[98,237,195,3,232]),100);
assert.equal(decode(a.soot,[98,84,68,1,44]),3);
assert.equal(decode(a.dp,[98,87,204,255,254]),-2);
assert.equal(decode(a.inActual,[98,69,46,255,156]),-10);
assert.equal(decode(a.lift,[98,70,2,31,64]),8);
assert.equal(decode(b.soot,[98,239,65,0,1,244,0]),1);
assert.equal(decode(a.soot,[98,84,68,1]),null);
assert.equal(decode(a.soot,[98,84,69,1,2]),null);
assert.equal(decode(a.soot,[127,34,49]),null);
for(const [mask,flags,value] of [[0,3,null],[1,1,null],[3,3,'ACTIVE_RUNNING'],[3,1,'PASSIVE_REGEN_CONFIRMED'],[3,0,'NORMAL']])
 assert.equal(decode(b.regen,[98,232,84,mask,flags,0,0,0,0,0]),value);
async function run(){
 let now=0,id=0x0f26b4,dual=false,seen=[];
 const r=create({diag:{physical:async(addr,sid,q)=>{
    const did=q[0]*256+q[1];seen.push([addr,sid,did]);
    if(did===0xf150)return [98,...q,id>>16,id>>8&255,id&255];
    if(did===0xe854)return [98,...q,65,0,0,0,0,1,44];
    if(did===0x5446)return [127,34,49];
    return [98,...q,0,did===0x5445?200:100];
 }}},()=>now,()=>dual);
 await r.poll(()=>true,['soot','ash','dp','inlet']);
 assert.equal(r.snapshot().soot,1);assert.equal(r.snapshot().ash,null);
 assert(!seen.some(q=>q[2]===0x5445));
 dual=true;now+=2000;await r.poll(()=>true,['soot','ash']);
 assert.deepEqual(r.snapshot().banks.map(d=>d.soot),[1,2]);
 assert.equal(seen.filter(q=>q[2]===0x5446).length,1);
 assert(seen.every(q=>q[0]===18&&q[1]===34));
 now+=16000;assert(!r.snapshot().banks[0].soot);
 now+=60000;seen=[];id=0x0f267c;await r.poll(()=>true,['soot','inTarget']);
 assert.deepEqual(seen,[[18,34,0xf150]]);
 now+=61000;seen=[];id=0x0f26b4;
 await r.poll(()=>true,['regen']);assert.deepEqual(seen.map(q=>q[2]),[0xf150]);
 const home=['regen','soot','dp','filterTemp','substrate','before','inlet'];
 seen=[];await r.poll(()=>true,home,1);
 assert.deepEqual(seen.map(q=>q[2]).sort(),[0x5445,0x5586,0x579e].sort());
 seen=[];await r.poll(()=>true,home,0);
 assert.deepEqual(seen.map(q=>q[2]).sort(),[0x5444,0x579b,0x57cc].sort());
 now+=61000;seen=[];id=0x0f28e0;
 await r.poll(()=>true,['regen']);
 assert.deepEqual(seen.map(q=>q[2]),[0xf150,0xe854]);
 assert.equal(r.snapshot().avgInterval,300);
 console.log('DME profiles, signed scaling, bank isolation, stale/NRC, E854 support bits OK');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
