import assert from 'node:assert/strict';
import {rideFrame,RIDE_END,RIDE_DOOR_Z,RUN,DEPART,STOP,BRIDGE_IN,BRIDGE_OUT,BORE_IN,BORE_OUT} from '../src/ride.js';
import {contact,nearestDoor,cabin,DECK_EDGE,BODY_EDGE,EYE,FLOOR} from '../src/contact.js';
for(const door of [-17.2,RIDE_DOOR_Z,127.2]){
 const f=t=>rideFrame(t,door), worldWindow=t=>door+.56-f(t).distance;
 assert.equal(STOP-DEPART,150);
 assert.equal(f(59).phase,'bridge');assert.equal(f(59).dark,0);
 assert.ok(Math.abs(worldWindow(BRIDGE_IN)+555)<1e-7);
 assert.ok(Math.abs(worldWindow(BRIDGE_OUT)+1101)<1e-7);
 let shifted=0;
 for(let t=DEPART;t<=STOP;t+=.05){
  const a=f(t-.05),b=f(t);
  assert.ok(b.distance>=a.distance);
  assert.ok(b.distance-a.distance<1.6);assert.equal(b.dark,0);
  if(b.originZ!==a.originZ){shifted++;assert.equal(b.phase,'dark');assert.ok(worldWindow(t)<BORE_IN-200&&worldWindow(t)>BORE_OUT+200);}
 }
 assert.equal(shifted,1);
 assert.equal(f(150).phase,'return');
 assert.equal(f(RIDE_END).z,60);
 assert.equal(f(RIDE_END).distance,RUN);
 assert.equal(f(RIDE_END).door,1);
}
const z=RIDE_DOOR_Z,solid=()=>false;
assert.equal(nearestDoor(z),z);assert.equal(nearestDoor(z+.50),null);
assert.equal(contact(DECK_EDGE+.1,z,false,false,solid),null);
assert.equal(contact(DECK_EDGE+.1,z,false,true,solid),'platform');
assert.equal(contact(BODY_EDGE-.02,z,false,true,solid),'cabin');
assert.equal(contact(DECK_EDGE+.01,z,true,true,solid),'platform');
assert.equal(contact(BODY_EDGE-.10,z,true,false,solid),null);
assert.equal(cabin(-7.15,39.25,false),true);
assert.equal(cabin(-7.15,39.48,false),false);
assert.equal(cabin(-6.58,30,false),false);
assert.ok(EYE+FLOOR<1.943);
console.log('PASS contact geometry, 150 s / 2100 m, bridge, hidden origin shift within one lit bore, continuous exit and arrival');
