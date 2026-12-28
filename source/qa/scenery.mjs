import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
import {buildExpressScenery} from '../src/express-scenery.js';
globalThis.document={createElement:()=>createCanvas(1,1)};
const scene=new T.Scene();
const {root,colliders,update}=buildExpressScenery(T,scene);
assert.ok(root.children.length>0);
scene.updateMatrixWorld(true);
const bounds=new T.Box3().setFromObject(root);
assert.ok(bounds.min.z<=-3919&&bounds.max.z>=-1560);
assert.ok(colliders.length>0&&colliders.every(o=>o.minX<o.maxX&&o.minZ<o.maxZ));
for(const service of ['local','express']){
 update({service,originZ:0,z:-2100},-2100);assert.equal(root.visible,true);
 update({service,originZ:4855,z:450},450);assert.equal(root.visible,false);
}
update(null,-20);assert.equal(root.visible,false);
console.log('PASS Kasai/Arakawa geometry bounds, collision boxes and conditional visibility');

// The landmark's fixed support remains stationary; cabins follow the 17-minute
// revolution without overturning, including a full turn and a paused frame.
const ring=scene.getObjectByName('公園の大観覧車・回転輪');
const cabins=scene.getObjectByName('公園の大観覧車・ゴンドラ');
const support=scene.getObjectByName('公園の大観覧車・支持脚');
const frame=elapsed=>update({service:'local',originZ:0,z:-2100},-2100,{elapsed,daylight:'noon'});
const snapshot=()=>cabins.children.map(m=>Array.from(m.instanceMatrix.array));
frame(0);const start=snapshot();const supportStart=support.position.clone();
frame(255);const quarter=snapshot();
for(let i=0;i<start.length;i++){
 const a=start[i],b=quarter[i];
 assert.ok(cabins.children[i].count%68===0);
 for(let j=0;j<a.length;j+=16){
  assert.deepEqual(b.slice(j,j+12),a.slice(j,j+12),'cabins stay upright');
  assert.ok(Math.abs(Math.hypot(b[j+12]-a[j+12],b[j+13]-a[j+13],b[j+14]-a[j+14])-Math.sqrt(2)*55.5)<.03);
 }
}
assert.ok(support.position.equals(supportStart));
assert.ok(Math.abs(ring.quaternion.angleTo(new T.Quaternion())-Math.PI/2)<1e-8);
frame(255);assert.deepEqual(snapshot(),quarter);
frame(1020);assert.deepEqual(snapshot(),start);
console.log('PASS 111 m wheel, 68 upright cabins, quarter revolution, pause and 17-minute cycle');
