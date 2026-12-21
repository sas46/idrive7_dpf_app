'use strict';
// A snapshot of the last attempts. Opening Settings never starts a diagnostic round.
const {pill}=require('./kit/sheet');
const {t}=require('./kit/i18n');
const title='Diagnostic readings';

function dieselEcu(index){
    if([0x0F1F70,0x0F1F80].includes(index))return 'D75BX7A0';
    if([0x0F1F90,0x0F1FA0].includes(index))return 'D70BX7A0';
    const family=require('./regeneration-status').family(index);
    return {d83:'D83BX7C0',d94:'D94BX7A0'}[family];
}

function report(ctx,simulate){
    const {settings,petrol,demo,raw,rd,cfg,names,glow,egr}=ctx;
    const layout=petrol?settings.get('sparkLayout'):{3:'B37',4:'B47',6:'B57'}[settings.get('glowCylinders')];
    const engine=[t(petrol?'Petrol':'Diesel')];
    if(layout&&layout!=='Auto')engine.push(t('Layout')+' '+layout);
    const index=petrol?raw.F150&&raw.F150.index:ctx.variant;
    const ecu=petrol?raw.F150&&raw.F150.value:dieselEcu(index);
    const code=Number.isInteger(index)?'   /   F150 '+index.toString(16).padStart(6,'0').toUpperCase():'';
    const rows=[
        {label:'If you have troubles/errors scan the QR Code here'},
        {label:'Engine type',value:engine.join('   /   ')},
        {label:'Control unit',value:demo?t('DEMO'):(ecu||t('Unknown'))+code}
    ];
    let attempts=0;
    function check(label,id,ok,bytes){
        attempts++;
        if(ok)return;
        const nrc=/^7F [0-9A-F]{2} ([0-9A-F]{2})/i.exec(bytes||'');
        rows.push({label,value:(id.length===2?'OBD 01 ':'UDS 22 ')+id,
            reason:nrc?'NRC '+nrc[1]:
                bytes&&bytes!=='--'&&bytes!=='no reply'?'Invalid reply':'no reply'});
    }
    if(demo){
        if(simulate){
            if(petrol){
                const map=require('./petrol-dids').maps.DME8FF_R;
                const labels=require('./petrol').names;
                for(const k of Object.keys(map))check(labels[k],map[k].id.toString(16).toUpperCase(),false);
            }else{
                for(const k of Object.keys(names)){
                    const c=(cfg[k]||[])[0];
                    if(c&&c.did&&k!=='variant')check(names[k],c.did,false);
                }
            }
        }else attempts=1;
    }else if(petrol){
        const labels=require('./petrol').names;
        for(const id of Object.keys(raw)){
            const r=raw[id];
            if(r.bank&&!settings.get('dualOpf'))continue;
            const label=r.key==='support'?'OBD':r.key==='distance'?'Since regeneration':labels[r.key]||r.key;
            if(r.key==='variant'&&Number.isInteger(index)){attempts++;continue;}
            check(r.bank?t(label)+' B2':label,id,r.value!=null&&r.value!=='--',r.bytes);
        }
    }else{
        const aux={valve:'EGR valve',bypass:'EGR bypass',outlet:'EGR outlet temperature',
            coolant:'Engine coolant',count:'Cylinders',state:'DDE state',power:'Measured power',
            draw:'Power draw',target:'Target temperature',shared:'Shared temperature'};
        function inspect(key,candidates,labelOverride){
            const tried=candidates.filter(c=>{
                const r=rd.raws[rd.key(c)];
                // DidReader creates an empty record before awaiting the transport.
                return r&&(r.ok||r.bytes||r.why);
            });
            if(tried.some(c=>rd.raws[rd.key(c)].ok)){attempts++;return;}
            for(const c of tried){
                const label=labelOverride||names[key]||aux[key]||t('Cylinder')+' '+(Number(key.slice(4))+1);
                check(label,c.obd||c.did,false,rd.raws[rd.key(c)].bytes);
            }
        }
        for(const k of Object.keys(names))inspect(k,cfg[k]||[]);
        (cfg.history||[]).forEach((did,i)=>inspect('history',[{did}],t('History')+' '+(i+1)));
        for(const signals of [egr,glow])for(const k of Object.keys(signals))inspect(k,[signals[k]]);
    }
    if(rows.length===3)rows.push({label:attempts?'All attempted readings succeeded.':'No readings attempted yet.'});
    return rows;
}

function open(ctx){
    const normal=report(ctx,false);
    const failed=ctx.demo&&ctx.previewFailures?report(ctx,true):null;
    const rows=()=>failed&&ctx.previewFailures()?failed:normal;
    const qr=require('./reading-qr');
    let code=null;
    function openCode(){code=qr.encode(rows());}
    function back(){if(code){code=null;return null;}return 'close';}
    const top=151, height=31;
    let offset=0,limit=0,controller=false;
    const clamp=y=>Math.max(0,Math.min(limit,y));
    return {
        title,rows,
        move(d){if(!code){controller=true;offset=clamp(offset+d*height);}},
        scroll(dy){if(!code){controller=false;offset=clamp(offset+dy);}},
        top(){return offset===0;},
        back,
        press(){return code?back():openCode();},
        draw(r,p){
            if(code)return qr.draw(r,p,code,back);
            const data=rows(), count=data.length-3, right=r.w-50;
            const viewport=512+(r.extra||0)-top;
            limit=Math.max(0,count*height-viewport);
            offset=clamp(offset);
            r.clear(p.bg);
            r.text(data[0].label,48,74,26,p.text,{font:'bold'});
            const qrX=Math.round(r.w*.61)-58;
            qr.icon(r,p,qrX,46,controller);
            pill(r,p,right-150,46,150,46,'Back',false);
            for(let i=1;i<=2;i++){
                const y=77+i*29;
                r.text(data[i].label,48,y,21,p.dim);
                r.text(data[i].value,345,y,22,p.text);
            }
            if(data[3].value)r.text(t('Unavailable')+'   '+count,right,135,20,p.dim,{align:'right'});
            r.fillRect(44,top-5,right-44,2,p.sel||p.accent);
            r.clip(0,top,r.w,viewport);
            for(let i=Math.floor(offset/height);i<count&&i*height<offset+viewport;i++){
                const row=data[i+3],y=top+i*height-offset;
                r.text(row.label,48,y+22,21,p.text);
                if(row.value){
                    r.text(row.value,Math.round(r.w*.61),y+22,21,p.text,{font:'bold'});
                    r.text(row.reason,right,y+22,20,p.dim,{align:'right'});
                }
                r.fillRect(44,y+height-1,right-44,1,'#292d32');
            }
            r.noclip();
            if(limit){
                const h=Math.max(28,viewport*viewport/(count*height));
                r.roundRect(r.w-28,top+(viewport-h)*offset/limit,6,h,3,p.dim);
            }
            return [{x:right-165,y:40,w:180,h:58,act:back},
                {x:qrX,y:46,w:116,h:94,act:openCode}];
        }
    };
}
module.exports={open,report};
