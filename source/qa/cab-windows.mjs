import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../vendor/three.module.js';
import {buildTrains} from '../src/trains.js';

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const scene=new T.Scene(),trains=buildTrains(T,scene);
for(const service of ['express','local']){
  trains.setRidePose(0,0,service);
  const root=trains.roots[1],group=root.children.find(o=>o.visible);
  scene.updateMatrixWorld(true);
  for(const dir of [-1,1]){
    for(const sid of [-1,1]){
      // Driver's eye-level line passes through the crew door, not a decal.
      const z=dir*(10*(group.userData.cars-1)+8.461);
      const ray=new T.Raycaster(group.localToWorld(new T.Vector3(sid*.97,1.525,z)),
        new T.Vector3(-sid,0,0),0,.70);
      const ids=[...new Set(ray.intersectObjects(group.children,true).map(o=>o.object.material.name))];
      assert.deepEqual(ids,['train:glass'],service+' end '+dir+' side '+sid);
      // A short horizontal ray below the pane still hits an opaque door.
      ray.ray.origin.copy(group.localToWorld(new T.Vector3(sid*.97,.89,z)));
      assert.ok(ray.intersectObjects(group.children,true).some(o=>o.object.material.name==='train:steel'));
    }
  }
}
console.log('PASS true left/right crew-door glass apertures and opaque door panels, both ends of both train models');
