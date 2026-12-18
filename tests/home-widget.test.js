'use strict';
const assert=require('assert');
const {select,cells,install}=require('../dist/idrive7_dpf_app/source/javascript/home-widget');
const locale=require('../dist/idrive7_dpf_app/source/javascript/kit/i18n');
async function run(){
    let now=0, reads=0, draw, changed;
    const values={};
    const widget={onChange(fn){changed=fn;},loop(fps,fn){draw=fn;},async set(id,k,v){values[k]=v;}};
    const d={petrol:false,soot:12,calc:10,threshold:24,status:'requested',temp:896,heat:480,unit:'°F',distance:21,du:'mi',dp:14};
    const spec=require('../dist/idrive7_dpf_app/source/javascript/kit/app-spec.json');
    assert.strictEqual(spec.settings.find(s=>s.key==='widgetNative').default,false);
    assert.strictEqual(cells(select(d),true).Title,'');
    const preferences={widgetNative:true, widgetFit:"medium"};
    install(widget,{onChange(){},get:k=>preferences[k]},()=>now,()=>{reads++;return d;});
    const inst={spawnId:1,big:false,visible:true};
    assert.equal(await draw(inst),null);
    assert(values.Title.includes('DPF') && values.Title.includes('21mi'));
    assert(values.TextRecordings.includes('896 F'));
    assert.equal(values.Progress,.5);
    assert(cells(select({...d,choice:'calc'}),false).TextRecordings.startsWith('~10.0'));
    inst.big=true;
    const image=await draw(inst);
    assert.equal(image.w,768);assert.equal(image.h,512);
    assert.equal(image.d[3],0);
    assert.equal(values.Title,'DPF 21mi');
    assert.equal(values.TextCam,'Requested');
    assert.equal(values.TextRecordings,'12.0g 896F 14mbar');
    assert.equal(values.ProgressbarVisible,false);
    now=1800;assert.equal(await draw(inst),null);
    inst.visible=false;now=3000;assert.equal(await draw(inst),null);assert.equal(reads,2);
    inst.visible=true;
    Object.assign(d,{petrol:true,status:'ACTIVE_RUNNING',bank:2,load:null});
    changed();
    const opf=await draw(inst);
    assert(!image.png().equals(opf.png()));
    inst.big=false;await draw(inst);
    assert(values.Title.includes('OPF B2')&&!values.Title.includes('DPF'));
    assert.equal(values.ProgressbarVisible,false);
    assert.equal(values.TextCam,'ACTIVE RUNNING');
    assert(cells(select({...d,choice:'load'}),false).TextRecordings.startsWith('--'));
    assert(cells(select({...d,choice:'load',load:61}),false).TextRecordings.startsWith('61%'));
    for(const lang of ['it','CN','en']){
        locale.setLanguage(lang);changed();inst.big=true;assert((await draw(inst)).png().length>1000);
        const row=cells(select(d),false);
        assert(row.TextCam && /^[ -~]+$/.test(row.TextCam));
    }
    const compact=cells(select(d),false);
    const sizes=new Set();
    for(const fit of ['large','medium','small']){
        preferences.widgetFit=fit;
        for(const native of [true,false]){
            preferences.widgetNative=native;changed();
            const frame=await draw(inst);
            assert.equal(frame.d[3],0);
            assert.equal(frame.w,768);assert.equal(frame.h,512);
            assert.equal(values.Title,native?'OPF B2 21mi':'');
            assert.equal(values.TextCam,native?'ACTIVE RUNNING':'');
            const alpha=(x,y)=>frame.d[(768*y+x)*4+3];
            let top=0;
            while(top<512&&!Array.from({length:768},(_,i)=>alpha(i,top)).some(Boolean))top++;
            assert(top>0 && top<512);
            if(native){assert(top>180);sizes.add(top);}
            else assert(top<180);
            assert.deepStrictEqual(cells(select(d),false,native),compact);
        }
    }
    assert.equal(sizes.size,3);
    console.log('Home widgets: profile, units, sizes, bank, unavailable data, locale and visibility OK');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
