import {createTuning, mountTuning, DEFAULT_TUNING} from './tuning.js';
import {buildSurfaceControls, buildVisualEffects} from './visual-effects.js';
import {STATION_NAMES as N} from './station-names.js';
import * as THREE from '../vendor/three.module.js';
import {buildStation} from './station.js';
import {buildSchool} from './school.js';
import {buildTrains} from './trains.js';
import {buildLighting} from './lighting.js';
import {createRideAudio} from './ride-audio.js';
import {createStationAudio} from './station-audio.js';
import {serviceFrame,advanceRideElapsed,RIDE_DOOR_Z,RIDE_END,SCALE,DEPART,KASAI_Z,EXPRESS_END} from './ride.js';
import {buildAvatar} from './avatar.js';
import {buildTunnel} from './tunnel.js';
import {buildRideScenery} from './ride-scenery.js';
import {buildExpressScenery} from './express-scenery.js';
import {buildPark} from './kami-park.js';
import {buildSeabirds} from './seabirds.js';
import {localArrivalAfter,localBoardTime,TOKYO_ARRIVAL} from './services.js';
import {EYE,FLOOR,TRAIN_X,DECK_EDGE,BODY_EDGE,nearestDoor,contact,coach} from './contact.js';

const $=id=>document.getElementById(id);
const canvas=$('world');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(65,1,.095,780);
cam.rotation.order='YXZ';
let renderer, station, trains, light, route, avatar, tunnel, expressScenery, park, seabirds;
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFShadowMap;
 scene.background=new THREE.Color(0xc8bfe1);
 station=buildStation(THREE,scene);
 buildSchool(THREE,scene);
 light=buildLighting(THREE,scene,renderer);
 light?.bakePlatform?.();
 trains=buildTrains(THREE,scene);
 route=buildRideScenery(THREE,scene);
 route.root.position.z=555*(SCALE-1);route.root.scale.z=SCALE;
 for(const o of route.root.children){if(o.name.includes('水面'))o.material.fog=true;}
 expressScenery=buildExpressScenery(THREE,scene);
 park=buildPark(THREE,scene);
 seabirds=buildSeabirds(THREE,scene);
 tunnel=buildTunnel(THREE,scene);avatar=buildAvatar(THREE,scene);
 scene.children.filter(o=>o.userData.train).forEach(o=>light?.bindTrain?.(o));
} catch(e){
 $('load').textContent='3D描画を開始できませんでした。WebGL 2 が有効な最新ブラウザで開いてください。';
 console.error(e);
 throw e;
}

