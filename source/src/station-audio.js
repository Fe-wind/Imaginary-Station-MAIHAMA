// Original synthesized cues, in mono before positioning. No recording, voice,
// external file or network dependency. Render once, not on the animation path.
const RATE=24000, TAU=2*Math.PI;
const lengths={bell:3.2,opening:2.5,closing:3.2};
const unit=x=>Math.max(0,Math.min(1,x));

function bell(samples){
 // Three pairs of lightly struck, slightly inharmonic tines under the roof.
 for(const start of [0,.96,1.92]){
  for(const [delay,hz,level] of [[0,784,.079],[.34,659,.072]]){
   const at=Math.round((start+delay)*RATE);
   for(let i=at;i<Math.min(samples.length,at+1.5*RATE);i++){
    const t=(i-at)/RATE, a=TAU*hz*t;
    const body=Math.sin(a)+.13*Math.sin(a*1.003);
    const ring=.28*Math.sin(2.01*a)+.16*Math.sin(2.76*a)+.08*Math.sin(4.14*a);
    samples[i]+=level*unit(t/.006)*(body*Math.exp(-3.6*t)+ring*Math.exp(-10*t));
   }
  }
 }
 // Two faint early reflections. Reverse order avoids feeding the echo back.
 for(let i=samples.length-1;i>=0;i--){
  samples[i]+=.14*(samples[i-1104]||0)+.07*(samples[i-2088]||0);
  samples[i]*=unit((samples.length-1-i)/(.11*RATE));
 }
}

function door(samples,closing){
 // Acceleration, rollers and a quiet electric drive, then rubber contact.
 // Unlock and latch are distinct; closing has the heavier two-part catch.
 let seed=closing?13:29, low=0, mid=0, angle=0;
 const events=closing?[[.035,.021,223],[3.03,.058,124],[3.126,.037,285]]
                     :[[.022,.045,277],[.096,.024,155],[2.38,.035,139]];
 for(let i=0;i<samples.length;i++){
  const t=i/RATE, remaining=(samples.length-1-i)/RATE;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  low+=.048*(noise-low);mid+=.33*(noise-mid);
  const speed=unit((t-.05)/.4)*unit((remaining-.075)/(closing?.68:.45));
  angle+=TAU*(78+speed*(closing?66:93)+1.7*Math.sin(t*16))/RATE;
  const roll=(.032*low+.017*mid)*(.92+.08*Math.cos(angle/10));
  const motor=.008*Math.sin(angle)+.004*Math.sin(2*angle)+.002*Math.sin(4*angle);
  let sound=speed*(roll+motor);
  for(const [at,level,hz] of events){
   const age=t-at;
   if(age<0||age>.22)continue;
   const body=Math.sin(TAU*hz*age)*Math.exp(-34*age);
   sound+=level*unit(age/.002)*(body+(mid+.37*noise)*Math.exp(-85*age));
  }
  samples[i]=sound*unit(remaining/.03);
 }
}

export function createStationAudio(){
 let ctx;
 const buffers=new Map(), active=new Map();

 function release(v){
  if(v.ended)return;
  const now=ctx.currentTime;
  if(ctx.state==='running'){
   v.level.gain.setTargetAtTime(0,now,.003);
   v.source.stop(now+.018);
  }else{
   v.source.disconnect();
   v.source.stop();
  }
 }
 function silence(){
  for(const v of active.values())release(v);
  active.clear();
 }
 function unlock(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  try{
   if(!ctx){
    ctx=new Audio();
    ctx.addEventListener('statechange',()=>{if(ctx.state!=='running')silence();});
    globalThis.document?.addEventListener('visibilitychange',()=>{
     if(document.hidden)silence();
    });
    for(const [kind,duration] of Object.entries(lengths)){
     const buffer=ctx.createBuffer(1,Math.round(RATE*duration),RATE);
     const samples=buffer.getChannelData(0);
     if(kind==='bell')bell(samples);else door(samples,kind==='closing');
     buffers.set(kind,buffer);
    }
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{/* Audio is optional when Web Audio is unavailable. */}
 }
 function start(buffer,duration,elapsed,now){
  const source=ctx.createBufferSource(),level=ctx.createGain();
  const stereo=ctx.createStereoPanner?.();
  source.buffer=buffer;
  const rate=buffer.duration/duration;
  source.playbackRate.value=rate;
  level.gain.value=0;
  source.connect(level);
  if(stereo){level.connect(stereo);stereo.connect(ctx.destination);}
  else level.connect(ctx.destination);
  const v={source,level,stereo,origin:now-elapsed,last:elapsed,ended:false};
  source.onended=()=>{
   v.ended=true;
   source.disconnect();level.disconnect();stereo?.disconnect();
  };
  // One buffer per phase. A late frame enters the sound at the correct point;
  // missed strikes are never scheduled or replayed.
  source.start(now,elapsed*rate);
  return v;
 }
 function update({cues=[],x=0,z=0,yaw=0,muted=false,paused=false}){
  if(!ctx)return;
  if(paused||muted||ctx.state!=='running'||globalThis.document?.hidden||!cues.length){
   if(active.size)silence();
   return;
  }
  const now=ctx.currentTime, seen=new Set();
  for(const cue of cues){
   const {kind,elapsed,duration=lengths[kind]}=cue;
   const buffer=buffers.get(kind);
   if(!buffer||!(elapsed>=0&&elapsed<duration))continue;
   const key=kind+':'+(cue.id??[cue.x,cue.z].join(','));
   if(seen.has(key))continue;
   seen.add(key);
   let v=active.get(key);
   if(v&&(elapsed<v.last-.04||elapsed>now-v.origin+.24)){
    release(v);active.delete(key);v=null;
   }
   if(!v){
    if(duration-elapsed<.04)continue;
    v=start(buffer,duration,elapsed,now);
    active.set(key,v);
   }
   v.last=elapsed;
   if(v.ended)continue;
   const dx=cue.x-x,dz=cue.z-z, distance=Math.hypot(dx,dz,1.5);
   const pan=.76*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/distance;
   const gain=1/Math.hypot(1,distance/(kind==='bell'?12:4.2));
   if(v.pan===undefined||Math.abs(pan-v.pan)>.002){
    v.stereo?.pan.setTargetAtTime(pan,now,.035);v.pan=pan;
   }
   if(v.gain===undefined||Math.abs(gain-v.gain)>.002){
    v.level.gain.setTargetAtTime(gain,now,v.gain===undefined?.004:.035);v.gain=gain;
   }
  }
  for(const [key,v] of active)if(!seen.has(key)){release(v);active.delete(key);}
 }
 return {unlock,update};
}
