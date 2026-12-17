// Run: node qa/station-audio.mjs. Mocks audio routing, not sample synthesis.
import assert from 'node:assert/strict';
import {createStationAudio} from '../src/station-audio.js';
import {stopDoors} from '../src/doors.js';

const sources=[],buffers=[];
let ctx,hiddenChange;
const node=()=>({connect(n){this.next=n;return n;},disconnect(){this.next=null;}});
const param=()=>({value:0,setTargetAtTime(v,t,constant){
 assert.ok(Number.isFinite(v)&&constant>0&&t===ctx.currentTime);this.value=v;
}});
class Context{
 constructor(){ctx=this;this.currentTime=0;this.state='suspended';this.destination=node();}
 addEventListener(_,fn){this.changed=fn;}
 resume(){this.state='running';return Promise.resolve();}
 createBuffer(n,size,hz){
  assert.equal(n,1);
  const samples=new Float32Array(size);
  const b={duration:size/hz,getChannelData:()=>samples,samples};
  buffers.push(b);return b;
 }
 createGain(){return {...node(),gain:param()};}
 createStereoPanner(){return {...node(),pan:param()};}
 createBufferSource(){
  return {...node(),playbackRate:param(),start(t,offset){
   assert.equal(t,ctx.currentTime);
   assert.ok(offset>=0&&offset<this.buffer.duration);
   this.offset=offset;sources.push(this);
  },stop(t=ctx.currentTime){assert.ok(t-ctx.currentTime<.02);this.stopped=true;}};
 }
}
globalThis.document={hidden:false,addEventListener(_,fn){hiddenChange=fn;}};
globalThis.AudioContext=Context;
const audio=createStationAudio();
const frame=(age,opts={})=>{
 const d=stopDoors(age,26);
 const cue={id:1,x:-7.15,z:4,kind:d.cue,elapsed:d.cueAge,duration:d.cueDuration};
 audio.update({cues:d.cue?[cue,cue]:[],x:0,z:4,yaw:0,...opts});
};
frame(19.1);
assert.equal(ctx,undefined); // locked until user gesture
audio.unlock();audio.unlock();
assert.equal(buffers.length,3);
for(const b of buffers){
 const peak=b.samples.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
 const rms=Math.sqrt(b.samples.reduce((s,v)=>s+v*v,0)/b.samples.length);
 assert.ok(peak<.2&&rms>.003&&rms<.06);
 assert.equal(Math.abs(b.samples[0])+Math.abs(b.samples.at(-1)),0);
}
// Full 26 s stop, duplicate input and no redundant notes on every frame.
for(let i=0;i<=26*60;i++){ctx.currentTime=i/60;frame(ctx.currentTime);}
assert.deepEqual(sources.map(s=>s.buffer.duration),[2.5,3.2,3.2]);
assert.equal(new Set(sources.map(s=>s.buffer)).size,3);
assert.ok(sources.every(s=>s.stopped));
assert.ok(sources.every(s=>s.next.next.pan.value<0));

// Seek into a bell, turn around, pause, jump forward on resume, mute and hide.
frame(20.5,{yaw:Math.PI});
assert.equal(sources.at(-1).offset,1.5);
assert.ok(sources.at(-1).next.next.pan.value>0);
frame(20.5,{paused:true});assert.ok(sources.at(-1).stopped);
ctx.currentTime+=10;frame(21);
assert.equal(sources.at(-1).offset,2);
frame(21.5,{muted:true});assert.ok(sources.at(-1).stopped);
ctx.currentTime+=5;
frame(21.5);assert.equal(sources.at(-1).offset,2.5);
document.hidden=true;hiddenChange();assert.ok(sources.at(-1).stopped);
frame(22.3);assert.equal(sources.length,6);
document.hidden=false;hiddenChange();ctx.state='suspended';ctx.changed();
frame(23.2);assert.equal(sources.length,6);
audio.unlock();frame(23.2);
assert.ok(Math.abs(sources.at(-1).offset-1)<1e-6);
frame(23.2);assert.equal(sources.length,7);
frame(26);
console.log('PASS: original PCM, cue count and timing, pan, turn, pause, offset seek, mute, visibility, suspended audio. Output routing mocked.');
