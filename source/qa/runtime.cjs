// Node simulation: execute the actual standalone bundle with DOM/canvas stubs
// and run the live input and movement handlers; WebGL drawing is not tested.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
let now=0,raf=null,targets=new Map(),keyboard={},dayModes=[],pad=[];
class Target{
 constructor(id){this.id=id;this.hidden=true;this.style={};this.dataset={};this.attrs={};this.events={};this.classList={toggle(){}};}
 addEventListener(k,f){(this.events[k]??=[]).push(f);}
 emit(k,e){for(const f of this.events[k]??[])f(e);}
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){}
}
const get=id=>targets.get(id)??(targets.set(id,new Target(id)),targets.get(id));
for(const v of ['morning','noon','sunset','night']){const d=new Target(v);d.dataset.day=v;dayModes.push(d);}
const doc=new Target('document');Object.assign(doc,{body:get('body'),hidden:false,getElementById:get,querySelectorAll:s=>s==='[data-day]'?dayModes:pad,createElement:s=>s==='canvas'?createCanvas(2,2):new Target(s)});
let deliveredSeeds=[];const box={console,document:doc,crypto:{getRandomValues(a){a[0]=123456789;deliveredSeeds.push(a[0]);return a;}},performance:{now:()=>now},window:null,devicePixelRatio:1,innerWidth:1200,innerHeight:750,matchMedia:()=>({matches:false}),requestAnimationFrame:f=>raf=f,addEventListener:(n,f)=>(keyboard[n]??=[]).push(f)};box.window=box;
let html=fs.readFileSync(require('node:path').resolve(__dirname,'../../南舞浜駅3D.html'),'utf8'),js=html.match(/<script>\s*([\s\S]*)<\/script>/)[1];
js=js.replace('new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:\'high-performance\'})','({shadowMap:{},capabilities:{maxTextureSize:2048},extensions:{has:()=>false},info:{render:{frame:0,calls:0,triangles:0},memory:{geometries:0}},setPixelRatio(){},setSize(){},render(s,c){s.updateMatrixWorld();c.updateMatrixWorld();this.info.render.frame++}})');
vm.runInNewContext(js,box,{timeout:30000});
const ui=id=>get(id).onclick(), k=(type,code)=>(keyboard[type]??[]).forEach(f=>f({key:code,code,repeat:false,preventDefault(){}})), run=(n=1,ms=54)=>{for(let i=0;i<n;i++){now+=ms;raf(now);}}, down=code=>k('keydown',code),up=code=>k('keyup',code), tap=c=>{down(c);up(c);}, app=box.maihama;
tap('KeyP');assert.equal(get('panel').hidden,false);
ui('clearTrainGlass');assert.equal(get('clearTrainGlass').attrs['aria-pressed'],'true');
assert.match(get('clearTrainGlass').textContent,/反射なし/);
ui('clearTrainGlass');assert.equal(get('clearTrainGlass').attrs['aria-pressed'],'false');

