import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {createRequire} from 'node:module';
import {buildPark} from '../src/kami-park.js';

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const s=new T.Scene(),park=buildPark(T,s);
const {root,floor,solid,location,parkGuide,update}=park;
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

// Follow the actual directions from both sides of each barrier, not just a
// hand-authored path. The station arrow must never point through a wall.
function followStation(d,u){
  let x=-d,z=z0-u;
  for(let step=0;step<6000;step++){
    if(x>=-28)return;
    const next=parkGuide(x,z);
    assert.ok(next,'no route at '+[d,u,x,z]);
    const dx=next.x-x,dz=next.z-z,dist=Math.hypot(dx,dz);
    assert.ok(dist>1e-5,'station arrow stalled at '+[x,z]);
    const move=Math.min(.24,dist);
    const X=x+dx*move/dist,Z=z+dz*move/dist;
    assert.ok(!solid(X,Z),'station arrow crosses obstacle at '+[d,u,X,Z]);
    assert.ok(Math.abs(floor(X,Z)-floor(x,z))<.15,'station arrow crosses floor edge');
    x=X;z=Z;
  }
  assert.fail('station route never arrived '+[d,u,x,z]);
}
for(const p of [[90,0],[46,13],[46,-13],[325,-5],[325,-36],[680,0],[680,140],[557,85],
 [491,-100],[117,202],[204,-104],[188,-291],[387,-303],[490,-151],
 [152,283],[239,276],[305,242],[388,194],[461,121],[491,308],[491,-305]])followStation(...p);
console.log('PASS station return directions from 21 locations, including both gallery ends, beach and bird sanctuary');
for(const p of [[30,-87],[30,-17],[30,291],[30,333],[37,-262],[51,-66],[58,-73],[65,-87],[65,-80],[65,-73],[65,333],[296,-325],[317,-31]])followStation(...p);
console.log('PASS station return directions from 13 previously unserved locations');

route('observation window spur',[[213,-209],[228,-205],[244,-205],[247,-215]]);
assert.equal(location(-247,z0+215),'鳥類園・池の観察窓');
const birds=root.children.filter(o=>o.name.startsWith('観察窓・水鳥'));
const visible=(daylight,elapsed=10,x=-247,z=z0+214)=>{
  update({x,z,daylight,elapsed});return birds.filter(b=>b.visible);
};
let previous;
for(const [day,count] of [['morning',5],['noon',2],['sunset',7],['night',0]]){
  const group=visible(day);
  assert.equal(group.length,count);
  if(!count)continue;
  const first=group[0], p=first.position.clone(), wings=first.children.filter(c=>c.isGroup);
  assert.ok(wings.every(w=>w.visible===(day==='sunset')));
  assert.ok(day==='sunset'?p.y>2:p.y<.2);
  visible(day,15);assert.ok(p.distanceTo(first.position)>.1);
  if(previous)assert.notEqual(group.length,previous);previous=group.length;
}
assert.equal(visible('sunset',10,-491,z0).length,0);
followStation(247,-215);
console.log('PASS accessible observation window, time-specific birds, no night/distant draw and way back');

