import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {buildLighting} from '../src/lighting.js';
// Exercise scheduling and real materials without claiming to render WebGL.
const captures=[];
class PMREMGenerator {
  fromScene(){return {texture:new THREE.Texture(),dispose(){}};}
  dispose(){}
}
class CubeCamera {
  position=new THREE.Vector3();
  constructor(_near,_far,target){this.target=target;}
  update(renderer,scene){
    captures.push({pos:this.position.clone(),trainVisible:scene.getObjectByName('test train').visible,
      shadows:renderer.shadowMap.enabled});
  }
}
const T={...THREE,PMREMGenerator,CubeCamera};
const scene=new T.Scene(),renderer={shadowMap:{},extensions:{has:()=>true},
  capabilities:{maxTextureSize:3072},getRenderTarget(){}};
const light=buildLighting(T,scene,renderer);
const root=new T.Group();root.name='test train';root.userData={cars:8};root.position.x=-7.15;scene.add(root);
const make=(material)=>new T.Mesh(new T.BoxGeometry(),material);
const glass=make(new T.MeshStandardMaterial({name:'train:glass',opacity:.5,transparent:true,roughness:.08}));
const tint=make(new T.MeshBasicMaterial({name:'train:cabGlass',opacity:.07,transparent:true}));
root.add(glass,tint);
light.bindTrain(root);
const camera=new T.PerspectiveCamera();camera.position.set(-7.15,1.53,12);
light.updateTrainReflections(camera,0,0);
assert.equal(captures.length,1);assert.equal(captures[0].pos.z,12);
assert.equal(captures[0].trainVisible,false);assert.equal(captures[0].shadows,false);
assert.ok(root.visible&&renderer.shadowMap.enabled&&glass.material.envMap);
camera.position.z=16;light.updateTrainReflections(camera,30,0);assert.equal(captures.length,1);
light.updateTrainReflections(camera,200,0);assert.equal(captures.at(-1).pos.z,16);
light.updateTrainReflections(camera,201,1);assert.equal(captures.length,3);
const shader={uniforms:{},fragmentShader:'#include <aomap_fragment>'};glass.material.onBeforeCompile(shader);
light.setClearTrainGlass(true);light.updateTrainReflections(camera,2000,1);
assert.equal(captures.length,3);assert.equal(shader.uniforms.clearTrainGlass.value,1);
assert.equal(tint.material.opacity,.025);assert.match(shader.fragmentShader,/reflectedLight\.indirectSpecular = vec3\(0\.\)/);
light.setClearTrainGlass(false);light.updateTrainReflections(camera,3000,1);
assert.equal(captures.length,4);assert.equal(shader.uniforms.clearTrainGlass.value,0);
assert.equal(tint.material.opacity,.07);light.dispose();
console.log('PASS moving reflection capture, throttling, tunnel transition, clear-window toggle and visibility restoration (renderer mocked)');
