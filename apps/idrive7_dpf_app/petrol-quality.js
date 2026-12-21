'use strict';
// Separate the last attempt from the last successful observation. No active retries.
function attempt(prev,sample,time,ttl){
 const r=Object.assign({},sample);
 const ok=r.value!=null,refused=/^7F (22|01) 31$/i.test(r.bytes);
 const missing=!ok&&r.bytes==='--';
 const old=prev||{};
 r.ok=(old.ok||0)+Number(ok);
 r.missed=(old.missed||0)+Number(missing);
 r.refused=(old.refused||0)+Number(refused);
 r.other=(old.other||0)+Number(!ok&&!missing&&!refused);
 r.streak=refused?(old.streak||0)+1:0;
 r.loss=missing?(old.loss||0)+1:0;
 r.retry=ok?0:r.streak>=3?Infinity:time+(missing?[2000,5000,10000,30000][Math.min(3,r.loss-1)]:30000);
 r.last=ok?{value:r.value,bytes:r.bytes,time,ttl}:old.last;
 // A refusal, invalid reply or obsolete sample must never be revived by a later timeout.
 r.held=missing&&old.last&&(old.value!=null||old.held)&&time-old.last.time<old.last.ttl&&
        !['regen','rpm','variant','support'].includes(r.key);
 return r;
}
function observeInlet(r,prev,reference){
 // A repeated exact 0A AB while another temperature changes is evidence for review only.
 if(r.bytes!=='62 55 C8 0A AB'&&!r.held)return;
 if(r.held||!Number.isFinite(reference)){
    if(prev)for(const k of ['suspect','repeat','initial','changed'])r[k]=prev[k];
    return;
 }
 r.repeat=((prev&&prev.repeat)||0)+1;
 r.initial=r.repeat===1?reference:prev.initial;
 r.changed=reference!==r.initial||!!(prev&&prev.changed);
 r.suspect=r.repeat>=3&&r.changed;
}
function age(r,time){
 const seconds=r.last?Math.floor(Math.max(0,time-r.last.time)/1000):null;
 return Object.assign({},r,{seconds,held:!!(r.held&&time-r.last.time<r.last.ttl)});
}
module.exports={attempt,observeInlet,age};