station.root.userData.stationSurface=true;
const tuneSurface=buildSurfaceControls(THREE,scene);
const weather=buildVisualEffects(THREE,scene);
let studio=DEFAULT_TUNING, applyResolution=true;
let riverOffset=0, estuaryOffset=0, previousWaveRate=1;
const periods=['morning','noon','sunset','night'];
let effectiveDay='sunset';
function day(){return periods[studio.period-1]??daylight;}
function refreshDayButtons(){
 for(const b of document.querySelectorAll('[data-day]'))b.setAttribute('aria-pressed',String(b.dataset.day===effectiveDay));
}
function drawSize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?.72:1.65)*studio.resolution);
 renderer.setSize(innerWidth,innerHeight,false);
}
function applyStudio(v){
 const resized=studio.resolution!==v.resolution;
 if(previousWaveRate!==v.waterSpeed){
  const z=shot?.p[2]??pos.z;
  riverOffset+=(-(z-route.root.position.z)/SCALE-680)/31.25*(previousWaveRate-v.waterSpeed);
  estuaryOffset+=((ride?.distance??kasaiTrain?.distance??-z)-3453)/22.5*(previousWaveRate-v.waterSpeed);
  previousWaveRate=v.waterSpeed;
 }
 studio=v;
 effectiveDay=day();
 light.setStudio(v,effectiveDay);
 refreshDayButtons();
 refreshPerspective();
 tunnel.setLampScale(v.tunnelLamps);
 tuneSurface.apply(v);
 cam.near=v.near;cam.far=v.drawDistance;cam.updateProjectionMatrix();
 renderer.toneMapping=[THREE.ACESFilmicToneMapping,THREE.NeutralToneMapping,THREE.ReinhardToneMapping,THREE.AgXToneMapping][v.tone];
 renderer.shadowMap.enabled=!v.shadows;
 if(resized)applyResolution=true;
 applyGlass();
 dirty=true;
}
const keys=new Set();
const stationAudio=createStationAudio();
const pos=new THREE.Vector3(-3.25,EYE,-14);
let yaw=-.075,pitch=-.05,time=0,active=false,paused=false,low=coarse,bob=!reduced,motion=0,walkPhase=0,shot=null,clean=false,dirty=true;
let footY=0,kasai=false,kasaiTrain=null,support=0,returningToTrain=false;
let sprint=false,lift=0,jumpVelocity=0,rideSpeed=1;
const access=expressScenery.walk;
function kamiSurface(x,z,base){
 if(x>=access.street)return access.surface(x,z,base);
 if(park.solid(x,z))return null;
 const height=park.floor(x,z);
 return Math.abs(height-base)<.15?height:null;
}
function kamiZone(){
 if(pos.x<access.street)return 'park';
 if(!support)return 'kasaiPlatform';
 if(pos.x<=access.footX)return 'kasaiPlaza';
 if(pos.x<access.exitX)return 'kasaiExitStairs';
 if(Math.abs(pos.z-KASAI_Z)>access.footZ)return 'kasaiStairs';
 return 'kasaiConcourse';
}
// Relative bearings keep the direction understandable after alighting at
// either end of the platform, and when turning around to find the station.
function bearing(x,z){
 const dx=x-pos.x,dz=z-pos.z;
 const across=dx*Math.cos(yaw)-dz*Math.sin(yaw);
 const forward=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
 return Math.atan2(across,forward);
}
function toward(x,z){
 return '↑↗→↘↓↙←↖'[(Math.round(bearing(x,z)*4/Math.PI)+8)%8];
}
function kamiGuide(){
 const d=pos.z-KASAI_Z,a=Math.abs(d),side=d<0?-1:1;
 const dir=(x,offset)=>toward(x,KASAI_Z+offset);
 const back=returningToTrain;
 const mouth=side*(access.topZ+1.15);
 const stairX=side<0?-.48:0;
 switch(kamiZone()){
 case 'kasaiPlatform':{
   // Align in the open cross-aisle between the stair rail and the first
   // column. A direct diagonal to a distant door would cross a stairwell.
   if(back&&pos.x< -3.75&&openDoor(pos.z)!==null)
     return '2番線  ·  '+dir(-6.1,d)+' 開いたドアから乗車';
   if(back&&pos.x< -2.65){
     const door=nearestDoor(d+60,2.8);
     const aim=door===null?[-3.35,side*76]:Math.abs(door-60-d)>.36?[Math.min(pos.x,-4.43),door-60]:[-6.1,door-60];
     return '2番線  ·  '+dir(...aim)+' 停車中の乗車口';
   }
   const aisle=Math.sign(pos.x||-1)*3.25;
   const aligned=Math.abs(pos.x-stairX)<.68;
   const atMouth=a>=access.topZ+.34&&a<=access.topZ+1.55;
   const aim=back?(atMouth||a>=access.topZ&&aligned?[-3.25,mouth]:[aisle,mouth])
     :a>=access.topZ&&a<access.topZ+2&&aligned?[stairX,side*access.footZ]
     :atMouth?[stairX,mouth]:[aisle,mouth];
   return '3F ホーム  ·  '+dir(...aim)+(back?' 2番線':' 出口階段');
 }
 case 'kasaiStairs':return back?dir(stairX,mouth)+' 3F ホームへ':dir(stairX,side*15)+' 2F 改札へ';
 case 'kasaiConcourse':{
   // Approach the centre lane straight on. If already through a side
   // lane, point along it until the walker is clear of both barriers.
   const gate=back?pos.x< -4.8:pos.x> -7.2;
   let aim;
   if(gate){
     const lane=a<.68?0:side*(1.49+1.34*clamp(Math.round((a-1.49)/1.34),0,2));
     const crossing=pos.x>=-7.2&&pos.x<=-4.8;
     aim=crossing||Math.abs(d-lane)<.23?[back?-3.55:-8,lane]:[back?-7.7:-4.25,0];
   }else if(back)aim=a<1.5?[stairX,side*3]:[stairX,side*18];
   else aim=a>1.64?[-10.74,0]:[-14,0];
   return '2F  ·  '+dir(...aim)+(gate?' 改札口':back?' ホーム階段':' 臨海公園口');
 }
 case 'kasaiExitStairs':return back?dir(-10,d)+' 2F 改札へ':dir(-27,d)+' 1F 臨海公園へ';
 case 'kasaiPlaza':return '1F 駅前  ·  '+(back?dir(-24.3,d)+' 改札へ':dir(-38,0)+' 臨海公園');
 default:{
   const next=park.parkGuide(pos.x,pos.z);
   return park.location(pos.x,pos.z)+(next?'  ·  駅への道':'  ·  園路の案内板を確認');
 }
 }
}
let third=false, daylight='sunset',track2Offset=0;
let ride=null, rideElapsed=0, rideText="", audio=null, rideMuted=false;
let birdSerial=0, previousBirdSeed;
function nextBirdSeed(){
 birdSerial=(birdSerial+1)>>>0;
 let random;
 try{random=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];}
 catch{random=Math.floor(Math.random()*0x100000000);}
 let seed=(random^Math.imul(birdSerial,0x9e3779b1))>>>0;
 if(seed===previousBirdSeed)seed=(seed+1)>>>0;
 previousBirdSeed=seed;return seed;
}
let last=performance.now(),fps=0,frames=0,stamp=last;
const points={
 stairs:{p:[-.57,1.65,-30.38],look:[-.35,-.13,-25],label:'階段上から'},
 school:{p:[-4.35,EYE,-116],look:[-109,6.6,-96],label:'舞浜南高校の遠景',fov:43},
 depth:{p:[-3.56,1.65,8.5],look:[-1.2,1.83,-83],label:'屋根下の奥行き'},
 tokyoEnd:{p:[4.15,1.65,-144.4],look:[7.25,1.2,-181],label:'東京方の端 · 1番線',track:0,lead:24},
 sogaEnd:{p:[-4.15,1.65,144.4],look:[-7.25,1.2,181],label:'蘇我方の端 · 2番線',track:1,lead:24},
 approach:{p:[-3.65,1.65,-25],look:[-6.4,1.32,-17],label:'2番線 · 停車位置付近',t:12,track:1},
 door:{p:[4.15,1.65,9.65],look:[5.95,1.42,7.67],label:'1番線 · 停車ドア脇',t:66,track:0}
};
function quality(){drawSize();applyResolution=false;cam.aspect=innerWidth/Math.max(1,innerHeight);cam.fov=viewFov();cam.updateProjectionMatrix();renderer.shadowMap.enabled=!studio.shadows;light?.setQuality?.(low);$('quality').setAttribute('aria-pressed',String(low));dirty=true;}
addEventListener('resize',quality);quality();
function later(){if(document.pointerLockElement===canvas)document.exitPointerLock?.();}
function viewThird(){return studio.viewMode?studio.viewMode===2:third;}
function refreshPerspective(){const value=viewThird();$('perspective').setAttribute('aria-pressed',String(value));$('perspective').textContent=value?'FPS（一人称）':'TPS（三人称）';}
function setPerspective(v){if(studio.viewMode){tuning.change('viewMode',v?2:1);return;}third=!!v;refreshPerspective();dirty=true;}
$('perspective').onclick=()=>setPerspective(!viewThird());
const speeds=document.querySelectorAll('[data-ride-speed]');
for(const button of speeds)button.onclick=()=>{
 rideSpeed=Number(button.dataset.rideSpeed);
 for(const b of speeds)b.setAttribute('aria-pressed',String(b===button));
 rideUI();
};
for(const b of document.querySelectorAll('[data-day]'))b.onclick=()=>{if(studio.period){tuning.change('period',periods.indexOf(b.dataset.day)+1);return;}daylight=b.dataset.day;light.setTimeOfDay(effectiveDay=day());refreshDayButtons();dirty=true;};
function showPanel(v){$('panel').hidden=!v||clean;$('open').setAttribute('aria-expanded',String(v&&!clean));if(v){keys.clear();later();}}
function updateHUD(){document.body.classList.toggle("riding",!!ride);document.body.classList.toggle('clean',clean);$('intro').hidden=active||clean;$('nav').hidden=!active||clean||!!ride;$('pad').hidden=!active||clean;$('viewmenu').hidden=!active||!shot||clean;$('walk').hidden=!shot;$('loc').textContent=shot?.label??'';if(clean)showPanel(false);}
function viewFov(){return clamp((shot?.fov??(cam.aspect<.72?74:65))+studio.fov,32,110);}
function updateFov(){const v=viewFov();if(v!==cam.fov){cam.fov=v;cam.updateProjectionMatrix();}}
function leaveShot(){shot=null;dirty=true;updateHUD();}
function startFromShot(){
 if(!shot)return;
 const [x,,z]=shot.p;
 const dx=shot.look[0]-x,dz=shot.look[2]-z;
 if(!blocker(x,z)){pos.set(x,EYE,z);yaw=Math.atan2(-dx,-dz);pitch=clamp(Math.atan2(shot.look[1]-EYE,Math.hypot(dx,dz)),-1.25,1.25);}
 leaveShot();
}
function nextTrain(track,lead){
 if(track===undefined)return Math.min(nextTrain(0,lead),nextTrain(1,lead));
 const shift=track===1?track2Offset:0;
 return trains.next(time+shift,track,lead)-shift;
}
function jump(id){if(ride||kasai)return false;const p=points[id];if(!p)return false;land();shot=p;if(typeof p.t==='number')time=p.t-(p.track===1?track2Offset:0);else if(p.track!==undefined)time=nextTrain(p.track,p.lead);keys.clear();showPanel(false);updateHUD();dirty=true;return true;}
function activate(){stationAudio.unlock();active=true;updateHUD();if(!coarse)canvas.focus({preventScroll:true});dirty=true;}
function togglePause(){paused=!paused;$('pause').textContent=paused?'運行を再開':'運行を停止';$('pause').setAttribute('aria-pressed',String(paused));dirty=true;}
$('start').onclick=activate;$('open').onclick=()=>showPanel($('panel').hidden);
Object.keys(points).forEach(id=>$(id).onclick=()=>{if(!active)activate();jump(id);});
$('walk').onclick=leaveShot;
function trainAvailable(d){return d.canCross;}
function openDoor(z,max){
 if(kasai)return !support&&kasaiTrain?nearestDoor(z-(KASAI_Z-60),max):null;
 const train=trains.roots[1];
 return Math.abs(train.position.z-60)<=.045&&trainAvailable(train.userData)?nearestDoor(z,max):null;
}
function rideUI(){
 const arrow=$('parkBearing');
 const next=kasai&&!ride&&kamiZone()==='park'?park.parkGuide(pos.x,pos.z):null;
 arrow.hidden=!next;
 if(next)arrow.style.transform='rotate('+bearing(next.x,next.z).toFixed(3)+'rad)';
 const can=!ride&&!shot&&active&&!clean&&pos.x<-3.75&&openDoor(pos.z,.78)!==null;
 const arrived=ride?.phase==='arrived';
 document.body.classList.toggle('arrived',arrived);
 $('pad').hidden=!active||clean;
 $('rideControls').hidden=!can&&!ride;
 $('rideKeys').hidden=true;
 const express=ride?.service==='express';
 const atKasai=kasai||ride?.station==='kasai';
 const n=atKasai?N.kasai:N.maihama;
 const names=[n.ja,n.en.toUpperCase(),n.code];
 for(const [i,key] of ['stationName','stationLatin','stationNumber'].entries())
   if($(key).textContent!==names[i])$(key).textContent=names[i];
 $('kasaiReturn').hidden=!kasai||!!ride;
 $('nav').hidden=!active||clean||!!ride||kasai||(coarse&&can);
 $('localSkip').disabled=!!ride||kasai;$('next').disabled=!!ride||kasai;
 const scheduled=trains.roots[1].userData.service;
 $('rideView').disabled=!!ride||kasai||scheduled==='pass';
 $('frontDoor').disabled=$('rideView').disabled;
 const label=ride?(
   ride.doorState==='closing'?'ドアが閉まります':
   ride.phase==='arrived'?(express?N.maihama.ja+' JE '+N.maihama.code:N.kasai.ja+' JE '+N.kasai.code)+' · 歩いて降りる':
   ride.phase==='dark'?'':ride.phase==='arakawa'?'荒川放水路を横断中':
   ride.phase==='kasaiPass'?N.kasai.ja+'を通過':express?'京葉線 急行 東京行 · 次は 新木場':'武蔵野線 各駅停車 東京行 · 次は '+N.kasai.ja
 ):(kasai?kamiGuide():can?'開いたドアに向かって歩くと乗車':'');
 if(kasai&&!ride)$('rideControls').hidden=false;
 const fast=ride&&ride.phase!=='boarding'&&!ride.station&&!paused&&rideSpeed>1;
 const status=fast?(label?label+' · ':'')+rideSpeed+'倍速':label;
 if(status!==rideText){rideText=status;$('rideStatus').textContent=status;}
 // The tunnel's intentionally blank status must not leave a floating control.
 if(ride&&!status) $('rideControls').hidden=true;
 
}
function standAtDoor(doorZ=RIDE_DOOR_Z){
 land();shot=null;pos.set(-4.75,EYE,doorZ);footY=0;yaw=Math.PI/2;pitch=-.05;
}
function showRideDoor(doorZ){
 if(!active)activate();
 if(ride||kasai)return;
 const train=trains.roots[1].userData;
 if(train.service==='pass')return;
 standAtDoor(doorZ);
 const boardTime=train.service==='local'?localBoardTime(time+track2Offset):TOKYO_ARRIVAL+3.1;
 track2Offset=boardTime-time;
 stationAudio.unlock();
 if(!audio)audio=createRideAudio();
 if(paused)togglePause();
 keys.clear();showPanel(false);updateHUD();dirty=true;render(0,false);
}
$('rideView').onclick=()=>showRideDoor(RIDE_DOOR_Z);
$('frontDoor').onclick=()=>showRideDoor(-17.2);
$('localSkip').onclick=()=>{
 if(ride||kasai)return;
 if(!active)activate();
 standAtDoor();pos.x=-3.65;
 const stop=localArrivalAfter(time+track2Offset,12);
 track2Offset=stop-time;
 if(paused)togglePause();
 keys.clear();showPanel(false);stationAudio.unlock();updateHUD();dirty=true;render(0,false);
};
$('kasaiReturn').onclick=()=>{
 if(!kasai)return;
 kasai=false;kasaiTrain=null;support=0;returningToTrain=false;ride=null;audio?.stop();audio=null;
 // Manual demo reset is explicit; never teleport a local passenger on arrival.
 land();pos.set(-3.25,EYE,-14);footY=0;yaw=-.075;pitch=-.05;
 track2Offset=localArrivalAfter(time+track2Offset,12)-time;
 keys.clear();leaveShot();render(0,false);
};
function beginRide(z){
 const root=trains.roots[1].userData;
 if(kasai){
  rideElapsed=RIDE_END;
  ride={...kasaiTrain,doorZ:z};
 }else{
  rideElapsed=DEPART-(root.closeIn??DEPART);
  const service=root.service;
  ride={...serviceFrame(rideElapsed,z,service),doorZ:z,cycle:root.cycle,birdSeed:nextBirdSeed()};
 }
 if(!audio)audio=createRideAudio();
 updateHUD();dirty=true;
}
function leaveRide(){
 if(ride?.station==='kasai'){kasai=true;kasaiTrain=ride;support=0;returningToTrain=false;}
 if(ride?.station==='maihama'){
   // The express just returned at its stop pose. Keep it there for an
   // ordinary dwell, then one through train still precedes the first local.
   track2Offset=TOKYO_ARRIVAL+3.1-time;
 }
 ride=null;audio?.stop();audio=null;
 updateHUD();dirty=true;
}
function toggleMute(){
 rideMuted=!rideMuted;
 $('sound').textContent=rideMuted?'音を出す':'音を消す';
 $('sound').setAttribute('aria-pressed',String(rideMuted));
 if(!rideMuted)stationAudio.unlock();
}
$('sound').onclick=toggleMute;

