import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {serviceFrame} from '../src/ride.js';
import {buildSeabirds} from '../src/seabirds.js';

const scene=new T.Scene(), {root,update}=buildSeabirds(T,scene);
const {attributes:{position},drawRange}=root.geometry;
const vcount=122, indices=540; // one bird in the shared mesh
assert.equal(scene.children.length,1);
const counts=[new Set(),new Set()];
let samples=0;
for(let seed=0;seed<16;seed++){
 for(const door of [-17.2,12.4,127.2])for(const off of [-75,0,75]){
  const near=[0,0,0,0];
  for(let elapsed=38;elapsed<206;elapsed+=.5){
   const ride=serviceFrame(elapsed,door,'express'),camZ=ride.z+off,river=+(-camZ>2000);
   update({ride,elapsed,camZ,seed});samples++;
   if(ride.phase==='dark')assert.equal(root.visible,false);
   if(!root.visible)continue;
   const count=drawRange.count/indices;
   assert.ok(Number.isInteger(count)&&count*vcount<=position.count);
   if(Math.abs(camZ+(river?3393:828))<8)counts[river].add(count);
   for(let i=0;i<count*vcount;i+=vcount){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    assert.ok(Math.abs(x)>13&&Math.abs(x)<47&&Number.isFinite(y));
    assert.ok(river?z>=-3816&&z<=-2970:z>=-1101&&z<=-555);
    // Angular window candidates only. Occlusion requires a scene test.
    if(Math.abs(z-camZ)<Math.abs(x+7.15)*.7&&Math.abs(y-1.49)<Math.abs(x+7.15)*.23)near[2*river+(x<0?0:1)]++;
   }
  }
  assert.ok(near.every(n=>n>0));
 }
}
for(const values of counts)assert.ok(values.size>1);
const frame={ride:serviceFrame(59,12.4,'local'),elapsed:59,seed:28,camZ:-828};
function capture(input){
 update(input);assert.ok(root.visible);
 return position.array.slice(0,drawRange.count/indices*vcount*3);
}
const original=capture(frame);
assert.notDeepEqual(capture({...frame,seed:29}),original);
assert.deepEqual(capture({...frame,daylight:'night'}),original);
assert.notDeepEqual(capture({...frame,elapsed:59.04}),original);
for(const ride of [null,{phase:'dark',service:'express'},{originZ:4855,service:'express'}]){
 update({...frame,ride});assert.equal(root.visible,false);
}
update({...frame,camZ:-3393});assert.equal(root.visible,false);
console.log('PASS',samples,'frames; two bridges, both sides, multiple boarding positions, changing seeds, repeatability, no local Arakawa or tunnel birds');

