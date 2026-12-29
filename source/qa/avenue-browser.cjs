// Standalone real browser, actual keyboard movement and public ride preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{launch}=require('./browser.cjs');
const out=path.resolve(process.argv[2]||'/tmp/maihama-park-evidence');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await launch();try{
 const context=await browser.newContext({viewport:{width:640,height:400},offline:true,locale:'ja-JP'});
 const page=await context.newPage(),errors=[],requests=[],checks=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 page.setDefaultTimeout(180000);
 const state=()=>page.evaluate(()=>({ride:maihama.rideState(),position:maihama.position(),view:maihama.viewState(),guide:document.querySelector('#rideStatus').textContent}));
 const mark=async(name)=>{const s=await state();checks.push({name,...s});console.log(name,JSON.stringify(s));await page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:80,timeout:180000});fs.writeFileSync(path.join(out,'partial.json'),JSON.stringify({browser:browser.version(),checks,errors,requests},null,2)+'\n');};
 const walk=async(key,predicate,arg)=>{await page.keyboard.down(key);try{await page.waitForFunction(predicate,arg,{timeout:180000,polling:100});}finally{await page.keyboard.up(key);}};
 // At the start of this route yaw is pi/2: W=-X,S=+X,A=+Z,D=-Z.
 const axis=async(name,target)=>{let p=(await state()).position;let increasing=p[name]<target;if(Math.abs(p[name]-target)<.11)return;
 const key=name==='x'?(increasing?'KeyS':'KeyW'):(increasing?'KeyA':'KeyD');
 try{await walk(key,({name,target,increasing})=>increasing?maihama.position()[name]>=target-.10:maihama.position()[name]<=target+.10,{name,target,increasing});}catch(e){console.error('failed waypoint',name,target,await state());throw e;}
 p=(await state()).position;console.log('waypoint',name,target,p);assert.ok(Math.abs(p[name]-target)<1.25,'overshoot');};
 await page.goto(pathToFileURL(process.env.HTML||path.resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'domcontentloaded',timeout:180000});
 await page.locator('#start').click();await page.keyboard.press('KeyP');await page.locator('#quality').click();await page.locator('#localSkip').click();await page.keyboard.press('KeyP');await page.locator('#rideView').click();
 await page.evaluate(()=>maihama.setPaused(true));await walk('KeyW',()=>maihama.rideState().phase==='boarding');
 await page.evaluate(()=>maihama.previewRideElapsed(158.25));assert.equal((await state()).ride.station,'kasai');await walk('KeyS',()=>maihama.rideState().phase==='kasaiPlatform');
 // Keep the default sprint speed and lower the rendering cost via the actual panel.
 await page.keyboard.press('KeyP');await page.locator('#studio > summary').click();await page.locator('#studioControls > .tune-group > summary').filter({hasText:'カメラ・描画'}).click();await page.locator('[data-tune=resolution]').focus();await page.locator('[data-tune=resolution]').press('Home');await page.locator('[data-tune=drawDistance]').focus();await page.locator('[data-tune=drawDistance]').press('Home');await page.locator('[data-tune=shadows]').selectOption('1');await page.locator('[data-tune=resolution]').focus();await page.keyboard.press('KeyP');assert.equal(await page.locator('#panel').isHidden(),true);assert.equal(await page.evaluate(()=>document.activeElement.id),'world');
 await page.keyboard.press('Shift');await mark('01-platform');
 await axis('x',-3.25);await axis('z',-2071.15);await axis('x',-.48);await mark('02-stair-top');
 await axis('z',-2055.5);await mark('03-concourse');
 // The gate lane is narrower than the maximum sprint step on a slow
 // frame. Fine-align the centre line at a real adjustable walking speed.
 await page.keyboard.press('Shift');
 await page.keyboard.press('KeyP');
 await page.locator('#studioControls > .tune-group > summary').filter({hasText:'物理・動き'}).click();
 await page.locator('[data-tune=walk]').focus();await page.locator('[data-tune=walk]').press('Home');await page.keyboard.press('KeyP');
 await axis('z',-2040);assert.ok(Math.abs((await state()).position.z+2040)<.3,'gate lane alignment');
 await page.keyboard.press('Shift');await axis('x',-10.25);await mark('04-gates');
 await axis('x',-28.5);await mark('05-park-exit');assert.equal((await state()).ride.phase,'park');
 await axis('x',-42);await page.keyboard.press('Shift');await axis('z',-2053);assert.ok(Math.abs((await state()).position.z+2053)<.3,'fountain bypass alignment');await page.keyboard.press('Shift');await mark('06-fountain');await axis('x',-78);await page.keyboard.press('Shift');await axis('z',-2040);await page.keyboard.press('Shift');await axis('x',-92);await mark('07-promenade');

 // Compare the real view at the same park waypoint, facing the distant avenue.
 await page.keyboard.press('KeyP');
 await page.locator('[data-tune=resolution]').focus();await page.locator('[data-tune=resolution]').press('End');await page.keyboard.press('KeyP');
 await mark('08-avenue-detail');
 // Real drag looks toward the wheel, 150 m across the western lawn.
 await page.mouse.move(320,200);await page.mouse.down();await page.mouse.move(15,200,{steps:3});await page.mouse.up();
 await mark('09-westward-look');
 await page.keyboard.press('KeyP');await page.locator('[data-day=night]').click();await page.keyboard.press('KeyP');await mark('10-night');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({browser:browser.version(),checks,errors,requests,scope:'keyboard route; time preview; lightweight until avenue, max resolution at detail; desktop look and night mode; CPU WebGL'},null,2)+'\n');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
