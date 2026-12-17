// Self-contained synthetic rail bed. Only unlocked by the player's boarding action.
export function createRideAudio(){
 const A=window.AudioContext??window.webkitAudioContext;
 if(!A)return null;
 try{
 const ctx=new A(), gain=ctx.createGain(), bed=ctx.createBufferSource(), motor=ctx.createOscillator();
 const filter=ctx.createBiquadFilter(), mg=ctx.createGain(), buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
 const d=buffer.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 filter.type='lowpass';filter.frequency.value=210;
 gain.gain.value=0;mg.gain.value=0;bed.buffer=buffer;bed.loop=true;motor.type='sine';motor.frequency.value=32;
 bed.connect(filter).connect(gain).connect(ctx.destination);motor.connect(mg).connect(gain);
 bed.start();motor.start();ctx.resume().catch(()=>{});
 let lastKey='';
 return {
  update(phase,speed,mute){
   const v=Math.min(1,Math.max(0,speed/45));
   const on=phase!=='boarding'&&phase!=='arrived';
   const key=[phase,Math.round(v*20),mute].join();
   if(key===lastKey)return;lastKey=key;
   const now=ctx.currentTime;
   gain.gain.setTargetAtTime(mute?0:on?.035+.095*v:.014,now,.11);
   filter.frequency.setTargetAtTime(phase==='dark'?105:235+v*540,now,.1);
   motor.frequency.setTargetAtTime(28+v*65,now,.12);
   mg.gain.setTargetAtTime(phase==='bridge'?.37:.22,now,.12);
  },
  stop(){ctx.close().catch(()=>{});}
 };
 }catch{return null;}
}