// From the same actual opening, quantify projected size and use opaque
// geometry raycasts against the screen and near-shore reeds. Sample 5 s
// with the FPS height and with the TPS camera backed up and raised.
root.updateMatrixWorld(true);
const screens=s.getObjectByName('ふたつの池と観察窓・蓮池').children;
for(const [view,eye,look] of [
  ['FPS',[-247,base+1.62,z0+215],[-247,base+1.39,z0+235]],
  ['TPS',[-247,base+2.12,z0+212.55],[-247,base+1.32,z0+217.65]]
]){
  const cam=new T.PerspectiveCamera(65,16/9,.095,780);cam.position.set(...eye);cam.lookAt(...look);cam.updateMatrixWorld(true);
  for(const mode of ['morning','sunset']){
    let hits=0,max=0;
    for(let i=0;i<=12;i++){
      const birds=visible(mode,i*5/12,-247,z0+215);root.updateMatrixWorld(true);
      for(const b of birds){
        const body=b.getObjectByName('胴');
        const pts=[[-.20,.08,0],[.2,.08,0],[0,.08,-.23],[0,.08,.23]].map(v=>b.localToWorld(new T.Vector3(...v)));
        const px=pts.map(p=>p.clone().project(cam));
        const width=(Math.max(...px.map(p=>p.x))-Math.min(...px.map(p=>p.x)))*640;
        const height=(Math.max(...px.map(p=>p.y))-Math.min(...px.map(p=>p.y)))*360;
        const clear=pts.filter((p,j)=>{
          if(Math.abs(px[j].x)>1||Math.abs(px[j].y)>1)return false;
          const delta=p.clone().sub(cam.position),dist=delta.length();
          const ray=new T.Raycaster(cam.position,delta.normalize(),.095,dist-.04);
          return !ray.intersectObjects(screens,false).length;
        }).length;
        assert.ok(body);
        if(clear>=2){hits++;max=Math.max(max,width,height);}
      }
    }
    console.log(view,mode,'visible samples',hits,'body pixels at 1280x720',max.toFixed(1));
    assert.ok(hits>=20 && max>=(mode==='morning'?(view==='FPS'?12:10):7),view+' '+mode+' sightline');
  }
}

// The wetlands have their own animated, seamless normal field; no fixed
// daytime bird props are rendered during the night.
const pondMeshes=[];root.traverse(o=>{if(o.isInstancedMesh&&o.material.name==='鳥類園・静かな池')pondMeshes.push(o);});
assert.equal(pondMeshes.length,1);assert.equal(pondMeshes[0].count,3);
const pondMaterial=pondMeshes[0].material, ripple=pondMaterial.normalMap;
assert.ok(ripple?.isDataTexture);assert.equal(ripple.wrapS,T.RepeatWrapping);assert.equal(ripple.wrapT,T.RepeatWrapping);
assert.ok(ripple.generateMipmaps);assert.ok(ripple.image.data.every(Number.isFinite));
update({x:-247,z:z0+214,daylight:'morning',elapsed:10});const rippleBefore=ripple.offset.clone();
update({x:-247,z:z0+214,daylight:'morning',elapsed:40});assert.ok(rippleBefore.distanceTo(ripple.offset)>.1);
const quietOffset=ripple.offset.clone();
update({x:-247,z:z0+214,daylight:'morning',elapsed:55,waterSpeed:0});
assert.equal(quietOffset.distanceTo(ripple.offset),0);
update({x:-247,z:z0+214,daylight:'morning',elapsed:55,waterSpeed:3});
assert.equal(quietOffset.distanceTo(ripple.offset),0);update({x:-750,z:z0-320,daylight:'night',elapsed:80});
assert.equal(quietOffset.distanceTo(ripple.offset),0);assert.equal(visible('night').length,0);
console.log('PASS separate wetland water, animated normal field, three ponds, night bird visibility');

// Avenue trees have tapered segmented trunks, root collars and a separate
// tunable bark material, with additional small crown clusters.
const barkMeshes=[],crownMeshes=[];
root.traverse(o=>{
  if(o.isInstancedMesh&&o.material.name==='並木の樹皮')barkMeshes.push(o);
  if(o.isInstancedMesh&&o.material.name==='常緑樹・芝生'&&o.geometry.type==='IcosahedronGeometry'&&o.geometry.parameters.detail===2)crownMeshes.push(o);
});
assert.ok(barkMeshes.length>=2&&crownMeshes.length>=2);
assert.ok(barkMeshes.reduce((n,o)=>n+o.count,0)>600);
assert.ok(crownMeshes.reduce((n,o)=>n+o.count,0)>900);
assert.ok(crownMeshes.every(o=>o.geometry.attributes.normal.array.every(Number.isFinite)));
console.log('PASS segmented trunks, separate bark material and varied high-detail canopy clusters');
