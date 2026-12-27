// Node simulation: execute the actual standalone bundle with DOM/canvas stubs
// and run the live input and movement handlers; WebGL drawing is not tested.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
let now=0,raf=null,targets=new Map(),keyboard={},dayModes=[],speeds=[],pad=[];
class Target{
 constructor(id){this.id=id;this.hidden=true;this.style={};this.dataset={};this.attrs={};this.events={};this.classList={toggle(){}};}
 addEventListener(k,f){(this.events[k]??=[]).push(f);}
 emit(k,e){for(const f of this.events[k]??[])f(e);}
 setAttribute(k,v){this.attrs[k]=v;}
 appendChild(child){(this.children??=[]).push(child);return child;}
 replaceChildren(){this.children=[];}
 focus(){}
}
const get=id=>targets.get(id)??(targets.set(id,new Target(id)),targets.get(id));
for(const v of ['morning','noon','sunset','night']){const d=new Target(v);d.dataset.day=v;dayModes.push(d);}
for(const v of ['1','2','4']){const d=get('speed'+v);d.dataset.rideSpeed=v;speeds.push(d);}
const doc=new Target('document');Object.assign(doc,{body:get('body'),hidden:false,getElementById:get,querySelectorAll:s=>s==='[data-day]'?dayModes:s==='[data-ride-speed]'?speeds:pad,createElement:s=>s==='canvas'?createCanvas(2,2):new Target(s)});
let deliveredSeeds=[];const box={console,document:doc,crypto:{getRandomValues(a){a[0]=123456789;deliveredSeeds.push(a[0]);return a;}},performance:{now:()=>now},window:null,devicePixelRatio:1,innerWidth:1200,innerHeight:750,matchMedia:()=>({matches:false}),requestAnimationFrame:f=>raf=f,addEventListener:(n,f)=>(keyboard[n]??=[]).push(f)};box.window=box;
const saved=new Map();
box.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
let html=fs.readFileSync(require('node:path').resolve(__dirname,'../../南舞浜駅3D.html'),'utf8'),js=html.match(/<script>\s*([\s\S]*)<\/script>/)[1];
assert.deepEqual(Array.from(html.matchAll(/data-ride-speed="(\d+)"/g),m=>m[1]),speeds.map(s=>s.dataset.rideSpeed));
assert.doesNotMatch(html,/Shift長押し/);
js=js.replace('new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:\'high-performance\'})','({shadowMap:{},capabilities:{maxTextureSize:2048},extensions:{has:()=>false},info:{render:{frame:0,calls:0,triangles:0},memory:{geometries:0}},setPixelRatio(){},setSize(){},render(s,c){s.updateMatrixWorld();c.updateMatrixWorld();this.info.render.frame++}})');
vm.runInNewContext(js,box,{timeout:30000});
const ui=id=>get(id).onclick(), k=(type,code,repeat=false)=>(keyboard[type]??[]).forEach(f=>f({key:code,code,repeat,preventDefault(){}})), run=(n=1,ms=54)=>{for(let i=0;i<n;i++){now+=ms;raf(now);}}, down=code=>k('keydown',code),up=code=>k('keyup',code), tap=c=>{down(c);up(c);}, app=box.maihama;
const pressTouch=id=>{get(id).onpointerdown({button:0,preventDefault(){}});get(id).onclick({detail:1});};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
tap('KeyP');assert.equal(get('panel').hidden,false);
const pressPWithTarget=matches=>{for(const f of keyboard.keydown)f({code:'KeyP',key:'p',repeat:false,target:{matches},preventDefault(){}});};
pressPWithTarget(selector=>selector.includes('input:not')?false:true);assert.equal(get('panel').hidden,true);
tap('KeyP');pressPWithTarget(()=>true);assert.equal(get('panel').hidden,false);
const findAll=(root,fn)=>[...(fn(root)?[root]:[]),...(root.children??[]).flatMap(c=>findAll(c,fn))];
const studio=get('studioControls'), field=id=>findAll(studio,n=>n.dataset.tune===id)[0];
const button=label=>findAll(studio,n=>n.textContent===label&&n.type==='button')[0];
const slider=(id,value)=>{const f=field(id);f.value=String(value);f.oninput();};
assert.ok(app.studioView().materials>60);
const base=app.studioView();
slider('exposure',1.5);slider('fov',15); slider('shadows',1); slider('fog',3);run();
const after=app.studioView();
assert.ok(after.exposure>base.exposure);assert.equal(after.fov,base.fov+15);
assert.equal(after.shadows,false);assert.ok(after.fog>base.fog*2.8);
tap('KeyB');assert.equal(app.studioState().before,false);
get('studio').open=true;tap('KeyB');run();assert.deepEqual(app.studioView(),base);
assert.equal(app.studioState().before,true);
for(const f of keyboard.keydown)f({key:'b',code:'KeyB',target:{matches:()=>true},preventDefault(){}});
assert.equal(app.studioState().before,true);
button('変更後に戻す').onclick();run();assert.deepEqual(app.studioView(),after);
button('標準値に戻す').onclick();run();assert.deepEqual(app.studioView(),base);
assert.equal(get('clearTrainGlass').attrs['aria-pressed'],'true');assert.equal(saved.size,0);
assert.match(get('clearTrainGlass').textContent,/反射なし/);
ui('clearTrainGlass');assert.equal(get('clearTrainGlass').attrs['aria-pressed'],'false');
assert.equal(saved.get('maihama.clearTrainGlass'),'false');
ui('clearTrainGlass');assert.equal(saved.get('maihama.clearTrainGlass'),'true');
ui('speed4');assert.deepEqual(speeds.map(b=>b.attrs['aria-pressed']),['false','false','true']);
tap('KeyP');assert.equal(get('panel').hidden,true);
ui('start');assert.equal(app.rideState().service,'express');assert.match(app.statuses()[1],/京葉線.*東京/);assert.match(app.statuses()[0],/武蔵野線/);
let p=app.position();down('KeyW');run();up('KeyW');let step=app.position();
let walk=Math.hypot(step.x-p.x,step.z-p.z);assert.ok(walk>.11&&walk<.12);
down('ShiftLeft');k('keydown','ShiftLeft',true);up('ShiftLeft');
down('KeyW');run();up('KeyW');p=app.position();assert.ok(Math.hypot(step.x-p.x,step.z-p.z)>2*walk);
assert.equal(get('sprintStatus').hidden,false);
tap('ShiftRight');down('KeyW');run();up('KeyW');step=app.position();close(Math.hypot(step.x-p.x,step.z-p.z),walk);
pressTouch('sprint');assert.equal(get('sprint').attrs['aria-pressed'],'true');
pressTouch('sprint');assert.equal(get('sprint').attrs['aria-pressed'],'false');
const floor=app.position().y;
down('Space');run(5);assert.ok(app.position().y>floor+.38);
up('Space');down('Space');run(6);close(app.position().y,floor);
k('keydown','Space',true);run();up('Space');close(app.position().y,floor);
tap('KeyV');run();const chase=app.viewState().camera[1];pressTouch('jump');run(5);assert.ok(app.viewState().camera[1]>chase+.18);
tap('KeyR');run();close(app.position().y,floor);tap('KeyV');
tap('KeyV');run();assert.equal(app.viewState().third,true);tap('KeyV');run();assert.equal(app.viewState().third,false);
ui('school');run();assert.equal(app.position().shot,'舞浜南高校の遠景');
ui('sound');assert.equal(get('sound').attrs['aria-pressed'],'true');ui('sound');assert.equal(get('sound').attrs['aria-pressed'],'false');
ui('rideView');app.setPaused(true);app.setTime(16);
down('KeyW');run(18);up('KeyW');assert.equal(app.rideState().phase,'platform');assert.ok(app.position().x>=-5.27);
app.setTime(16+26-3.8);assert.ok(app.rideState().door>.9999);assert.equal(app.rideState().canCross,false);
tap('ShiftLeft');tap('Space');down('KeyW');run(20);up('KeyW');tap('ShiftLeft');assert.equal(app.rideState().phase,'platform');
app.setTime(19.1);const yaw=app.position().yaw;
down('KeyW');for(let i=0;i<15;i++){const before=app.position();run();const next=app.position();assert.equal(next.yaw,yaw);assert.ok(Math.abs(next.x-before.x)<=.117);}
up('KeyW');assert.equal(app.rideState().phase,'boarding');assert.equal(deliveredSeeds.length,1);const local=app.viewState().passenger;
app.previewRideElapsed(0);app.setPaused(false);run(1,1000);assert.equal(app.rideState().canCross,true);
run(1,4000);close(app.rideState().z,60);run(1,9500);assert.equal(app.rideState().phase,'bridge');
assert.match(get('rideStatus').textContent,/4倍速/);
const deck=app.position().y;tap('Space');run(4);assert.ok(app.position().y>deck+.16&&app.position().y<=deck+.18);
run(4);close(app.position().y,deck);
for(const rate of [1,2,4]){
 tap('KeyP');ui('speed'+rate);tap('KeyP');
 const before=app.rideState().z,clock=app.getTime();
 down('KeyD');run();up('KeyD');
 close(before-app.rideState().z,546/32*rate*.054);
 close(app.getTime()-clock,.054);close(local[1]-app.viewState().passenger[1],walk);
 down('KeyA');run();up('KeyA');close(local[1],app.viewState().passenger[1]);
}
app.setPaused(true);const frozen=app.rideState().z;run(1,900);close(frozen,app.rideState().z);
const samples=[];
let seen=new Set();
for(let t=5;t<250.25;t+=2){
 app.previewRideElapsed(t);const r=app.rideState();
 if(!seen.has(r.phase)){samples.push([t,r.phase]);seen.add(r.phase);}
 assert.equal(r.dark,0);
 assert.ok(Math.abs(app.viewState().passenger[1]-local[1])<1e-8);assert.equal(app.position().yaw,yaw);
}
assert.deepEqual(samples.map(x=>x[1]),['approach','bridge','expressRun','kasaiPass','arakawa','dark','return']);
app.previewRideElapsed(210);assert.equal(get('rideControls').hidden,true);down('KeyD');run(5);up('KeyD');assert.ok(Math.abs(app.viewState().passenger[1]-local[1])>.4);
down('KeyA');run(5);up('KeyA');app.previewRideElapsed(246);app.setPaused(false);
run(1,750);assert.equal(app.rideState().station,'maihama');assert.ok(app.rideState().door<.01);
run(1,2200);assert.equal(app.rideState().canCross,false);run(1,300);assert.equal(app.rideState().canCross,true);
assert.doesNotMatch(get('rideStatus').textContent,/倍速/);app.setPaused(true);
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
app.previewRideElapsed(5);app.setPaused(false);run(1,37500);assert.equal(app.rideState().station,'kasai');
assert.equal(app.rideState().canCross,false);run(1,2951);assert.equal(app.rideState().canCross,true);
app.setPaused(true);assert.equal(get('stationName').textContent,'上舞浜');
down('KeyS');run(16);up('KeyS');assert.equal(app.rideState().phase,'kasaiPlatform');assert.ok(app.position().z<-1900);
down('KeyW');run(16);up('KeyW');assert.equal(app.rideState().phase,'arrived');assert.equal(app.rideState().station,'kasai');
down('KeyS');run(16);up('KeyS');
// Drive the actual input loop from a local train to the park and back.
function axis(name,target){
 const start=app.position()[name], increasing=start<target;
 const key=name==='x'?(increasing?'KeyS':'KeyW'):(increasing?'KeyA':'KeyD');
 down(key);try{for(let i=0;i<1800&&Math.abs(app.position()[name]-target)>.12;i++)run();}finally{up(key);}
 assert.ok(Math.abs(app.position()[name]-target)<=.12,JSON.stringify({name,target,position:app.position()}));
}
slider('walk',2.15);
axis('x',-3.25);axis('z',-2071.15);axis('x',-.48);axis('z',-2055.5);
axis('z',-2040);axis('x',-10.25);axis('x',-28.5);assert.equal(app.rideState().phase,'park');
// Slow-frame walking on the stationary park uses bounded substeps. Compare
// one 216 ms frame against four 54 ms frames, and cap a very long stall.
const parkStart=app.position();down('KeyW');run(1,216);up('KeyW');
const slowDistance=parkStart.x-app.position().x;
assert.ok(Math.abs(slowDistance-2.15*.216)<.0001,`slow park walk ${slowDistance}`);
down('KeyS');run(4,54);up('KeyS');assert.ok(Math.abs(app.position().x-parkStart.x)<.0001);
down('KeyW');run(1,1500);up('KeyW');assert.ok(Math.abs(parkStart.x-app.position().x-2.15*.25)<.0001);
axis('x',-42);axis('z',-2053);axis('x',-78);axis('z',-2040);axis('x',-92);
axis('x',-78);axis('z',-2053);axis('x',-42);axis('z',-2040);axis('x',-28.3);axis('x',-10.25);axis('x',-.48);axis('z',-2055.5);axis('z',-2071.15);assert.equal(app.rideState().phase,'kasaiPlatform');
console.log('PASS actual game input loop: local train, station stairs, ticket gates, plaza, fountain bypass, promenade and return (simulated renderer)');
ui('kasaiReturn');assert.equal(app.rideState().phase,'platform');assert.ok(app.position().z>-20);assert.equal(get('stationName').textContent,'南舞浜');
ui('frontDoor');app.setPaused(true);assert.equal(app.position().z,-17.2);
down('KeyW');run(16);up('KeyW');assert.equal(app.rideState().phase,'boarding');
for(const el of dayModes){el.onclick();run();assert.equal(app.viewState().daylight,el.dataset.day);}
console.log('PASS P panel, clear glass, Shift toggle, jump, touch handlers, 1/2/4x travel with normal walking and door times, express/pass/local, alighting/reboarding, fresh bird seeds; simulated DOM only');
