'use strict';
// HMI7 Notification Center. Response IDs are scoped to this app's use case.
const USE_CASE='11e59dfa-56ac-4d45-8036-886a4a5213c2';
const ignore=()=>{};
function create(app){
    let current;
    function dispose(s){
        if(!s)return;
        if(current===s)current=null;
        if(s.wait)s.wait(new Error('Notification session closed'));
        if(!s.proxy)return;
        for(const [field,id] of s.listeners.splice(0)){
            Promise.resolve().then(()=>field.unsubscribe(id)).catch(ignore);
        }
        if(s.started){
            s.started=false;
            Promise.resolve().then(()=>s.proxy.abort({token:s.token,abortParameters:new Map()})).catch(ignore);
        }
    }
    function check(s){
        if(s!==current){dispose(s);throw new Error('Notification session expired');}
    }
    async function init(s){
        const factory=await app.getUseCaseFactory();
        check(s);
        const instance=await factory.create(USE_CASE);
        const p=s.proxy=instance.proxy;
        s.token=instance.token;
        check(s);
        await p.init();
        check(s);
        await p.waitUntilAvailable();
        check(s);
        const listen=async(field,fn)=>{
            const id=await field.subscribe(fn);
            s.listeners.push([field,id]);check(s);
        };
        await listen(p.heartBeat,()=>{
            if(s===current)Promise.resolve().then(()=>p.keepAlive({token:s.token})).catch(()=>dispose(s));
        });
        await listen(p.notify,msg=>{
            if(s!==current||!msg)return;
            const data=msg.interactionParameters;
            if(data&&typeof data.get==='function'&&s.wait){
                const id=data.get(s.expected);
                if(id!=null&&id!=='')s.wait(null,String(id));
            }
            if(['ABORTED','FINISHED','FAILED'].includes(msg.interactionState))dispose(s);
        });
        const state=await p.interactionState.getValue();
        check(s);
        if(state!=='READY')throw new Error('Notification Center: '+state);
        s.started=true;
        await p.start({token:s.token,startParameters:new Map()});
    }
    function command(s,name,fields){
        check(s);
        return s.proxy.proceed({token:s.token,responseParameters:new Map([[100,name]].concat(fields))});
    }
    function request(s,name,fields,expected){
        return new Promise((resolve,reject)=>{
            s.expected=expected;
            s.wait=(err,id)=>{s.wait=null;if(err)reject(err);else resolve(id);};
            Promise.resolve(command(s,name,fields)).catch(reject);
        });
    }
    async function deliver(s,item,valid){
        if(!s.started)await init(s);
        let icon='';
        try{icon=String(app.rhmiApplication.getResourceBundle().getResourceHandle('idrive7_dpf_app_icon.png')||'');}catch(e){}
        if(!valid())return;
        const resource=await request(s,'createResource',[[18,'true'],[24,icon],[32,'false'],[34,'true']],150);
        if(!valid())return;
        const banner=await request(s,'createBanner',[[40,icon],[41,item.title],[42,item.text]],152);
        if(!valid())return;
        const id=await request(s,'createNotification',[[1,item.title],[2,item.text],[4,resource],[5,banner],[18,'true'],[60,'1']],151);
        // Keep only real notifications in history. Delete only our own confirmed test IDs.
        if(item.test)setTimeout(()=>{
            if(current===s)Promise.resolve().then(()=>command(s,'destroyNotification',[[3,id]])).catch(ignore);
        },6000);
        return id;
    }
    async function show(item,valid){
        if(!current)current={listeners:[]};
        const s=current;
        if(s.busy)throw new Error('Notification Center busy');
        s.busy=true;
        let timer;
        try{
            const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Notification Center timeout')),4500);});
            return await Promise.race([deliver(s,item,valid),timeout]);
        }catch(e){dispose(s);throw e;}
        finally{clearTimeout(timer);s.busy=false;}
    }
    return {show,close:()=>dispose(current)};
}
module.exports={create};
