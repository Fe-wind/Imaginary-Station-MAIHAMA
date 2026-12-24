import assert from 'node:assert/strict';
import { createTuning, normalizeTuning, PANEL } from '../src/tuning.js';
import { buildSurfaceControls, buildVisualEffects } from '../src/visual-effects.js';
import * as T from '../vendor/three.module.js';
const schema=PANEL.flatMap(x=>x[1]);
assert.equal(schema.length,new Set(schema.map(x=>x[0])).size);
assert.equal(PANEL.length,5);
const scene=new T.Scene(), station=new T.Group(), m=new T.MeshStandardMaterial({roughness:.42,metalness:.12,color:0x765544});
m.name='tile';station.userData.stationSurface=true;scene.add(station);station.add(new T.Mesh(new T.BoxGeometry(),m));
const surface=buildSurfaceControls(T,scene);
const {id}=surface.atlas[0];
const memory=new Map();
const store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
let latest;
const c=createTuning(store,v=>{latest=v;surface.apply(v);},surface.atlas,v=>({...v,period:v.period||3}));
c.emit();assert.equal(m.roughness,.42);
c.change('weather',3);assert.ok(latest.rain>0&&latest.wet>0);
c.change('rain',0);assert.equal(latest.rain,0);
c.change('wet',0);assert.equal(m.roughness,.42);
c.change('roughStation',.25);assert.ok(Math.abs(m.roughness-.67)<1e-9);
c.changeMaterial(id,'roughness',.17);assert.equal(m.roughness,.17);
c.changeMaterial(id,'color','#00aaff');assert.equal(m.color.getHex(),0x00aaff);
c.capture();c.changeMaterial(id,'roughness',.87);assert.equal(m.roughness,.87);
for(let i=0;i<10;i++){
 c.compare();assert.equal(m.roughness,.17);assert.equal(latest.period,3);
 c.compare();assert.equal(m.roughness,.87);assert.equal(c.state().draft.materials[id].roughness,.87);
}
assert.equal(c.save('雨天'),true);
const reload=createTuning(store,()=>{},surface.atlas);assert.ok(reload.select('u:雨天'));
assert.equal(reload.state().draft.materials[id].roughness,.87);
c.resetMaterial(id);assert.ok(Math.abs(m.roughness-.67)<1e-9);
const backup=reload.exportPreset();assert.equal(c.importPreset(backup),true);assert.equal(m.roughness,.87);
assert.equal(c.importPreset('{"schema":"maihama-studio","version":2,"tuning":{"rain":1}}'),false);
assert.equal(c.importPreset('{"schema":"maihama-studio","version":1,"tuning":{"notReal":1}}'),false);
assert.equal(normalizeTuning({walk:99}).walk,4);
assert.equal(normalizeTuning({sunTint:'url(invalid)'}).sunTint,'#ffffff');
assert.equal(createTuning({setItem(){throw Error('blocked');}},()=>{}).save('雨'),false);
const rain=buildVisualEffects(T,scene),camera=new T.PerspectiveCamera();
rain.update(camera,.016,{rain:.5,fall:10,wind:2},false);
const lines=scene.getObjectByName('天候 / 雨');assert.ok(lines.visible);assert.equal(lines.geometry.drawRange.count,960);
assert.ok(lines.geometry.attributes.position.array.slice(0,960*3).every(Number.isFinite));
rain.update(camera,.016,{rain:1,fall:10,wind:2},true);assert.equal(lines.visible,false);
console.log('PASS studio: all categories, material overrides, zero-rain override, A/B non-destructive, local storage, JSON round trip, bounded rain');

// Park water is included in the shared colour and wave controls, while an
// individual material override takes precedence and survives comparison.
const lakeScene=new T.Scene(), lake=new T.MeshStandardMaterial({name:'鳥類園・静かな池',normalMap:new T.DataTexture(new Uint8Array([128,128,255,255]),1,1)});
lake.normalScale.set(.72,.72);lakeScene.add(new T.Mesh(new T.PlaneGeometry(),lake));
const lakeControls=buildSurfaceControls(T,lakeScene), defaults=normalizeTuning({});
lakeControls.apply({...defaults,waterTint:'#aabbcc',waterRough:0});assert.equal(lake.color.getHex(),0xaabbcc);assert.equal(lake.normalScale.x,0);
lakeControls.apply({...defaults,waterRough:2});assert.equal(lake.normalScale.x,1.44);
lakeControls.apply({...defaults,waterRough:0,materials:{[lakeControls.atlas[0].id]:{normalScale:.5}}});assert.equal(lake.normalScale.x,.36);
console.log('PASS park water studio colour and wave strength; individual override preserved');
