import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {createRequire} from 'node:module';
import {buildPark} from '../src/kami-park.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const park=buildPark(T,new T.Scene()), Z=-2040;
let tested=0,missing=0,blocked=0;
for(let d=30;d<756;d+=7)for(let u=-325;u<339;u+=7){
  let x=-d,z=Z-u;
  if(park.solid(x,z))continue;
  tested++;
  const t=park.parkGuide(x,z);
  if(!t){missing++;continue;}
  // Inspect the whole recommended segment, not only the starting point.
  const dist=Math.hypot(t.x-x,t.z-z),n=Math.max(1,Math.ceil(dist/.075));
  let last=park.floor(x,z);
  for(let j=1;j<=n;j++){
    const xx=x+(t.x-x)*j/n,zz=z+(t.z-z)*j/n,h=park.floor(xx,zz);
    if(park.solid(xx,zz)||Math.abs(last-h)>.10){blocked++;break;}
    last=h;
  }
}
console.log('park guide coverage', {tested,missing,blocked});
assert.ok(tested>6800 && missing===0 && blocked===0);
