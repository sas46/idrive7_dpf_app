'use strict';
const {pill}=require('./kit/sheet');
const title='Audio Notification Settings';
const {stages,cycle}=require('./notification-test');
const labels=['Regeneration requested','Regeneration in progress','Regeneration completed'];
const key=stage=>'audioNotification_'+stage;
const iface='de.bmw.infotainment.gp.gongplayer.IGPCommand';

function create(settings,signals,log,now,onStage){
    const enabled=()=>settings.get('audioNotification')!==false;
    let proxy, handle=80, last, pending, failure='';
    function gongParams(){
        // Native SOME/IP encodes enum members by name. Retain numeric fields only
        // when this head unit explicitly describes them as integers.
        const params={handle,location:0,identifier:208,duration:'SINGLE',type:'SAMPLE_GONG',distance:0,angle:0};
        if(!signals.loadConfig)return params;
        const cfg=signals.loadConfig(iface);
        const method=cfg.methods&&cfg.methods.requestGong;
        function visit(node){
            if(!node||typeof node!=='object')return;
            if(Array.isArray(node))return node.forEach(visit);
            if(node.n==='duration'||node.n==='type'){
                if(/^U?Int/.test(node.t))params[node.n]=node.n==='type'?16:0;
                if(node.t==='Enum'&&node.e&&!Object.prototype.hasOwnProperty.call(node.e,params[node.n]))
                    throw new Error('Unsupported enum '+node.n);
            }
            if(node.e)visit(node.e);
        }
        if(method)visit(method.request||method.in||method.input||method.schema||method.args||method.params||method);
        return params;
    }
    async function play(valid=enabled){
        if(!enabled())return false;
        try{
            const start=now();
            if(!proxy)proxy=signals.proxy(iface,'1');
            const player=await proxy;
            if(!enabled()||!valid()||now()-start>3000)return false;
            handle=(handle+1)&255;
            await signals.call(player,'requestGong',gongParams(),2500);
            failure='';
            return true;
        }catch(e){
            proxy=null;
            failure=String(e.message||e).slice(0,100);
            log.warn('BMW gong unavailable: '+e);
            return false;
        }
    }
    function update(stage){
        if(!stage||stage===last)return;
        last=stage;
        if(onStage&&stages.includes(stage))onStage(stage);
        const allowed=()=>settings.get(key(stage))!==false;
        if(stages.includes(stage)&&allowed())return play(allowed);
    }
    function petrol(status,stamp){
        if(!Number.isFinite(stamp)||status==='UNKNOWN'||status==='ENGINE_OFF'){
            pending=null;
            return;
        }
        if(!pending||pending.status!==status){
            pending={status,stamp,time:now()};
            return;
        }
        if(stamp<=pending.stamp||now()-pending.time<800)return;
        return update(({ACTIVE_REQUESTED:'requested',ACTIVE_RUNNING:'running',
            ACTIVE_COMPLETED:'completed',NORMAL:'idle',ACTIVE_INTERRUPTED:'idle'})[status]);
    }
    const value=()=>enabled()?'ON':'OFF';
    function row(group){
        return {group,last:true,label:title,value,open(){
            let focus=0,stopCycle,stage,result='',generation=0;
            function stop(){
                generation++;
                if(stopCycle)stopCycle();
                stopCycle=null;stage=null;result='';
            }
            function test(){
                if(stopCycle||!enabled())return stop();
                stopCycle=cycle(next=>{
                    const token=++generation;
                    stage=next;result='...';
                    const current=()=>token===generation;
                    play(current).then(ok=>{if(current())result=ok?'Gong requested':'Audio unavailable';});
                });
            }
            const back=()=>{stop();return 'close';};
            const actions=[()=>{stop();settings.set('audioNotification',!enabled());},
                ...stages.map(s=>()=>{settings.set(key(s),settings.get(key(s))===false);}),test,back];
            return {back,onClose:stop,top:()=>false,
                move(d){focus=Math.max(0,Math.min(actions.length-1,focus+d));},
                press(){return actions[focus]();},
                draw(r,p){
                    r.clear(p.bg);
                    r.text(title,50,73,32,p.text,{font:'bold'});
                    const hits=[],x=Math.round(r.w*.51);
                    function button(i,left,y,w,label){
                        pill(r,p,left,y,w,56,label,focus===i);
                        hits.push({x:left,y,w,h:56,act:actions[i]});
                    }
                    r.text('Audio Notification',65,164,29,p.text,{font:'bold'});
                    button(0,x,126,180,value());
                    stages.forEach((s,i)=>{
                        const y=220+i*78;
                        r.text(labels[i],65,y+37,27,stage===s?p.warn:enabled()?p.text:p.dim);
                        button(i+1,x,y,180,settings.get(key(s))===false?'OFF':'ON');
                    });
                    const right=Math.round(r.w*.74);
                    button(4,right,219,250,stopCycle?'Test ON':'TEST');
                    r.text(enabled()?result:'Test OFF',right,332,22,p.dim);
                    if(failure)r.text(failure.slice(0,68),65,483,19,p.warn,{literal:true});
                    button(5,r.w-226,30,176,'Back');
                    return hits;
                }};
        }};
    }
    return {row,update,petrol,error:()=>failure,reset(){last=pending=null;}};
}
module.exports={create};
