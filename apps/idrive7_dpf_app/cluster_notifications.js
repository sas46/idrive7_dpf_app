'use strict';
const fs = require('fs');
const adv=require('./cluster-adv');
const sequence=require('./notification-test');
const { regenerationState } = require('./regeneration-status');
const { Canvas } = require('./kit/canvas');
const { ClusterRender, DEFAULT_PATH } = require('./cluster_render_client');
const colors = { requested:'#ffbc42', running:'#FC9D03', completed:'#57ce82' };
const labels = { requested:'Regeneration requested', running:'Regeneration running', completed:'Regeneration completed' };
const messages={
 ACTIVE_REQUESTED:['OPF regeneration requested','requested'],
 ACTIVE_RUNNING:['OPF active regeneration started','running'],
 ACTIVE_COMPLETED:['OPF active regeneration completed','completed'],
 ACTIVE_INTERRUPTED:['OPF regeneration interrupted','interrupted'],
 HIGH_LOAD:['OPF high particulate load','load'],
 FAULT:['OPF diagnostic fault','fault']
};
Object.assign(colors,{interrupted:'#ff9540',load:'#ffae31',fault:'#ff4242'});
const Z = 1000; // high requested priority, renderer/car arbitration still applies
const MAP_BOTTOM = 476; // 4 px above the bottom of the 1088x480 map target
function icon(canvas,state,c,x,y,scale){
    const cv={
        polyline:(points,width,color)=>canvas.polyline(points.map(([a,b])=>[x+(a-x)*scale,y+(b-y)*scale]),width*scale,color),
        circle:(a,b,r,color)=>canvas.circle(x+(a-x)*scale,y+(b-y)*scale,r*scale,color),
        arc:(a,b,r1,r2,start,end,color)=>canvas.arc(x+(a-x)*scale,y+(b-y)*scale,r1*scale,r2*scale,start,end,color)
    };
    const pts = [[0,8],[8,8],[8,0],[42,0],[42,8],[50,8],[50,25],[42,25],[42,33],[8,33],[8,25],[0,25],[0,8]];
    cv.polyline(pts.map(p=>[p[0]+x,p[1]+y]),2,c);
    if(state === 'completed') cv.polyline([[x+15,y+16],[x+23,y+24],[x+36,y+10]],3,c);
    else for(const a of [15,25,35]) for(const b of [8,16,24]) cv.circle(x+a,y+b,1.7,c);
    if(state === 'requested') {
        cv.circle(x+43,y+30,12,'#101010'); cv.arc(x+43,y+30,9,11,0,360,c);
        cv.polyline([[x+43,y+23],[x+43,y+30],[x+48,y+33]],2,c);
    } else if(state === 'running') for(const a of [15,25,35]) cv.polyline([[x+a,y-4],[x+a-3,y-8],[x+a,y-13]],2,c);
}
function frame(state, compact, test, title) {
    const label=title||labels[state];
    const w = compact ? 80 : 460, h = compact ? 80 : 104;
    const cv = new Canvas(w,h).clear();
    cv.roundRect(0,0,w,h,12,[0,0,0,220]);
    const c = colors[state], y = compact ? 25 : 21;
    const opts = {}; let size=26;
    const iconWidth = state === 'requested' ? 55 : 52, gap = 12;
    while(cv.textWidth(label,size,opts)>w-40-iconWidth-gap && size>12 && !compact) size--;
    const textWidth = cv.textWidth(label,size,opts);
    const x = compact ? 15 : Math.round((w-iconWidth-gap-textWidth)/2)+1;
    const textX = x+iconWidth+gap-1;
    icon(cv,state,c,x,y,1);
    if(!compact) {
        cv.text(label,textX,45,size,c,opts);
        if(test) cv.text('TEST',textX+textWidth/2,85,18,'#ffffff',{align:'center'});
    }
    return Buffer.from(cv.d);
}
class Notifications {
    constructor(settings,log,clock, factory) {
        this.s=settings; this.log=log; this.now=clock; this.factory=factory||(()=>new ClusterRender('sas46_dpf_monitor'));
        this.state=null; this.since=0; this.doneUntil=0; this.testActive=false; this.ref=0; this.key=''; this.cr=null; this.layerStatus='Idle'; this.desired=null; this.failedKey='';
    }
    status() { return this.cr ? this.layerStatus : fs.existsSync(DEFAULT_PATH) ? 'Idle (no active notification)' : 'Renderer socket unavailable'; }
    report(msg, error) { const fn=error?this.log.warn:this.log.info; if(fn) fn.call(this.log,'cluster: '+msg); }
    testing(){return this.previewUntil>this.now();}
    positionTest(on){
        clearTimeout(this.previewTimer);
        if(this.stopPreview)this.stopPreview();
        this.stopPreview=null;
        const duration=Math.max(sequence.duration,this.duration());
        this.previewUntil=on&&this.s.get('clusterEnabled')?this.now()+duration:0;
        if(this.previewUntil){
            this.previewTimer=setTimeout(()=>this.positionTest(false),duration);
            this.stopPreview=sequence.cycle(show=>{this.previewStage=show;this.flush();});
            if(!this.cr)this.open();
        }
        this.refresh();
    }
    movePanel(){
        if(this.panel&&this.ref&&this.cr&&this.cr.ready&&this.adv)this.cr.set(this.ref,adv.bounds(this.s));
    }
    release(){
        if(this.ref&&this.cr)this.cr.drop(this.ref);
        this.ref=0;this.key='';this.panel=false;
    }
    stopWatch(){
        clearTimeout(this.initial);this.initial=null;
        clearInterval(this.watch);this.watch=null;this.awaiting=null;this.adv=false;
        if(this.panel)this.release();
    }
    watchStatus(cr){
        if(!adv.supported(cr))return;
        // Give the first status reply a short head start to avoid flashing the map.
        this.initial=setTimeout(()=>{this.initial=null;this.flush();},250);
        this.watch=setInterval(()=>this.probe(cr),750);
        this.probe(cr);
    }
    probe(cr){
        if(this.cr!==cr||!cr.ready||!adv.supported(cr))return;
        if(this.awaiting!=null){
            if(this.now()-this.awaiting>=1500&&this.adv){this.adv=false;this.flush();}
            return;
        }
        this.awaiting=this.now();
        cr.status();
    }
    clearEvent(){
        this.desired=null;
        if(!this.testActive){
            this.panelEvent=null;this.panelUntil=0;
            clearTimeout(this.panelTimer);
        }
        this.refresh();
    }
    refresh(){
        if(!this.s.get('clusterEnabled')||(!this.desired&&!this.testing()&&!this.testActive))return this.close();
        if(!this.cr)this.open();
        this.flush();
    }
    close() {
        clearTimeout(this.previewTimer);clearTimeout(this.panelTimer);
        if(this.stopPreview)this.stopPreview();
        if(this.stopTest)this.stopTest();
        this.stopPreview=this.stopTest=null;
        this.testActive=false;this.testStage=null;
        this.previewUntil=0;this.panelEvent=null;this.panelUntil=0;
        this.stopWatch();
        const cr=this.cr; this.cr=null; this.desired=null; if(cr) cr.close();
        this.ref=0;this.key='';this.failedKey='';this.layerStatus='Idle';
    }
    open() {
        const cr=this.cr=this.factory(); this.layerStatus='Connecting';
        cr.on('ready',()=>{
            if(this.cr!==cr)return;
            this.report('renderer ready');this.layerStatus='Connected';this.key='';this.failedKey='';
            this.stopWatch();this.watchStatus(cr);this.flush();
        });
        cr.on('status',text=>{
            if(this.cr!==cr||!cr.ready||this.awaiting==null)return;
            const visible=this.now()-this.awaiting<1500&&adv.active(text);
            const first=!!this.initial;
            clearTimeout(this.initial);this.initial=null;this.awaiting=null;
            if(first||visible!==this.adv){this.adv=visible;this.flush();}
        });
        cr.on('disconnected',()=>{ if(this.cr!==cr) return; this.stopWatch();this.layerStatus='Disconnected'; this.report('disconnected'); });
        cr.on('layer',(ref,state,reason)=>{ if(this.cr!==cr || ref!==this.ref) return; this.layerStatus='Overlay '+state; this.report('layer '+ref+' '+state+' '+(reason||''),state==='error'); });
        cr.on('refused',(op,ref,reason,line)=>{ if(this.cr!==cr||ref&&ref!==this.ref)return;this.layerStatus='Overlay refused: '+reason;this.failedKey=this.key;this.release(); this.report('refused '+op+' ref='+ref+' '+reason+' '+(line||''),true); });
        cr.connect();
    }
    flush() {
        const cr=this.cr;
        if(!cr||!cr.ready||this.initial)return;
        const panel=this.adv,preview=this.testing()&&panel;
        const show=preview?this.previewStage:this.testActive?this.testStage:null;
        const d=show?{key:'test:'+show,show,test:true}:this.desired;
        if(!d){this.release();return;}
        const event=d.test?'test':d.title||d.show;
        if(!preview&&event!==this.panelEvent){
            this.panelEvent=event;this.panelUntil=0;clearTimeout(this.panelTimer);
        }
        if(panel&&!preview){
            if(!this.panelUntil){
                const duration=d.test?Math.max(sequence.duration,this.duration()):this.duration();
                this.panelUntil=this.now()+duration;
                this.panelTimer=setTimeout(()=>{
                    this.panelUntil=-1;
                    this.flush();
                },duration);
            }
            if(this.now()>=this.panelUntil){this.release();this.layerStatus='Idle';return;}
        }
        const key=panel?'panel:'+event+(d.test?':'+d.show:''):d.key;
        if(key===this.key)return;
        if(key===this.failedKey){this.release();return;}
        try {
            const w=panel?adv.W:d.compact?80:460,h=panel?adv.H:d.compact?80:104;
            const pos=panel?adv.bounds(this.s):{x:(1088-w)/2,y:MAP_BOTTOM-h,w,h};
            const target=panel?'panel':'map';
            this.release();
            const rgba=panel?adv.frame(d.show,d.title||labels[d.show],colors[d.show],icon,d.test):frame(d.show,d.compact,d.test,d.title);
            this.layerStatus='Creating overlay';this.panel=panel;
            this.ref=cr.image({target,klass:'overlay',z:Z,exclusive:false,contend:!panel,...pos,iw:w,ih:h,visible:true});
            this.report('image ref='+this.ref+' '+pos.w+'x'+pos.h+' '+key+' target='+target+' x='+pos.x+' y='+pos.y);
            if(!this.ref || !cr.pixels(this.ref,null,rgba)) throw new Error('image or pixels rejected locally');
            this.key=key;this.layerStatus='Overlay submitted';
        } catch(e) { this.failedKey=key;this.layerStatus='Overlay error: '+e.message;this.report(String(e.stack||e),true);this.release(); }
    }
    duration() { return (Number(this.s.get('clusterDuration'))||20)*1000; }
    complete() { if(this.s.get('clusterEnabled') && this.s.get('clusterCompleted')) this.doneUntil=this.now()+this.duration(); }
    test(enabled) {
        this.testActive=!!enabled;
        if(this.stopTest)this.stopTest();
        this.stopTest=null;
        if(this.testActive&&this.s.get('clusterEnabled')){
            this.stopTest=sequence.cycle(show=>{this.testStage=show;this.flush();});
        }else this.testStage=null;
        this.refresh();
    }
    updatePetrol(status,stamp) {
        const now=this.now();
        if(!this.s.get('clusterEnabled'))return this.update(null,false,false);
        const event=messages[status];
        if(!Number.isFinite(stamp)||status==='UNKNOWN'||status==='ENGINE_OFF'){
            this.pending=null;this.clearEvent();return;
        }
        // Confirm on separate samples. A display refresh cannot confirm an event.
        if(this.pending!==status){
            this.pending=status;this.first=now;this.stamp=stamp;this.clearEvent();return;
        }
        if(now-this.first<800||stamp<=this.stamp)return;
        if(!event){this.confirmed=null;this.clearEvent();return;}
        const [title,show]=event;
        if(this.confirmed!==status){
            this.confirmed=status;this.since=now;
            this.end=now+this.duration();
        }
        const active=status.startsWith('ACTIVE_');
        const once=show==='completed'||show==='interrupted';
        const expired=now>=this.end,mode=this.s.get('clusterMode');
        if((active&&this.s.get('activeOPF')===false)||
            (['requested','running','completed'].includes(show)&&!this.s.get('cluster'+show[0].toUpperCase()+show.slice(1)))||
            (expired&&(once||mode==='temporary'))){this.clearEvent();return;}
        const compact=expired&&mode==='icon';
        this.desired={key:status+':'+compact,show,title,compact,test:false};
        this.refresh();
    }
    update(raw, fresh, stationary, preDpfC, active, petrolState) {
        this.pending=this.confirmed=null;
        const now=this.now();
        if(!this.s.get('clusterEnabled')) { this.clearEvent(); this.state=null; this.doneUntil=0; return; }
        const decoded = petrolState !== undefined ? petrolState : fresh ? regenerationState(raw, preDpfC, active) : null;
        const state = decoded === 'idle' ? null : decoded;
        if(state!==this.state) { this.state=state; this.since=now; }
        if(!fresh || state) this.doneUntil=0;
        let show=state || (this.doneUntil>now?'completed':null);
        if(show && !this.s.get('cluster'+show[0].toUpperCase()+show.slice(1))) show=null;
        const mode=this.s.get('clusterMode');
        const elapsed=now-this.since>=this.duration();
        if(state && mode==='temporary' && elapsed) show=null;
        const compact=!!(state && show && mode==='icon' && elapsed);
        if(!show) { this.clearEvent(); return; }
        const key=show+':'+compact+':false';
        this.desired={key,show,compact,test:false};
        this.refresh();
    }
}
module.exports={Notifications,frame,Z,MAP_BOTTOM};
