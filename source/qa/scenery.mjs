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
