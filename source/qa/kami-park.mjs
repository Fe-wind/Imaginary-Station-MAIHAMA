import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {createRequire} from 'node:module';
import {buildPark} from '../src/kami-park.js';

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const s=new T.Scene(),park=buildPark(T,s);
const {root,floor,solid,location,update}=park;
const z0=-2040, base=-11.64;
assert.equal(root.visible,false);root.visible=true;
for(let i=-5;i<=5;i++){
  assert.equal(solid(-28,z0+i),false);
  assert.equal(floor(-28,z0+i),base);
}
let samples=0;
function route(name,places){
  for(let i=1;i<places.length;i++){
    const [d,u]=places[i-1],[end,side]=places[i],count=Math.ceil(Math.hypot(end-d,side-u)*8);
    let last=floor(-d,z0-u);
    for(let j=0;j<=count;j++){
      const x=-d+(d-end)*j/count,z=z0-u+(u-side)*j/count,y=floor(x,z);
      assert.ok(!solid(x,z),name+' blocked at '+x+', '+z);
      assert.ok(Number.isFinite(y)&&Math.abs(y-last)<.07,name+' vertical discontinuity at '+x+', '+z+': '+last+' → '+y);
      last=y;samples++;
    }
  }
}
for(const f of [-1,1])route('fountain bypass '+f,[[28,0],[42,0],[42,f*13],[78,f*13],[78,0],[92,0]]);
route('promenade · through pavilion · shore · west beach',[[92,0],[325,0],[491,0],[491,85],[680,85],[750,85]]);
route('gallery · both ends · return',[[287,0],[291,-22],[325,-22],[325,-5],[325,-36],[325,-22],[291,-22],[287,0]]);
route('wheel',[[153,0],[161,75],[165,109],[154,156],[116,165],[117,189],[117,202]]);
route('dome',[[185,0],[183,-79],[195,-119],[204,-104]]);
route('bird sanctuary',[[93,0],[100,-46],[126,-120],[148,-214],[188,-291],[286,-301],[387,-303],[437,-236],[490,-151]]);
for(const [d,u] of [[60,0],[145,199],[325,12],[267,-104],[244,-254],[348,-257],[310,-19.75],[509,0],[557,91],[760,85],[210,345],[400,-335],[28,5.2]]){
  assert.ok(solid(-d,z0-u),'missing collision at '+d+', '+u);
}
for(const [d,u,label] of [[41,0,'噴水'],[112,200,'大観覧車'],[180,0,'中央園路'],[325,-22,'ガラス展望室'],[208,-108,'水族園'],[318,-208,'鳥類園'],[491,0,'海辺'],[570,85,'橋'],[680,85,'西なぎさ']]){
  assert.ok(location(-d,z0-u).includes(label),label);
  for(const daylight of ['morning','noon','sunset','night'])update({x:-d,z:z0-u,daylight,elapsed:4.25});
}
assert.ok(Math.abs(floor(-325,z0+22)-base-8.6)<1e-6);
assert.ok(s.getObjectByName('高さ21mの八角形ドーム'));
s.updateMatrixWorld(true);
let instances=0;
root.traverse(o=>{
  if(o.isInstancedMesh){
    instances+=o.count;
    assert.ok(o.instanceMatrix.array.every(Number.isFinite),'invalid transform: '+o.parent.name);
  }
  if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),'invalid vertex: '+o.name);
});
console.log('PASS park: '+samples+' route samples, ascent/return, collision, 4 day parts, '+instances+' instances');
