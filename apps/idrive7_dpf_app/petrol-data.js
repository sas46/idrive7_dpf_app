'use strict';
// Standard OBD service 01. Require PID support before querying individual readings.
const quality=require('./petrol-quality');
const fields={
 rpm:['0C',2,.25,0,'rpm'], engineLoad:['04',1,100/255,0,'%'], coolant:['05',1,1,-40,'°C'],
 timing:['0E',1,.5,-64,'°BTDC'], pressure:['0B',1,1,0,'kPa'], intake:['0F',1,1,-40,'°C'],
 air:['10',2,.01,0,'g/s'], throttle:['11',1,100/255,0,'%'],ambient:['33',1,1,0,'kPa'],
 rail:['23',2,.1,0,'bar'],lambda:['24',2,1/32768,0,'λ'], target:['44',2,1/32768,0,'λ'],
 oil:['5C',1,1,-40,'°C'],cat:['3C',2,.1,-40,'°C']
};
function create(link,now,two=()=>false,rate=()=>2) {
 const {create,lifetime}=require('./petrol-dids');
 const dme=create(link,now,two,rate);
 const {DidReader}=require('./kit/dids');
 const allowed=new Set([0,32,64,0x34,...Object.keys(fields).map(k=>parseInt(fields[k][0],16))]);
 const reader=new DidReader({physical:(ecu,sid,data,ms,match)=>{
    if(ecu!==18||sid!==1||data.length!==1||!allowed.has(data[0])) throw Error('Unsupported request');
    return link.diag.physical(ecu,sid,data,ms,match,{maxRetries:0});
 }},{ecu:18});
 const values={},raw={},masks={},retry={};
 let cursor=0,rotation=0;
 const kTTL=key=>key==='rpm'?15000:lifetime(rate(),rotation);
 async function read(key,spec){
    const [obd,bytes,factor,offset,unit]=spec;
    const c={obd,bytes,factor,offset,timeoutMs:1000};
    let v=await reader.read(c);
    const r=reader.raws[reader.key(c)];
    if(!r.bytes||r.bytes.split(' ').length!==(obd==='24'||obd==='34'?6:bytes+2))v=null;
    raw[obd]=quality.attempt(raw[obd],{bytes:r.bytes||'--',value:v,unit,key},now(),kTTL(key));
    return v;
 }
 async function poll(active,keys,bank){
    if(!active()||!keys.length)return;
    await dme.poll(active,keys,bank);
    if(!active()||!keys.some(k=>fields[k]))return;
    // Avoid a redundant OBD sensor request while the BMW reading is fresh.
    const useDmeLambda=keys.includes('lambda')&&Number.isFinite(dme.snapshot(false).lambda);
    const wanted=['rpm',...keys.filter(k=>fields[k]&&k!=='rpm'&&!(k==='lambda'&&useDmeLambda))];
    rotation=wanted.length-1;
    for(const k of ['rpm',...wanted.slice(1).map((_,i)=>wanted[1+(i+cursor)%(wanted.length-1)]).slice(0,4)]){
        let spec=fields[k];
        let id=parseInt(spec[0],16);
        const base=Math.floor((id-1)/32)*32;
        for(let b=0;b<=base;b+=32){
            if(!active()||(b&&!(masks[b-32]&1)))break;
            if(masks[b]==null){
                if(now()<retry[b])break;
                masks[b]=await read('support',[b.toString(16).padStart(2,'0'),4,1,0,'']);
                if(masks[b]==null){retry[b]=raw[b.toString(16).padStart(2,'0')].retry;return;}
            }
        }
        if(!active())return;
        // Wideband sensor 1 may report current (34) instead of voltage (24).
        if(k==='lambda' && !(masks[32] & (1<<28)) && (masks[32] & (1<<12))){
            id=0x34;
            spec=['34',2,1/32768,0,'λ'];
        }
        if(!(masks[base] & (1<<(32-id+base)))||now()<retry[k])continue;
        const value=await read(k,spec);
        if(!active())return;
        const result=raw[spec[0]];
        if(!result.held)values[k]={value,time:now(),ttl:kTTL(k)};
        if(k==='rpm'&&value==null){for(const key of Object.keys(values))delete values[key];}
        if(value==null){retry[k]=result.retry;break;}
    }
    cursor+=4;
 }
 function snapshot(full=true){
    const d=dme.snapshot(full);
    if(!full)return d;
    for(const id of Object.keys(raw))d.raw[id]=quality.age(raw[id],now());
    for(const k of Object.keys(values))if(d[k]==null&&now()-values[k].time<values[k].ttl)d[k]=values[k].value;
    return d;
 }
 return {poll,snapshot};
}
module.exports={fields,create};
