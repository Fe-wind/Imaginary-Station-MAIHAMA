import assert from 'node:assert/strict';
import {
 advanceRideElapsed, serviceFrame, DEPART, STOP, EXPRESS_STOP, EXPRESS_END,
 RIDE_END, RIDE_DOOR_Z, KASAI_Z
} from '../src/ride.js';
import {OPEN_END} from '../src/doors.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);
for(const service of ['local','express']){
 const express=service==='express';
 const stop=express?EXPRESS_STOP:STOP,end=express?EXPRESS_END:RIDE_END;
 const frame=t=>serviceFrame(t,RIDE_DOOR_Z,service);
 for(const rate of [1,2,4]){
  const next=(t,seconds)=>advanceRideElapsed(t,seconds,service,rate);
  const travel=(stop-DEPART)/rate;
  // Boarding can begin well before the departure bell, at negative t.
  close(next(-12,16),4);
  close(next(DEPART-.375,.625),DEPART+.25*rate);
  close(next(DEPART,travel),stop);
  close(next(stop-.5,.5/rate+.375),stop+.375);
  close(next(-12,12+DEPART+travel+.125),stop+.125);
  const arrived=frame(next(DEPART,travel));
  assert.equal(arrived.z,express?60:KASAI_Z);
  assert.equal(arrived.door,0);
  assert.equal(arrived.canCross,false);
  assert.equal(frame(next(stop,OPEN_END-.01)).canCross,false);
  assert.equal(frame(next(stop,OPEN_END+.01)).canCross,true);
  assert.equal(next(stop,10),end);
  // Sampling at irregular frame times must agree with a single large step.
  let t=-12,wall=0;
  for(let i=0;t<end;i++){
   const step=[.016,.025,.054,.073,.311][i%5];
   wall+=step;t=next(t,step);close(t,next(-12,wall));
   assert.ok(i<5000);
  }
 }
}
console.log('PASS local/express 1x, 2x and 4x: irregular frames, exact runs, normal dwell, door timing and end clamp');
