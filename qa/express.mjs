import assert from 'node:assert/strict';
import {TOKYO_ARRIVAL,CYCLE,tokyoService,localArrivalAfter,localBoardTime} from '../src/services.js';
import {serviceFrame, KASAI_Z, EXPRESS_BORE, EXPRESS_RUN, EXPRESS_STOP, EXPRESS_END, RIDE_END, RIDE_DOOR_Z, BORE_LENGTH} from '../src/ride.js';
assert.deepEqual([0,1,2,3].map(tokyoService),['express','pass','local','local']);
assert.equal(localArrivalAfter(0,12),TOKYO_ARRIVAL+2*CYCLE-12);
assert.equal(localBoardTime(0),TOKYO_ARRIVAL+2*CYCLE+3.1);
for(const door of [-17.2,RIDE_DOOR_Z,127.2]){
 const express=t=>serviceFrame(t,door,'express');
 const local=t=>serviceFrame(t,door,'local');
 let pass=0,bridge=0,tunnel=0,shifts=0,last=express(5);
 for(let t=5.02;t<EXPRESS_STOP;t+=.02){
  const v=express(t);
  assert.ok(v.distance>=last.distance);assert.ok(v.distance-last.distance<.8);assert.equal(v.dark,0);
  if(v.phase==='kasaiPass'){pass++;assert.ok(v.distance>last.distance);assert.equal(v.canCross,false);assert.equal(v.door,0);}
  if(v.phase==='arakawa'){bridge++;assert.equal(tunnel,0);}
  if(v.phase==='dark'){tunnel++;assert.ok(60-v.distance<EXPRESS_BORE);}
  if(v.originZ!==last.originZ){shifts++;assert.equal(v.phase,'dark');}
  last=v;
 }
 assert.ok(pass>300&&bridge>1500&&tunnel>1000&&shifts===1);
 assert.equal(EXPRESS_BORE-BORE_LENGTH+EXPRESS_RUN,207);
 assert.equal(express(EXPRESS_END).z,60);assert.equal(express(EXPRESS_END).station,'maihama');
 assert.equal(express(EXPRESS_END).distance,EXPRESS_RUN);assert.equal(express(EXPRESS_END).canCross,true);
 assert.equal(local(RIDE_END).station,'kasai');assert.equal(local(RIDE_END).z,KASAI_Z);assert.equal(local(RIDE_END).canCross,true);
 assert.equal(local(140).phase,'kasaiApproach');assert.equal(local(95).originZ,0);
}
console.log('PASS service order, Kasai pass without stops/doors, bridge then tunnel, uninterrupted express return, local stop and doors');
