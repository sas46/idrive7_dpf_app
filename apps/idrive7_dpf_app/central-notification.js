'use strict';
const {pill}=require('./kit/sheet');
const {t}=require('./kit/i18n');
const {stages,duration}=require('./notification-test');
const title='Central Display Notification Settings';
const labels=['Regeneration requested','Regeneration in progress','Regeneration completed'];
const names={popup:'Native Popup',center:'Notification Center'};
function create(ctx){
    const {app,log,settings}=ctx;
    const center=require('./notification-center').create(app);
    const enabled=()=>settings.get('centralEnabled')===true;
    const mode=()=>settings.get('centralMode')==='center'?'center':'popup';
    const seconds=()=>[3,5,10].includes(settings.get('centralDuration'))?settings.get('centralDuration'):5;
    const key=s=>'central_'+s;
    let ui,reverse=false,open=false,wantPopup=false,opening,timer,serial=0,testing='',result='',failure='',pending=[],stage='';
    if(ctx.signals&&ctx.signals.watch&&!ctx.previewCentral){
        ctx.signals.watch('de.bmw.infrastructure.VehicleInformation','1',{statusGearboxDrive:v=>{
            const selector=v.statusActualStageDrive;
            reverse=selector==='R'||selector===2||v.statusActualGearDrive==='R'||v.statusActualGearDrive===1;
            if(reverse){stop();serial++;hide();}
        }},log).catch(e=>log.warn('Gear status: '+e));
    }
    if(app&&app.on)app.on('shutdown',disable);
    function hide(){
        wantPopup=false;
        clearTimeout(timer);
        if(!open)return;
        open=false;
        if(ctx.previewCentral)ctx.previewCentral(null);
        else Promise.resolve().then(()=>app.rhmiApplication.closeState('REGEN_POP')).catch(e=>log.warn('Popup close: '+e));
    }
    function stop(){
        if(!testing)return;
        pending.forEach(clearTimeout);pending=[];
        testing=stage='';serial++;hide();
    }
    function attach(view){
        ui=view;
        if(ui&&!ui.id8&&app&&app.rhmiApplication&&app.rhmiApplication.getByName&&app.rhmiApplication.getByName('REGEN_OK'))
            ui.onClick('REGEN_OK',()=>{if(testing)stop();else hide();});
    }
    async function openPopup(rhmi){
        if(!opening){
            opening=Promise.resolve().then(()=>rhmi.openState('REGEN_POP')).then(()=>{
                opening=null;open=true;
                if(!wantPopup)hide();
            },e=>{opening=null;throw e;});
        }
        let deadline;
        try{
            await Promise.race([opening,new Promise((_,reject)=>{
                deadline=setTimeout(()=>reject(new Error('Popup timeout')),3500);
            })]);
        }finally{clearTimeout(deadline);}
    }
    async function show(kind,s,test){
        const id=++serial,valid=()=>id===serial;
        const item={kind,stage:s,test,title:'DPF/OPF Monitor',text:(test?'TEST - ':'')+t(labels[stages.indexOf(s)]),
            ms:test?duration/stages.length:seconds()*1000};
        stage=s;result='...';
        try{
            if(ctx.previewCentral){
                ctx.previewCentral(item);
                open=true;result='Simulation';
            }else if(kind==='popup'){
                const rhmi=app&&app.rhmiApplication;
                if(!rhmi||!ui||ui.id8||!rhmi.getByName('REGEN_POP'))throw new Error('ID7 popup unavailable');
                wantPopup=true;
                if(!open)await openPopup(rhmi);
                if(!valid()||!wantPopup)return;
                // Arm dismissal before awaiting the HMI text write.
                clearTimeout(timer);
                timer=setTimeout(hide,item.ms);
                await ui.text('REGEN_TEXT',item.text);
                if(!valid())return;
                result='Popup requested';
            }else{
                if(open||opening)hide();
                if((ui&&ui.id8)||!app||!app.getUseCaseFactory)throw new Error('ID7 Notification Center unavailable');
                const created=await center.show(item,valid);
                if(!valid()||!created)return;
                result='Notification created';
            }
            failure='';
            if(ctx.previewCentral)clearTimeout(timer);
            if(ctx.previewCentral&&open)timer=setTimeout(hide,item.ms);
        }catch(e){
            if(!valid())return;
            failure=String(e.message||e).slice(0,100);
            result='Service unavailable';log.warn('Central display: '+failure);
            if(test)stop();else hide();
        }
    }
    function event(s){
        if(reverse||!enabled()||settings.get(key(s))===false)return;
        stop();show(mode(),s,false);
    }
    function test(kind){
        if(kind==='stop'){stop();hide();return;}
        if(reverse||!names[kind])return;
        const same=testing===kind;
        stop();if(same)return;
        hide();testing=kind;
        pending=stages.map((s,i)=>setTimeout(()=>show(kind,s,true),i*duration/stages.length));
        pending.push(setTimeout(stop,duration));
    }
    function disable(){
        serial++;stop();hide();center.close();
    }
    const row={label:title,value:()=>enabled()?t(names[mode()]):'OFF',open(){
        let focus=0;
        const back=()=>{stop();return 'close';};
        const actions=[()=>{settings.set('centralEnabled',!enabled());if(!enabled())disable();},
            ()=>{settings.set('centralMode',mode()==='center'?'popup':'center');},
            ...stages.map(s=>()=>settings.set(key(s),settings.get(key(s))===false)),
            ()=>settings.set('centralDuration',({3:5,5:10,10:3})[seconds()]),
            ()=>test('popup'),()=>test('center'),back];
        return {back,onClose:stop,top:()=>false,move(d){focus=Math.max(0,Math.min(8,focus+d));},
            press(){return actions[focus]();},
            draw(r,p){
                const hits=[],x=Math.round(r.w*.38),right=Math.round(r.w*.69);
                r.clear(p.bg);
                r.text(title,48,55,30,p.text,{font:'bold'});
                function button(i,left,y,w,label){
                    pill(r,p,left,y,w,50,label,focus===i);
                    hits.push({x:left,y,w,h:50,act:actions[i]});
                }
                const values=[enabled()?'ON':'OFF',names[mode()],...stages.map(s=>settings.get(key(s))===false?'OFF':'ON'),seconds()+' s'];
                ['Central display alerts','Notification display mode',...labels,'Popup duration'].forEach((label,i)=>{
                    const y=85+65*i;
                    r.text(label,50,y+34,24,testing&&stage===stages[i-2]?p.warn:p.text);
                    button(i,x,y,Math.round(r.w*.26),values[i]);
                });
                r.text('TEST',right,121,22,p.dim);
                button(6,right,143,Math.round(r.w*.28),testing==='popup'?'Test ON':names.popup);
                button(7,right,213,Math.round(r.w*.28),testing==='center'?'Test ON':names.center);
                r.text(reverse?'Service unavailable':result,right,310,21,p.text);
                if(failure)r.text(failure.slice(0,38),right,348,17,p.warn,{literal:true});
                r.text('Adjust only when parked.',right,439,20,p.warn);
                button(8,r.w-216,16,166,'Back');
                return hits;
            }};
    }};
    return {attach,row,event,test,error:()=>failure,close:disable};
}
module.exports={create};
