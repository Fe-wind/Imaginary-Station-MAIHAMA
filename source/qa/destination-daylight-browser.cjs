// Retest day/night at the destination station, with the actual standalone
// HTML, time-of-day and player camera controls. Not a real-time FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{launch}=require('./browser.cjs');
const out=path.resolve(process.argv[2]||'/tmp/maihama-wheel-evidence');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await launch();try{
 const context=await browser.newContext({viewport:{width:640,height:400},offline:true,locale:'ja-JP'});
 const page=await context.newPage(),errors=[],requests=[],checks=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 page.setDefaultTimeout(180000);
 const mark=async name=>{const s=await page.evaluate(()=>({ride:maihama.rideState(),position:maihama.position(),view:maihama.viewState(),clock:maihama.getTime()}));checks.push({name,...s});console.log(name,JSON.stringify(s));await page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:84,timeout:180000});fs.writeFileSync(path.join(out,'partial.json'),JSON.stringify({browser:browser.version(),checks,errors,requests},null,2)+'\n');};
 await page.goto(pathToFileURL(path.resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'domcontentloaded',timeout:180000});
 assert.equal(await page.title(),'南舞浜駅3D v0.2.13');
 await page.locator('#start').click();await page.keyboard.press('KeyP');await page.locator('#quality').click();await page.locator('#localSkip').click();await page.keyboard.press('KeyP');await page.locator('#rideView').click();
 await page.evaluate(()=>maihama.setPaused(true));await page.keyboard.down('KeyW');
 try{await page.waitForFunction(()=>maihama.rideState().phase==='boarding',undefined,{timeout:180000,polling:100});}finally{await page.keyboard.up('KeyW');}
 await page.evaluate(()=>maihama.previewRideElapsed(158.25));
 await page.keyboard.down('KeyS');try{await page.waitForFunction(()=>maihama.rideState().phase==='kasaiPlatform',undefined,{timeout:180000,polling:100});}finally{await page.keyboard.up('KeyS');}
 // Exercise desktop look controls (not a position setter).
 await page.mouse.move(320,200);await page.mouse.down();await page.mouse.move(96,105,{steps:2});await page.mouse.up();
 await mark('01-evening');
 await page.keyboard.press('KeyP');await page.locator('[data-day=noon]').click();await page.keyboard.press('KeyP');await mark('02-noon');
 await page.keyboard.press('KeyP');await page.locator('[data-day=night]').click();await page.keyboard.press('KeyP');await mark('03-night');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({browser:browser.version(),checks,errors,requests,scope:'actual standalone browser; ride time preview; day/night controls; visual checks, no FPS or audio claim'},null,2)+'\n');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
