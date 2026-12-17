const {launch}=require('./browser.cjs'), {resolve}=require('node:path'), {pathToFileURL}=require('node:url'), assert=require('node:assert/strict');
(async()=>{const b=await launch();try{
 const p=await b.newPage({offline:true,viewport:{width:680,height:460},locale:'ja-JP'});
 const errs=[], reqs=[];p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))reqs.push(r.url())});
 await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+750));
 await p.goto(pathToFileURL(resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'load',timeout:120000});
 const c=id=>p.locator('#'+id).click({timeout:120000});const get=()=>p.evaluate(()=>({p:maihama.position(),r:maihama.rideState(),v:maihama.viewState()}));
 await c('start');
 const glass=p.locator('#clearTrainGlass');
 assert.equal(await glass.getAttribute('aria-pressed'),'true');
 await p.keyboard.press('p');await c('clearTrainGlass');assert.equal(await glass.getAttribute('aria-pressed'),'false');
 const saved=await p.evaluate(()=>{try{return localStorage.getItem('maihama.clearTrainGlass');}catch{return null;}});
 if(saved==='false'){
  await p.reload({waitUntil:'load',timeout:120000});
  assert.equal(await glass.getAttribute('aria-pressed'),'false');await c('start');await p.keyboard.press('p');
 }
 await c('clearTrainGlass');await p.keyboard.press('p');
 await p.keyboard.down('w');await p.clock.fastForward(54);await p.keyboard.up('w');let s=await get();
 await p.keyboard.press('p');assert.equal(await p.locator('#panel').isVisible(),true);await p.keyboard.press('p');assert.equal(await p.locator('#panel').isVisible(),false);
 const d1=Math.hypot(s.p.x+3.25,s.p.z+14); assert.ok(d1>0.06&&d1<.13);
 await p.keyboard.down('Shift');await p.keyboard.down('Shift');await p.keyboard.up('Shift');
 await p.keyboard.down('w');await p.clock.fastForward(54);await p.keyboard.up('w');
 let run=await get();assert.ok(Math.hypot(s.p.x-run.p.x,s.p.z-run.p.z)>1.9*d1);
 await p.keyboard.press('Shift');await p.keyboard.down('w');await p.clock.fastForward(54);await p.keyboard.up('w');
 const walk=await get();assert.ok(Math.hypot(walk.p.x-run.p.x,walk.p.z-run.p.z)<.13);
 await p.keyboard.press('Space');for(let i=0;i<5;i++)await p.clock.fastForward(54);
 assert.ok((await get()).p.y>walk.p.y+.35);await p.keyboard.press('Space');
 for(let i=0;i<7;i++)await p.clock.fastForward(54);
 assert.ok(Math.abs((await get()).p.y-walk.p.y)<1e-6);
 await p.keyboard.press('v');assert.equal((await get()).v.third,true);await p.clock.fastForward(50);await p.screenshot({path:'/tmp/maihama-avatar.png'});
 await c('open');await c('rideView');await p.evaluate(()=>{maihama.setPaused(true);maihama.setTime(16);});
 await p.keyboard.down('w');for(let i=0;i<8;i++)await p.clock.fastForward(54);
 await p.keyboard.up('w');s=await get();assert.equal(s.r.phase,'platform');assert.ok(s.p.x>=-5.271);
 await p.evaluate(()=>maihama.setTime(19.1));s=await get();
 await p.keyboard.down('w');for(let i=0;i<13;i++){await p.clock.fastForward(54);let now=await get();assert.ok(Math.abs(now.p.x-s.p.x)<.122);assert.equal(now.p.yaw,s.p.yaw);s=now;}
 await p.keyboard.up('w');assert.equal(s.r.phase,'boarding');
 const local0=s.v.passenger;
 await p.keyboard.press('p');await p.locator('[data-ride-speed="4"]').click();
 await p.keyboard.press('p');await p.evaluate(()=>{maihama.previewRideElapsed(45);maihama.setPaused(false);});
 const before=(await get()).r.z;await p.clock.fastForward(1000);
 assert.ok(Math.abs(before-(await get()).r.z-546/8)<1.5);
 assert.match(await p.locator('#rideStatus').textContent(),/4倍速/);
 await p.evaluate(()=>maihama.setPaused(true));
 for(const t of [59,119,176,214,250.25]){
  await p.evaluate(t=>maihama.previewRideElapsed(t),t);let r=await get();
  assert.ok(Math.abs(r.v.passenger[1]-local0[1])<1e-6);assert.equal(r.p.yaw,s.p.yaw);
  assert.equal(r.r.dark,0);if(t===176||t===214){await p.screenshot({path:'/tmp/maihama-'+t+'.png'});}
  console.log(t,r.r,r.v);
 }
 assert.equal((await get()).r.phase,'arrived');
 await p.keyboard.down('s');for(let i=0;i<15;i++){const old=await get();await p.clock.fastForward(54);const n=await get();assert.ok(Math.abs(n.p.x-old.p.x)<.122);assert.equal(n.p.yaw,old.p.yaw);}
 await p.keyboard.up('s');assert.equal((await get()).r.phase,'platform');
 await c('open');for(const day of ['morning','noon','night','sunset']){await p.locator('[data-day='+day+']').click();assert.equal((await get()).v.daylight,day);}
 assert.deepEqual(errs,[]);assert.deepEqual(reqs,[]);console.log('PASS: offline, sprint, TPS, independent open/closed door contact, continuous arrival and exit, daylight');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
