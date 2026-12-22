'use strict';
const stages=['requested','running','completed'];
const step=2000;
function cycle(show){
    let index=0;
    show(stages[index]);
    const timer=setInterval(()=>{
        index=(index+1)%stages.length;
        show(stages[index]);
    },step);
    return ()=>clearInterval(timer);
}
module.exports={stages,cycle,duration:stages.length*step};
