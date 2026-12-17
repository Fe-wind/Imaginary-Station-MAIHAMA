import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {buildExpressScenery} from '../src/express-scenery.js';
import {KASAI_Z} from '../src/ride.js';
import {contact} from '../src/contact.js';

const scene=new T.Scene();
const {walk:w,root,update}=buildExpressScenery(T,scene);
assert.equal(w.center,KASAI_Z);
update({service:'local',station:'kasai',originZ:0,z:w.center});
scene.updateMatrixWorld(true);
const visible=root.children.filter(g=>g.visible);
const rays=new T.Raycaster();
rays.far=1.60;
let n=0,probes=0;
function visit(route){
  let y=0;
  for(let i=1;i<route.length;i++){
    const [x0,d0]=route[i-1], [x1,d1,expected]=route[i];
    const count=Math.ceil(Math.hypot(x1-x0,d1-d0)/.045);
    for(let k=1;k<=count;k++){
      const x=x0+(x1-x0)*k/count,z=w.center+d0+(d1-d0)*k/count;
      const old=y;
      y=w.surface(x,z,old);n++;
      const point=()=>JSON.stringify({x,d:z-w.center,old,y});
      if(!Number.isFinite(y)||Math.abs(y-old)>.024)assert.fail('unsupported step: '+point());
      if(!y)assert.equal(contact(x,z,false,false,w.platformSolid),'platform','platform blocked: '+point());
      // A valid support function alone cannot detect a forgotten slab,
      // handrail or other geometry spanning the player's head or body.
      if(k===Math.ceil(count/2)||k===count||k%89===0){
        rays.set(new T.Vector3(x,y+.111,z),new T.Vector3(0,1,0));probes++;
        const hit=rays.intersectObjects(visible,true)[0];
        if(hit)assert.fail('geometry crossing walk at '+point()+' in '+hit.object.parent.name+' / '+hit.instanceId);
      }
    }
    assert.ok(Math.abs(y-expected)<1e-5,'wrong floor: '+JSON.stringify([x1,d1,y,expected]));
  }
}
// Test approach from each end, use the other stair well on the way back.
// Walk through the centre and outside gate lanes, down each stair channel.
for(const s of [-1,1]){
  const path=[[-3.25,77*s],[-3.25,31.15*s,0],[-.48,31.15*s,0],
    [-.48,23.5*s,w.hall/2],[-.48,15.5*s,w.hall],[-.48,0,w.hall],[-10.25,0,w.hall],
    [-18.5,0,w.hall*1.5],[w.street,0,w.ground],[w.street,4.16*s,w.ground],
    [-10.25,4.16*s,w.hall],[-.48,4.16*s,w.hall],[-.48,-15.5*s,w.hall],
    [-.48,-23.5*s,w.hall/2],[-.48,-31.15*s,0],[-3.25,-31.15*s,0],[-3.25,-77*s,0]];
  visit(path);
}
for(const s of [-1,1]){
  assert.ok(w.platformSolid(1.6,w.center+s*24));
  assert.ok(w.platformSolid(-5.06,w.center+s*112));
  assert.ok(w.platformSolid(2.07,w.center+32*s));
  assert.equal(w.surface(0,w.center+s*23,0),null,'cannot cut across stair well');
  assert.equal(w.surface(1.6,w.center+s*16.25,w.hall),null,'stair cheeks');
  assert.equal(w.surface(-6,w.center+6*s,w.hall),null,'gate bank wall');
  assert.equal(w.surface(-6,w.center+.82*s,w.hall),null,'automatic gate body');
  assert.equal(w.surface(-18.5,w.center+2.15*s,w.hall*1.5),null,'handrails');
  assert.equal(w.surface(-12,w.center+10*s,w.hall),null,'clerestory');
}
assert.equal(w.surface(0,w.center,0),0,'above hall');
assert.equal(w.surface(0,w.center,w.hall),w.hall,'below platform');
assert.equal(w.surface(1,w.center-29.99,0),null,'escalator is scenery');
assert.equal(w.surface(5.45,w.center-3,w.hall),null,'inland wall');
assert.equal(w.surface(-22,w.center,0),0,'no teleport to lower level');
console.log('PASS station: '+n+' steps, '+probes+' clearance probes, both stair shafts, three gate lanes, continuous descent and return');
