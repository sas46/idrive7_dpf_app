'use strict';
const {t}=require('./kit/i18n');
const {pill}=require('./kit/sheet');
const {Canvas}=require('./kit/canvas');
const W=352,H=400,DEFAULT={x:1244,y:100,zoom:100};
const title='Position with Assisted Driving View';

// Cluster Render src/slots.cpp table_text / rows_text. A parked scene (map 3)
// and an enabled slot without the ADV scene are not a visible assisted view.
function active(text){
    const row=/^slot 0x0*111 status [12]:[ \t]*([^\r\n]*)$/im.exec(text||'');
    return !!row&&row[1].split(',').some(s=>/^\s*0x0*1000360\s+class\s+\d+\s+map\s+[12]\s*$/i.test(s));
}
function supported(cr){
    return cr.backend==='id7'&&/(?:^|,)\s*panel:1920x720(?:,|$)/.test(cr.targets||'')&&typeof cr.status==='function';
}
function clamp(p){
    // Confine calibration to the right of the panel, away from speed and warning strips.
    const limit=(v,min,max,base)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):base;
    const zoom=limit(p.zoom,60,140,100);
    const w=Math.round(W*zoom/100),h=Math.round(H*zoom/100);
    return {x:limit(p.x,1100,1920-w,DEFAULT.x),y:limit(p.y,60,720-h-60,DEFAULT.y),zoom};
}
function position(settings){return clamp(settings.get('advPosition')||DEFAULT);}
function bounds(settings){
    const {x,y,zoom}=position(settings);
    return {x,y,w:Math.round(W*zoom/100),h:Math.round(H*zoom/100)};
}
function coordinates(p){return 'X  '+p.x+'     Y  '+p.y+'     '+p.zoom+'%';}
function lines(cv,label){
    const words=label.includes(' ')?label.split(' '):Array.from(label);
    const sep=label.includes(' ')?' ':'';
    const width=(str,size)=>cv.textWidth(str,size,{literal:true});
    for(let size=36;size>=16;size--){
        let best=null,score=Infinity;
        for(let i=1;i<words.length;i++){
            const a=words.slice(0,i).join(sep),b=words.slice(i).join(sep);
            const w=Math.max(width(a,size),width(b,size));
            if(w<=W-32&&w<score){score=w;best=[a,b];}
        }
        if(best)return {rows:best,size};
    }
    return {rows:[label],size:14};
}
function frame(state,label,color,icon,test){
    const cv=new Canvas(W,H).clear();
    cv.roundRect(0,0,W,H,24,[0,0,0,220]);
    const scale=1.85;
    icon(cv,state,color,Math.round((W-(state==='requested'?55:50)*scale)/2),117,scale);
    const layout=lines(cv,t(label));
    layout.rows.forEach((s,i)=>cv.text(s,W/2,237+i*(layout.size+8),layout.size,color,{align:'center',literal:true}));
    if(test)cv.text('TEST',W/2,345,21,'#ffffff',{align:'center'});
    return Buffer.from(cv.d);
}
function row(group,settings,cluster){
    return {group,last:true,label:title,value:()=>coordinates(position(settings)),open(){
        let focus=0,step=10;
        function shift(dx,dy,dz=0){
            const p=position(settings);
            settings.set('advPosition',clamp({x:p.x+dx*step,y:p.y+dy*step,zoom:p.zoom+dz}));
            cluster.movePanel();
        }
        const stop=()=>cluster.positionTest(false);
        const back=()=>{stop();return 'close';};
        const directions={N:[0,-1],W:[-1,0],E:[1,0],S:[0,1]};
        const actions=[()=>cluster.positionTest(!cluster.testing()),()=>{step=step===10?1:10;},
            ()=>{settings.set('advPosition',DEFAULT);cluster.movePanel();},()=>shift(0,0,-10),()=>shift(0,0,10),back];
        return {back,onClose:stop,top:()=>false,
            tilt(key){const dir=directions[key];if(!dir)return false;shift(...dir);return true;},
            move(d){focus=Math.max(0,Math.min(actions.length-1,focus+d));},
            press(){return actions[focus]();},
            draw(r,p){
                const hits=[],x=Math.round(r.w*.28),left=Math.round(r.w*.54);
                r.clear(p.bg);
                r.text(title,50,73,32,p.text,{font:'bold'});
                const button=(cx,cy,w,h,label,i)=>{
                    pill(r,p,cx-w/2,cy-h/2,w,h,label,focus===i);
                    hits.push({x:cx-w/2,y:cy-h/2,w,h,act:actions[i]});
                };
                button(r.w-130,62,165,52,'Back',5);
                button(x,242,166,72,'Reset',2);
                button(x-108,445,194,58,t('Zoom')+' -',3);
                button(x+108,445,194,58,t('Zoom')+' +',4);
                for(const key of Object.keys(directions)){
                    const [dx,dy]=directions[key],cx=x+dx*165,cy=242+dy*104;
                    r.roundRect(cx-65,cy-43,130,86,16,'#222830');
                    for(const sign of [-1,1])r.line(cx+dx*10,cy+dy*10,cx-dx*8+sign*dy*18,cy-dy*8+sign*dx*18,4,p.text);
                    hits.push({x:cx-65,y:cy-43,w:130,h:86,act:()=>shift(dx,dy)});
                }
                r.text(coordinates(position(settings)),left,176,40,p.text,{font:'bold'});
                button(left+135,251,270,66,cluster.testing()?'Test ON':'Test OFF',0);
                button(left+430,251,220,66,t('Step')+'  '+step+' px',1);
                const status=!settings.get('clusterEnabled')?'Enable cluster notifications first':
                    !cluster.testing()?'Test only with Assisted Driving View':
                    cluster.adv?'Assisted Driving View active':'Waiting for Assisted Driving View';
                r.text(status,left,343,23,p.text);
                r.text(t('Notification duration')+'  '+cluster.duration()/1000+' s',left,389,21,p.dim);
                r.text('Adjust only when parked.',left,443,21,p.warn);
                return hits;
            }
        };
    }};
}
module.exports={W,H,active,supported,position,bounds,row,frame};
