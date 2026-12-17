import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../vendor/three.module.js';
import {buildTrains} from '../src/trains.js';
import {EYE,FLOOR} from '../src/contact.js';

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const scene=new T.Scene(),trains=buildTrains(T,scene);
for(const service of ['express','local']){
  trains.setRidePose(0,0,service);
  const root=trains.roots[1],group=root.children.find(o=>o.visible);
  scene.updateMatrixWorld(true);
  for(const dir of [-1,1]){
    const at=(x,y,z)=>group.localToWorld(new T.Vector3(x,y,dir*(10*(group.userData.cars-1)+z)));
    for(const sid of [-1,1]){
      // Driver's eye-level line passes through the crew door, not a decal.
      const ray=new T.Raycaster(at(sid*.97,1.525,8.461),new T.Vector3(-sid,0,0),0,.70);
      const ids=[...new Set(ray.intersectObjects(group.children,true).map(o=>o.object.material.name))];
      assert.deepEqual(ids,['train:glass'],service+' end '+dir+' side '+sid);
      // A short horizontal ray below the pane still hits an opaque door.
      ray.ray.origin.copy(at(sid*.97,.89,8.461));
      assert.ok(ray.intersectObjects(group.children,true).some(o=>o.object.material.name==='train:steel'));
    }
    // From the last walkable vestibule, look through the partition under
    // the console. The first opaque hit must be floor, not the underframe.
    const eye=at(0,EYE+FLOOR,7.65);
    const sight=new T.Raycaster(eye,at(0,FLOOR,9.32).sub(eye).normalize(),0,3);
    const hits=sight.intersectObjects(group.children,true);
    assert.equal(hits[0]?.object.material.name,'train:cabGlass');
    const floor=hits.find(h=>!h.object.material.transparent);
    assert.ok(floor&&Math.abs(floor.point.y-FLOOR)<.001,service+' end '+dir+' exposed underframe');
    // Sample both sides of the join, the rounded corners and the nose.
    for(const [z,x] of [[8.98,1.36],[8.99,1.36],[9.44,1.36],[9.75,1.36],[9.90,1.16]]){
      for(const lateral of [-x,0,x]){
        const ray=new T.Raycaster(at(lateral,.2,z),new T.Vector3(0,-1,0),0,.2);
        const [hit]=ray.intersectObjects(group.children,true);
        assert.ok(hit&&Math.abs(hit.point.y-FLOOR)<.001,service+' end '+dir+' gap at '+[lateral,z]);
        const mat=hit.object.material;
        assert.ok(mat.visible&&!mat.transparent&&mat.opacity===1&&mat.depthWrite);
      }
    }
  }
}
console.log('PASS crew-door glazing, opaque door panels and continuous cab floors, both ends of both train models');
