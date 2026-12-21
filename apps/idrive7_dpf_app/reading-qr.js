'use strict';
const qr=require('./kit/qr');
const {pill}=require('./kit/sheet');

// Plain text for a phone's Copy action. Only export the report, never logs or raw frames.
function text(rows){
    const lines=['DPF/OPF Monitor '+require('./kit/app-spec.json').version];
    for(const row of rows.slice(1)){
        if(row.reason)lines.push(row.value+' '+row.label+' - '+row.reason);
        else lines.push(row.label+(row.value?': '+row.value:''));
    }
    return lines.join('\n');
}

function encode(rows){
    const bytes=Buffer.from(text(rows),'utf8');
    // Keep modules as large as possible. Avoid version 23 as in the kit QR log.
    let version=1;
    while(version<40&&(version===23||qr.capacity(version,'L')<bytes.length))version++;
    return qr.encode(bytes,{version,ecl:qr.capacity(version,'M')>=bytes.length?'M':'L'});
}

function icon(r,p,x,y,selected){
    // Decorative finder marks only. This button contains no report data.
    r.roundRect(x,y,116,94,8,selected?p.sel||p.accent:'#272e36');
    r.fillRect(x+20,y+9,76,76,'#ffffff');
    const ink='#101419';
    for(const pair of [[0,0],[36,0],[0,36]]){
        const a=x+26+pair[0],b=y+15+pair[1];
        r.fillRect(a,b,28,28,ink);
        r.fillRect(a+5,b+5,18,18,'#ffffff');
        r.fillRect(a+9,b+9,10,10,ink);
    }
    for(const pair of [[0,0],[2,0],[1,1],[0,2],[2,2],[3,2],[2,3]])
        r.fillRect(x+62+pair[0]*7,y+51+pair[1]*7,7,7,ink);
}

function draw(r,p,q,back){
    r.clear(p.bg);
    const box=458+(r.extra||0),sc=r.textScale||1,n=q.size+8;
    const step=Math.max(1,Math.floor(box*sc/n)),side=step*n;
    const x0=Math.round((r.w*sc-side)/2),y0=Math.round((49+box/2)*sc-side/2);
    r.fillRect(x0/sc,y0/sc,side/sc,side/sc,'#ffffff');
    for(let y=0;y<q.size;y++){
        for(let x=0;x<q.size;){
            if(!q.get(x,y)){x++;continue;}
            const start=x++;
            while(x<q.size&&q.get(x,y))x++;
            r.fillRect((x0+(start+4)*step)/sc,(y0+(y+4)*step)/sc,(x-start)*step/sc,step/sc,'#000000');
        }
    }
    r.text('Diagnostic readings',44,97,26,p.text,{font:'bold'});
    r.text('Scan with your phone and copy the text.',44,144,20,p.dim);
    pill(r,p,r.w-200,46,150,46,'Back',true);
    return [{x:r.w-215,y:40,w:180,h:58,act:back}];
}
module.exports={icon,draw,encode,text};
