// Real standalone Chromium, offline; use the public preview clock only to
// reach specific moments. Keyboard inputs go through the actual game loop.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{launch}=require('./browser.cjs');
const out=path.resolve(process.argv[2]||'/tmp/maihama-ride-evidence');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await launch();try{
 const ctx=await browser.newContext({viewport:{width:800,height:500},offline:true,locale:'ja-JP'});
 const page=await ctx.newPage(),errors=[],requests=[],checks=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 page.setDefaultTimeout(150000);
 const state=()=>page.evaluate(()=>({ride:maihama.rideState(),position:maihama.position(),view:maihama.viewState()}));
 const mark=async(name)=>{const s=await state();checks.push({name,...s});console.log(name,JSON.stringify(s));await page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:82,timeout:150000});};
 const preview=async t=>{await page.evaluate(t=>{maihama.setPaused(true);if(!maihama.previewRideElapsed(t))throw Error('not aboard')},t);};
 const walkUntil=async(key,predicate)=>{await page.keyboard.down(key);try{await page.waitForFunction(predicate,undefined,{timeout:150000,polling:500});}finally{await page.keyboard.up(key);}};
 await page.goto(pathToFileURL(path.resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'domcontentloaded',timeout:150000});
 await page.locator('#start').click();await page.keyboard.press('KeyP');
 await page.locator('#quality').click();await page.locator('#rideView').click();
 await page.evaluate(()=>{maihama.setPaused(true);maihama.setTime(19.1)});
 await mark('01-express-door');assert.equal((await state()).ride.canCross,true);
 assert.equal(await page.locator('#muteRide').count(),0);
 let hud=await page.locator('#rideControls').boundingBox();assert.ok(hud.x+hud.width<400&&hud.y>400,JSON.stringify(hud));
 await walkUntil('KeyW',()=>maihama.rideState().phase==='boarding');await mark('02-express-boarded');
 await preview(105);await mark('03-express-window');await walkUntil('KeyW',()=>maihama.position().x < -6.8);const before=await state();await page.evaluate(z=>window.__prior=z,before.view.passenger[1]);
 await walkUntil('KeyD',()=>maihama.viewState().passenger&&Math.abs(maihama.viewState().passenger[1]-window.__prior)>0.3);await mark('03b-interior-movement');await walkUntil('KeyA',()=>Math.abs(maihama.viewState().passenger[1]-window.__prior)<.12);
 // Movement test sets the local coordinate before holding the key.
 await preview(210);assert.equal(await page.locator('#rideControls').isHidden(),true);await mark('04-dark');
 await preview(250.25);assert.equal((await state()).ride.station,'maihama');await mark('05-express-return');
 await walkUntil('KeyS',()=>maihama.rideState().phase==='platform');await mark('06-alighted');
 await walkUntil('KeyW',()=>maihama.rideState().phase==='boarding');await mark('07-reboarded');
 await preview(250.25);await walkUntil('KeyS',()=>maihama.rideState().phase==='platform');
 await page.keyboard.press('KeyP');await page.locator('#localSkip').click();await page.keyboard.press('KeyP');await page.locator('#rideView').click();await page.evaluate(()=>maihama.setPaused(true));
 await walkUntil('KeyW',()=>maihama.rideState().phase==='boarding');assert.equal((await state()).ride.service,'local');await mark('08-local-boarded');
 await preview(158.25);assert.equal((await state()).ride.station,'kasai');await mark('09-local-arrival');
 await walkUntil('KeyS',()=>maihama.rideState().phase==='kasaiPlatform');await mark('10-kami-platform');
 await page.keyboard.press('KeyV');await mark('11-tps');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({browser:browser.version(),checks,errors,requests,scope:'clock preview; real keyboard and WebGL; not elapsed-time or GPU/audio evaluation'},null,2)+'\n');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