$('pause').onclick=togglePause;
$('next').onclick=()=>{if(ride||kasai)return;time=nextTrain(shot?.track,shot?.lead);if(paused)togglePause();showPanel(false);canvas.focus({preventScroll:true});dirty=true;};
function quietView(v){
 if(!active)activate();
 clean=v; $('restore').hidden=!v; $('quiet').setAttribute('aria-pressed',String(v)); updateHUD();
}
$('quiet').onclick=()=>quietView(true);
$('restore').onclick=()=>quietView(false);
let photoTimer;
$('photo').onclick=()=>{
 if(!active)activate();
 showPanel(false);
 const notice=$('photoStatus');
 const message=text=>{
  clearTimeout(photoTimer);notice.textContent=text;notice.hidden=false;
  photoTimer=setTimeout(()=>notice.hidden=true,2600);
 };
 try{
  dirty=true;render(0,false);
  canvas.toBlob(blob=>{
   if(!blob){message('画像を書き出せませんでした');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='maihama-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';
   a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
   message('撮影しました');
  },'image/png');
 }catch{message('画像を書き出せませんでした');}
};
const glassKey='maihama.clearTrainGlass';
let clearTrainGlass=true;
// Standalone file URLs may not allow storage. Only an explicit setting
// overrides the high-transmission default; the switch always works in memory.
try{clearTrainGlass=localStorage.getItem(glassKey)!=='false';}catch{}
function applyGlass(){
 light.setClearTrainGlass(studio.clearGlass?studio.clearGlass===1:clearTrainGlass);
 const effective=studio.clearGlass?studio.clearGlass===1:clearTrainGlass;
 $('clearTrainGlass').setAttribute('aria-pressed',String(effective));
 $('clearTrainGlass').textContent=effective?'窓：反射なし（高透過）':'窓：リアルタイム反射';
 dirty=true;
}
applyGlass();
$('clearTrainGlass').onclick=()=>{
 if(studio.clearGlass){tuning.change('clearGlass',studio.clearGlass===1?2:1);return;}
 clearTrainGlass=!clearTrainGlass;
 applyGlass();
 try{localStorage.setItem(glassKey,String(clearTrainGlass));}catch{}
};
$('quality').onclick=()=>{low=!low;quality();};
$('bob').onclick=()=>{bob=!bob;$('bob').setAttribute('aria-pressed',String(bob));dirty=true;};
$('bob').setAttribute('aria-pressed',String(bob));
const stationSolid=(x,z)=>{
 if(x>4.94||Math.abs(z)>144.4)return true;
 return (station.colliders??[]).some(o=>
  x>o.minX-.22&&x<o.maxX+.22&&z>o.minZ-.22&&z<o.maxZ+.22);
};
const kasaiSolid=access.platformSolid;
const blocker=(x,z)=>x < -4.94||(kasai?kasaiSolid(x,z):stationSolid(x,z));
function toggleSprint(){
 sprint=!sprint;
 $('sprint').setAttribute('aria-pressed',String(sprint));
 $('sprintStatus').hidden=!sprint;
}
// Vertical travel is local to the supporting floor. Keep every horizontal
// collision active, including closed doors, platform edges and stair rails.

function jumpLimit(){
 if(ride)return .18;
 // Reduce headroom smoothly near a train door, including a running approach.
 return support?.40:clamp(.18+(pos.x-DECK_EDGE-.30)*.28,.18,.40);
}
function jumpPlayer(){
 if(lift>0||jumpVelocity>0)return;
 if(shot)startFromShot();
 jumpVelocity=Math.sqrt(2*studio.gravity*jumpLimit()*studio.jump);
}
function land(){lift=jumpVelocity=0;pos.y=EYE+footY;}
function updateJump(dt){
 if(!lift&&!jumpVelocity)return;
 lift+=(jumpVelocity-studio.gravity*dt*.5)*dt;
 jumpVelocity-=studio.gravity*dt;
 const limit=jumpLimit();
 if(lift>limit){lift=limit;jumpVelocity=Math.min(0,jumpVelocity);}
 if(lift<=0&&jumpVelocity<=0)land();
 dirty=true;
}
function move(dt){
 const a=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const b=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const distance=(sprint?studio.run:studio.walk)*dt/Math.max(1,Math.hypot(a,b));
 const dx=(-Math.sin(yaw)*a+Math.cos(yaw)*b)*distance,dz=(-Math.cos(yaw)*a-Math.sin(yaw)*b)*distance;
 const beforeX=pos.x,beforeZ=pos.z;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
 const tryMove=(x,z)=>{
  const aboard=!!ride;
  const berth=ride?.station==='kasai'||kasai;
  const offset=ride?ride.z-60:kasai?KASAI_Z-60:0;
  if(kasai&&!aboard){
   const height=kamiSurface(x,z+offset,support);
   if(height===null)return;
   if(height!==0||support!==0){
    if(height===0&&kasaiSolid(x,z+offset))return;
    // Track intent across landings and ticket gates. A change of floor on
    // the park's own hills must not reverse the route back to the station.
    if(x<access.street)returningToTrain=true;
    else if(height!==support)returningToTrain=height>support;
    support=height;pos.x=x;pos.z=z+offset;return;
   }
  }
  const docked=aboard?((ride.station==='kasai'||Math.abs(ride.z-60)<.045)&&ride.canCross):
    kasai?!!kasaiTrain:Math.abs(trains.roots[1].position.z-60)<.045&&trainAvailable(trains.roots[1].userData);
  const area=contact(x,z,aboard,docked,berth?(x,z)=>kasaiSolid(x,z+offset):stationSolid);
  if(!area)return;
  pos.x=x;pos.z=z+offset;
  if(area==='cabin'&&!aboard)beginRide(nearestDoor(z));
  else if(area==='platform'&&aboard)leaveRide();
 };
 if(a||b)for(let i=0;i<steps;i++){
  tryMove(pos.x+dx/steps,pos.z-(ride?ride.z-60:kasai?KASAI_Z-60:0));
  tryMove(pos.x,pos.z-(ride?ride.z-60:kasai?KASAI_Z-60:0)+dz/steps);
 }
 // If the door closes while the player is midway over the gap, its
 // collision face resolves only the overlapping side. Never snap to a seat.
 if(!ride&&!support&&pos.x<DECK_EDGE+.23&&openDoor(pos.z)===null)pos.x=Math.min(DECK_EDGE+.23,pos.x+dt*3.4);
 if(ride&&!ride.canCross&&pos.x>TRAIN_X+1.118)pos.x=Math.max(TRAIN_X+1.118,pos.x-dt*3.4);
 const floorTarget=support||FLOOR*clamp((DECK_EDGE-pos.x)/(DECK_EDGE-BODY_EDGE),0,1);
 footY+=(floorTarget-footY)*Math.min(1,dt*studio.floorEase);
 updateJump(dt);pos.y=EYE+footY+lift;
 const moved=Math.hypot(pos.x-beforeX,pos.z-beforeZ)>.00001;
 motion=THREE.MathUtils.lerp(motion,bob&&moved&&!lift?1:0,Math.min(1,dt*11));
 walkPhase+=dt*(sprint?16:10)*studio.stride;
 return moved;
}
const handled=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(clean)quietView(false);showPanel(false);keys.clear();return;}
 if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('panel').hidden&&$('studio').open&&!e.target?.matches?.('input:not([type=range]), textarea, select, [contenteditable=true]')){e.preventDefault();tuning.compare();return;}
 // P closes the studio even after adjusting a non-text slider. Keep
 // text entry and native select shortcuts intact, and return keyboard
 // focus to the world so WASD immediately resumes walking.
 if(e.code==='KeyP'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.matches?.('input:not([type=range]), textarea, select, [contenteditable=true]')){
  e.preventDefault();const opening=$('panel').hidden;showPanel(opening);keys.clear();if(!opening)canvas.focus({preventScroll:true});return;
 }
 if(e.target?.matches?.('input, textarea, select, [contenteditable=true]'))return;
 if(!active||!$('panel').hidden)return;
 if($('panel').hidden&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  if(!e.repeat){if(e.code==='Space')jumpPlayer();else toggleSprint();}
  return;
 }
 if(!audio&&!ride&&!support&&handled.has(e.code)&&pos.x<-3.75)audio=createRideAudio();
 if(e.code==='KeyV'&&!e.repeat){setPerspective(!viewThird());e.preventDefault();return;}
 
 if(e.code==='KeyR'&&!ride&&!kasai){land();pos.set(-3.25,EYE,-14);footY=0;yaw=-.075;pitch=-.05;leaveShot();return;}
 if(handled.has(e.code)){if(shot)startFromShot();keys.add(e.code);e.preventDefault();}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
