const {launch}=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await launch();try{
 const page=await browser.newPage({viewport:{width:960,height:540},offline:true}); 
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(process.env.HTML||path.resolve(__dirname,'../../南舞浜駅3D.html')).href,{waitUntil:'domcontentloaded'});
 // Standalone uses lexical bundled module objects; test without mutating player state.
 const script=await page.evaluate(()=>{return typeof __m17!=='undefined'});
 if(!script)throw Error('Standalone module not available');
 await page.evaluate(()=>{
   const T=__m1,scene=new T.Scene();
   const p=__m17.buildPark(T,scene);
   p.root.visible=true;p.update({x:-92,z:-2040,daylight:'sunset',elapsed:30});
   scene.background=new T.Color(0xadc8db);
   scene.add(new T.HemisphereLight(0xe5f4ff,0xb7a583,2.2));
   const sun=new T.DirectionalLight(0xffe5b8,2.5);sun.position.set(-35,20,50);scene.add(sun);
   const cam=new T.PerspectiveCamera(63,960/540,.1,220);cam.position.set(-92,-10.15,-2040);cam.lookAt(-160,-10,-2040);
   const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(960,540);r.toneMapping=T.ACESFilmicToneMapping;
   document.body.appendChild(r.domElement);r.domElement.style.position='fixed';r.domElement.style.inset='0';r.domElement.style.zIndex='99999';
   r.render(scene,cam);
 });
 await page.screenshot({path:path.join(out,'avenue.jpg'),type:'jpeg',quality:91,timeout:180000});
 if(errors.length)throw Error(errors.join(';'));
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({browser:browser.version(),scope:'matched geometry/material only; separate scene/camera/lighting, not actual gameplay',errors},null,2)+'\n');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
