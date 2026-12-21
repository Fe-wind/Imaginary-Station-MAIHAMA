// Run against the downloaded, self-contained HTML with a real Chromium binary.
// CHROMIUM can point to an existing official Chrome or Edge executable.
const {launch}=require('./browser.cjs');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(resolve(__dirname,'../../南舞浜駅3D.html')).href;
(async()=>{
 const browser=await launch();
 try{
  for(const [width,height,touch] of [[1280,720,false],[360,640,true],[640,360,true]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true,locale:'ja-JP'});
   try{
    const page=await context.newPage(),errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    await page.goto(url,{waitUntil:'load',timeout:120000});
    await page.locator('#start').click();
    await page.locator('#open').click();
    await page.locator('#studio > summary').click();
    const group=name=>page.locator('#studioControls > .tune-group > summary').filter({hasText:name});
    const exposure=page.locator('[data-tune=exposure]'), fov=page.locator('[data-tune=fov]');
    await group('照明').click();
    const initial=await page.evaluate(()=>maihama.studioView().exposure);
    await exposure.focus();
    await exposure.press('End');
    await page.waitForFunction(v=>maihama.studioView().exposure>v,initial);
    await group('カメラ・描画').click();
    await page.locator('[data-tune=tone]').scrollIntoViewIfNeeded();
    const bar=page.locator('.tune-compare-bar');
    const box=await bar.boundingBox(), panel=await page.locator('#panel').boundingBox();
    assert.ok(box&&panel&&box.y>=panel.y-1&&box.y+box.height<=panel.y+panel.height,
     JSON.stringify({width,height,box,panel}));
    await fov.focus();
    await fov.press('b');
    assert.equal(await page.evaluate(()=>maihama.studioState().before),true);
    await page.waitForFunction(v=>Math.abs(maihama.studioView().exposure-v)<.06,initial);
    await bar.getByRole('button',{name:'変更後に戻す'}).click();
    assert.equal(await page.evaluate(()=>maihama.studioState().before),false);
    const name=page.getByRole('textbox',{name:'プリセット名'});
    await name.fill('画面比較');
    await name.press('b');
    assert.equal(await page.evaluate(()=>maihama.studioState().before),false);
    await page.getByRole('button',{name:'名前をつけて保存'}).click();
    const persisted=await page.evaluate(()=>{try{return !!localStorage.getItem('maihama.studio.v1');}catch{return false;}});
    if(persisted){
     await page.reload({waitUntil:'load',timeout:120000});
     assert.ok(await page.evaluate(()=>maihama.studioState().profiles.includes('画面比較b')));
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log('PASS studio in Chromium:',width,height,'touch:',touch,'file persistence:',persisted);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
