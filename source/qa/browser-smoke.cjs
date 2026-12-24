// Real Chromium, file://, offline. Never uses a DOM/rendering mock.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const out=path.resolve(process.argv[2]||'/tmp/maihama-browser-evidence');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:800},offline:true,locale:'ja-JP'});
  const page=await ctx.newPage(), errors=[], requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  page.setDefaultTimeout(120000);
  await page.setContent('<canvas></canvas>');
  const probe=await page.evaluate(()=>{
   const g=document.querySelector('canvas').getContext('webgl2'); if(!g)return null;
   g.clearColor(.1,.7,.2,1);g.clear(g.COLOR_BUFFER_BIT);
   const rgba=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,rgba);
   return {rgba:[...rgba],renderer:g.getParameter(g.RENDERER)};
  });
  assert.deepEqual(probe?.rgba,[26,179,51,255],'WebGL 2 pixel readback');
  console.log('PASS WebGL 2',probe);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.locator('#start').waitFor({state:'visible'});
  assert.equal(await page.locator('#load').isHidden(),true);
  await page.locator('#start').click();
  await page.locator('#intro').waitFor({state:'hidden'});
  await page.screenshot({path:path.join(out,'platform.jpg'),type:'jpeg',quality:85,timeout:120000});
  const before=await page.evaluate(()=>maihama.position());
  await page.keyboard.down('KeyW');
  try{await page.waitForTimeout(4000);}finally{await page.keyboard.up('KeyW');}
  const after=await page.evaluate(()=>maihama.position());
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.005,'W moved avatar');
  await page.screenshot({path:path.join(out,'walking.jpg'),type:'jpeg',quality:85,timeout:120000});
  await page.keyboard.press('KeyP');
  await page.locator('#panel').waitFor({state:'visible'});
  await page.locator('[data-day=night]').click();
  assert.equal(await page.locator('[data-day=night]').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:path.join(out,'night.jpg'),type:'jpeg',quality:85,timeout:120000});
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  const result={browser:browser.version(),probe,before,after,night:true,errors,requests,stats:await page.evaluate(()=>maihama.stats())};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  console.log('PASS actual standalone HTML',JSON.stringify(result));
  await ctx.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
