import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(p,'utf8');
// The project modules and pinned Three.js files are bundled locally with
// isolated scopes. No npm install or network access is required.
const sources=['vendor/three.core.js','vendor/three.module.js','src/station-names.js','src/station.js','src/doors.js','src/services.js','src/trains.js','src/lighting.js','src/ride-audio.js','src/station-audio.js','src/ride.js','src/avatar.js','src/tunnel.js','src/ride-scenery.js','src/contact.js','src/school.js','src/express-scenery.js','src/kami-park.js','src/seabirds.js','src/tuning.js','src/visual-effects.js','src/app.js'];
const refs=new Map(sources.map((p,i)=>[p,'__m'+i]));
const dependencies=new Map([['./three.core.js',refs.get(sources[0])],['../vendor/three.module.js',refs.get(sources[1])],...sources.slice(2).map(p=>['./'+p.split('/').at(-1),refs.get(p)])]);
const out=[];
for(const p of sources){
 let body=await read(p), exports=new Map();
 body=body.replace(/^import\s+(\* as \w+|\{[^\n]+\})\s+from\s+['"]([^'"]+)['"];?\r?$/gm,(_,binding,path)=>{
  const name=dependencies.get(path);if(!name)throw Error('Unknown import: '+path);
  return 'const '+(binding.startsWith('* as ')?binding.slice(5):binding.replace(/\bas\b/g,':'))+'='+name+';';
 });
 body=body.replace(/^export \{([^\n]+)\}(?: from ['"]([^'"]+)['"])?;?\r?$/gm,(_,list,path)=>{
  for(const token of list.split(',')){
   const [name,alias=name]=token.trim().split(/\s+as\s+/);
   if(name)exports.set(alias,path?dependencies.get(path)+'.'+name:name);
  }
  return '';
 });
 body=body.replace(/^export (async function|function|class|const)\s+([\w$]+)(.*)$/gm,(_,kind,n,tail)=>{
  exports.set(n,n);
  if(kind==='const'&&p==='src/ride.js')for(const [,v] of tail.matchAll(/,\s*([A-Z][A-Z0-9_]*)\s*=/g))exports.set(v,v);
  if(kind==='const'&&(p==='src/contact.js'||p==='src/doors.js'))for(const [,v] of tail.matchAll(/,\s*([A-Za-z][A-Za-z0-9_]*)\s*=/g))exports.set(v,v);
  return kind+' '+n+tail;
 });
 out.push('const '+refs.get(p)+'=(()=>{\n'+body+'\nreturn {'+[...exports].map(([k,v])=>k+':'+v)+'};\n})();');
}
const js=out.join('\n').replace(/<\/script/gi,'<\\/script');
const css=await read('style.css');
const {version}=JSON.parse(await read('package.json'));
const entry=await read('index.html');
if(!entry.includes('<meta name="application-version" content="'+version+'">') || !entry.includes('<title>南舞浜駅3D v'+version+'</title>') || entry.split('· v'+version).length!==3)throw Error('Version mismatch in index.html');
const html=entry.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="src/app.js"></script>',()=>'<script>\n'+js+'\n</script>');
const notices = (await Promise.all(['LICENSE','vendor/THREE-LICENSE.txt'].map(read))).join('\n\n');
await writeFile(new URL('../南舞浜駅3D.html', import.meta.url), html.replace(/<!doctype html>/i, tag => tag + '\n<!--\n' + notices + '\n-->'));
for(const block of out)new Function(block);