tap('KeyP');assert.equal(get('panel').hidden,true);
ui('start');assert.equal(app.rideState().service,'express');assert.match(app.statuses()[1],/京葉線.*東京/);assert.match(app.statuses()[0],/武蔵野線/);
let p=app.position();down('KeyW');run();up('KeyW');let step=app.position();
let walk=Math.hypot(step.x-p.x,step.z-p.z);assert.ok(walk>.11&&walk<.12);
down('ShiftLeft');down('KeyW');run();up('KeyW');up('ShiftLeft');p=app.position();assert.ok(Math.hypot(step.x-p.x,step.z-p.z)>2*walk);
tap('KeyV');run();assert.equal(app.viewState().third,true);tap('KeyV');run();assert.equal(app.viewState().third,false);
ui('school');run();assert.equal(app.position().shot,'舞浜南高校の遠景');
ui('rideView');app.setPaused(true);app.setTime(16);
down('KeyW');run(18);up('KeyW');assert.equal(app.rideState().phase,'platform');assert.ok(app.position().x>=-5.27);
app.setTime(16+26-3.8);assert.ok(app.rideState().door>.9999);assert.equal(app.rideState().canCross,false);
down('ShiftLeft');down('KeyW');run(20);up('KeyW');up('ShiftLeft');assert.equal(app.rideState().phase,'platform');
app.setTime(19.1);const yaw=app.position().yaw;
down('KeyW');for(let i=0;i<15;i++){const before=app.position();run();const next=app.position();assert.equal(next.yaw,yaw);assert.ok(Math.abs(next.x-before.x)<=.117);}
up('KeyW');assert.equal(app.rideState().phase,'boarding');assert.equal(deliveredSeeds.length,1);const local=app.viewState().passenger;
const samples=[];
let seen=new Set();
for(let t=5;t<250.25;t+=2){
 app.previewRideElapsed(t);const r=app.rideState();
 if(!seen.has(r.phase)){samples.push([t,r.phase]);seen.add(r.phase);}
 assert.equal(r.dark,0);
 assert.ok(Math.abs(app.viewState().passenger[1]-local[1])<1e-8);assert.equal(app.position().yaw,yaw);
}
assert.deepEqual(samples.map(x=>x[1]),['approach','bridge','expressRun','kasaiPass','arakawa','dark','return']);
app.previewRideElapsed(210);down('KeyD');run(5);up('KeyD');assert.ok(Math.abs(app.viewState().passenger[1]-local[1])>.4);
down('KeyA');run(5);up('KeyA');app.previewRideElapsed(250.25);assert.equal(app.rideState().station,'maihama');
down('KeyS');run(16);up('KeyS');assert.equal(app.rideState().phase,'platform');
// Re-enter the exact same doorway of the express before any clock skip.
down('KeyW');run(16);up('KeyW');assert.equal(app.rideState().phase,'boarding');assert.equal(app.rideState().service,'express');
assert.equal(deliveredSeeds.length,2);
app.previewRideElapsed(250.25);down('KeyS');run(16);up('KeyS');assert.equal(app.rideState().phase,'platform');
app.setTime(160);assert.equal(app.rideState().service,'pass');assert.equal(app.rideState().canCross,false);
down('KeyW');run(12);up('KeyW');assert.equal(app.rideState().phase,'platform');
ui('localSkip');assert.equal(app.rideState().service,'local');assert.equal(app.rideState().canCross,false);
assert.match(app.statuses()[1],/武蔵野線.*東京.*進入中/);
app.setPaused(true);ui('rideView');app.setPaused(true);
down('KeyW');run(13);up('KeyW');assert.equal(app.rideState().phase,'boarding');
assert.equal(deliveredSeeds.length,3);
app.previewRideElapsed(150);assert.equal(app.rideState().phase,'kasaiApproach');assert.equal(app.rideState().canCross,false);
app.previewRideElapsed(158.25);assert.equal(app.rideState().station,'kasai');assert.equal(get('stationName').textContent,'上舞浜');
down('KeyS');run(16);up('KeyS');assert.equal(app.rideState().phase,'kasaiPlatform');assert.ok(app.position().z<-1900);
down('KeyW');run(16);up('KeyW');assert.equal(app.rideState().phase,'arrived');assert.equal(app.rideState().station,'kasai');
down('KeyS');run(16);up('KeyS');ui('kasaiReturn');assert.equal(app.rideState().phase,'platform');assert.ok(app.position().z>-20);assert.equal(get('stationName').textContent,'南舞浜');
ui('frontDoor');app.setPaused(true);assert.equal(app.position().z,-17.2);
down('KeyW');run(16);up('KeyW');assert.equal(app.rideState().phase,'boarding');
for(const el of dayModes){el.onclick();run();assert.equal(app.viewState().daylight,el.dataset.day);}
console.log('PASS P panel, first express, one unboardable pass, local-approach skip, express arakawa/tunnel return, actual local alighting/reboarding, one new bird seed per journey; simulated DOM only');