document.addEventListener('visibilitychange',()=>{keys.clear();last=performance.now();if(document.hidden)stationAudio.update({cues:[],paused:true});});
function look(dx,dy){if(shot)return;yaw-=dx*.0027*studio.sensitivity;const limit=studio.pitch===71.62?1.25:studio.pitch*Math.PI/180;pitch=clamp(pitch-dy*.0027*studio.sensitivity,-limit,limit);dirty=true;}
let swipe=null;
document.addEventListener('pointerlockchange',()=>{swipe=null;});
canvas.addEventListener('pointerdown',e=>{
 if(!active)return;
 if(!$('panel').hidden)showPanel(false);
 if(shot||document.pointerLockElement===canvas)return;
 const beginDrag=()=>{
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
   try {canvas.setPointerCapture?.(e.pointerId);} catch {}
 };
 if(e.pointerType==='mouse'&&canvas.requestPointerLock){
   swipe=null;
   try {canvas.requestPointerLock()?.catch?.(beginDrag);} catch {beginDrag();}
 } else beginDrag();
});
canvas.addEventListener('pointermove',e=>{if(document.pointerLockElement===canvas||swipe?.id!==e.pointerId)return;look(e.clientX-swipe.x,e.clientY-swipe.y);swipe.x=e.clientX;swipe.y=e.clientY;});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){const {movementX:x,movementY:y}=e;if(Math.abs(x)>300||Math.abs(y)>300)return;look(x,y);}});
for(const ev of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(ev,()=>swipe=null);
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{if(!audio&&!ride&&!support&&pos.x<-3.75)audio=createRideAudio();e.preventDefault();b.setPointerCapture(e.pointerId);if(shot)startFromShot();keys.add(b.dataset.key);};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>keys.delete(b.dataset.key));
});
// Pointerdown also works for a second thumb while holding a direction.
// Clicks with no pointer detail are keyboard/assistive activation.
for(const [id,action] of [['jump',jumpPlayer],['sprint',toggleSprint]]){
 const button=$(id);
 button.onpointerdown=e=>{if(e.button===0){e.preventDefault();action();}};
 button.onclick=e=>{if(!e?.detail)action();};
}
let status=['',''];
function applyStatus(data){
 if(!Array.isArray(data))return;
 for(let i=0;i<2;i++){const v=String(data[i]??'');if(v!==status[i])$('track'+(i+1)).textContent=v;status[i]=v;}
}
function render(dt,advance,elapsed=dt){
 if(applyResolution){applyResolution=false;drawSize();}
 // Move the supporting floor first. The player's world position inherits
 // only its displacement; input and view remain the same across the doorway.
 if(active&&!paused&&advance)time+=elapsed;
 applyStatus(trains.update(time,track2Offset));
 if(ride){
  const prevZ=ride.z;
  if(advance&&!paused){
   rideElapsed=advanceRideElapsed(rideElapsed,elapsed,ride.service,rideSpeed);
  }
  Object.assign(ride,serviceFrame(rideElapsed,ride.doorZ,ride.service));
  pos.z+=ride.z-prevZ;
  trains.setRidePose(ride.z,ride.door,ride.service);
  const a=serviceFrame(rideElapsed+.025,ride.doorZ,ride.service),b=serviceFrame(rideElapsed-.025,ride.doorZ,ride.service);
  const speed=Math.abs((a.distance??a.z)-(b.distance??b.z))*20;
  audio?.update(ride.phase,speed,rideMuted);
 }else if(kasai)trains.setRidePose(KASAI_Z,1,'local');
 // When walking below the platform the surroundings are stationary. A slow
 // frame must not turn a short walk into a crawl. Recover up to 250 ms in
 // small collision-safe steps; keep the original 55 ms cap at moving train
 // doors and on the platform, where a stale frame must never allow boarding.
 let moved=false;
 if(active&&!shot){
  const span=kasai&&!ride&&support!==0?Math.min(elapsed,.25):dt;
  const count=Math.max(1,Math.ceil(span/.055));
  for(let i=0;i<count;i++){
   moved=move(span/count)||moved;
   if(ride||support===0)break;
  }
 }
 const sway=!reduced&&ride&&rideElapsed>DEPART&&!ride.station&&bob?Math.sin(time*8)*.006:0;
 updateFov();
 if(shot){cam.position.set(...shot.p);cam.lookAt(...shot.look);}
 else{cam.position.copy(pos);cam.position.y+=studio.eye+(Math.sin(walkPhase)*motion*.020+sway)*studio.bob;cam.rotation.set(pitch,yaw,Math.sin(walkPhase*.5)*motion*.004*studio.bob);}
 if(active){
  const cues=trains.roots.map((root,i)=>{
   const d=i===1?(ride??(kasai?{}:root.userData)):root.userData;
   const listenZ=shot?.p[2]??pos.z;
   return d.cue?{id:i+':'+(i===1&&ride?ride.cycle:root.userData.cycle)+':'+d.cue,
     kind:d.cue,elapsed:d.cueAge,duration:d.cueDuration,
     x:root.position.x,z:clamp(listenZ,root.position.z-70,root.position.z+70)}:null;
  }).filter(Boolean);
  stationAudio.update({cues,x:shot?.p[0]??pos.x,z:shot?.p[2]??pos.z,yaw:cam.rotation.y,muted:rideMuted,paused:document.hidden||paused});
 }
 const passenger=!!ride; const viewYaw=yaw;
 const baseX=cam.position.x,baseZ=cam.position.z;
 avatar.update({x:baseX,y:footY,lift,z:baseZ,localX:baseX,localZ:baseZ-(ride?ride.z-60:0),yaw:viewYaw,moving:moved,sprinting:sprint,dt,visible:active&&viewThird()&&!shot});
 if(viewThird()&&!shot&&active){
  const confined=passenger||(!support&&baseX<-4.94);
  const limit=(confined?.91:2.45)*studio.tpsDistance;
  const min=.42;
  const step=.10;
  let back=0;
  const shift=ride?ride.z-60:0;
  const cell=passenger?coach(baseZ-shift):null;
  const insideLens=(x,z)=>{
    if(!passenger)return true;
    const q=z-shift-cell.center;
    return x>-8.27&&x<-5.90&&q>(cell.i===7?-7.82:-9.43)&&q<(cell.i===0?7.82:9.43);
  };
  let lensFloor=support,backFloor=support;
  for(let d=step;d<=limit;d+=step){
   const x=baseX+Math.sin(viewYaw)*d,z=baseZ+Math.cos(viewYaw)*d;
   if(kasai&&!passenger){
     const y=kamiSurface(x,z,lensFloor);
     if(y===null||(y===0&&blocker(x,z)))break;
     lensFloor=y;
   }else if(confined?!insideLens(x,z):blocker(x,z))break;
   if(d>=min){back=d;backFloor=lensFloor;}

  }
  if(back<min)avatar.root.visible=false;
  let x=baseX+Math.sin(viewYaw)*back,z=baseZ+Math.cos(viewYaw)*back;
  if(passenger)x=clamp(x,-8.24,-5.88);
  if(back>=min){
   const follow=lift*(confined?.20:.55);
   cam.position.set(x,backFloor+(confined?1.78:2.12)+studio.tpsHeight+follow,z);
   cam.lookAt(baseX-Math.sin(viewYaw)*2.65,footY+follow+(confined?1.44:1.32)+Math.sin(pitch)*1.85,baseZ-Math.cos(viewYaw)*2.65);
  }
 }
 route?.update?.({z:(baseZ-route.root.position.z)/SCALE,mode:ride?.phase??'platform',waves:{rate:studio.waterSpeed,offset:riverOffset}});
 if(ride||kasai){
  for(const obj of route.root.children){
   if(obj.name.includes('観覧車')||obj.name==='葛西側の高架')obj.visible=false;
  }
  if(baseZ< -1560)route.root.visible=false;
 }
 expressScenery.update(ride??(kasai?kasaiTrain:null),baseZ,{daylight:effectiveDay, elapsed:time, rate:studio.waterSpeed,offset:estuaryOffset,emissive:studio.emissive, lamps:studio.lamps});
 park.root.visible=expressScenery.root.visible&&Math.abs(baseZ-KASAI_Z)<1050;
 if(park.root.visible)park.update({x:baseX,z:baseZ,daylight:effectiveDay,elapsed:time,waterSpeed:studio.waterSpeed});
 seabirds.update({ride,elapsed:rideElapsed,seed:ride?.birdSeed??0,camZ:cam.position.z,daylight:effectiveDay});



 rideUI();
 $('dot').style.left=clamp(((shot?.p[2]??pos.z)+146)/292*100,0,100)+'%';
 light?.update?.(cam,!paused&&active,dt);
 const tunnelMix=tunnel.update(ride,cam.position.z)||0;
 renderer.toneMappingExposure*=1-.26*tunnelMix;
 const sheltered=!!ride||tunnelMix>.18||(!kasai&&Math.abs(cam.position.x)<4.8&&Math.abs(cam.position.z)<140&&cam.position.y<4);
 weather.update(cam,dt,studio,sheltered);
 if(studio.rain&&!sheltered||studio.wind&&active&&!paused)dirty=true;
 if((dirty||moved||motion>.008||active&&(!paused||ride&&ride.phase!=='arrived'))){light?.updateTrainReflections?.(cam,performance.now(),tunnelMix);renderer.render(scene,cam);dirty=false;frames++;}
}
function loop(now){const elapsed=Math.max(0,(now-last)*.001);const dt=Math.min(elapsed,.055);last=now;if(now-stamp>800){fps=frames*1000/(now-stamp);frames=0;stamp=now;}if(!document.hidden)render(dt,true,elapsed);requestAnimationFrame(loop);}
let tuningStorage;
try{tuningStorage=localStorage;}catch{}
const tuning=createTuning(tuningStorage,applyStudio,tuneSurface.atlas,v=>({...v,
 period:v.period||periods.indexOf(daylight)+1,clearGlass:v.clearGlass||(clearTrainGlass?1:2),viewMode:v.viewMode||(third?2:1)
}));
if($('studioControls')?.appendChild)mountTuning($('studioControls'),tuning,tuneSurface.atlas);
tuning.emit();
window.maihama={
 ready:true, studioState:tuning.state, studioView:()=>({fov:cam.fov,near:cam.near,far:cam.far, exposure:renderer.toneMappingExposure, fog:scene.fog.density, shadows:renderer.shadowMap.enabled, rain:scene.getObjectByName('天候 / 雨').visible,materials:tuneSurface.atlas.length}), viewState:()=>({third:viewThird(),daylight:effectiveDay,passenger:ride?[pos.x,pos.z-ride.z+60]:null,camera:[cam.position.x,cam.position.y,cam.position.z]}), rideState:()=>({phase:ride?.phase??(kasai?kamiZone():'platform'),service:ride?.service??(kasai?'local':trains.roots[1].userData.service),station:ride?.station??(kasai?'kasai':null),z:ride?.z??(kasai?KASAI_Z:60),dark:ride?.dark??0,door:ride?.door??(kasai?1:trains.roots[1].userData.open),canCross:ride?.canCross??(kasai?!support:trains.roots[1].userData.canCross)}),
 previewRideElapsed(t){if(!ride)return false;rideElapsed=clamp(+t||0,0,ride.service==='express'?EXPRESS_END:RIDE_END);dirty=true;render(0,false);return true;},
 position:()=>({x:pos.x,y:pos.y,z:pos.z,yaw,pitch,shot:shot?.label}),
 jump, walk:leaveShot, setTime(t){if(ride||kasai)return;track2Offset=0;time=Math.max(0,+t||0);dirty=true;render(0,false);},getTime:()=>time,
 statuses:()=>status.slice(),setClean(v){clean=!!v;updateHUD();},activate,
 setPaused(v){if(!!v!==paused)togglePause();},stats:()=>({fps,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,revision:THREE.REVISION}),
};
$('load').hidden=true;updateHUD();render(0,false);requestAnimationFrame(loop);
