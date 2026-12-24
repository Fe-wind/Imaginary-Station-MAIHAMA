export function buildVisualEffects(T,scene){
 // One bounded, non-shadow-casting draw call. Local rain is advected in
 // world space and is hidden inside the train, station roofs and tunnel.
 const count=960, span=25, height=13, offsets=Array.from({length:count},(_,i)=>{
  let x=Math.imul(i+1783,2654435761);
  const random=()=>{x=Math.imul(x^x>>>16,2246822507);return (x>>>0)/4294967296;};
  return [random()*span,random()*height,random()*span];
 });
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*6),3);
 geo.setAttribute('position',pos);pos.setUsage(T.DynamicDrawUsage);
 const material=new T.LineBasicMaterial({transparent:true,opacity:.34,color:0xbdcde4,depthWrite:false});
 const mesh=new T.LineSegments(geo,material);
 mesh.name='天候 / 雨';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 let fall=0,drift=0;
 const mod=(v,m)=>((v%m)+m)%m;
 function update(c,dt,t,covered){
  mesh.visible=t.rain>0&&!covered;
  if(!mesh.visible)return;
  fall=mod(fall+dt*t.fall,height);drift=mod(drift+dt*t.wind,span);
  const total=Math.ceil(count*t.rain),o=pos.array;
  const a=c.position.x-span/2,b=c.position.z-span/2,h=c.position.y-4;
  for(let i=0;i<total;i++){
   const s=offsets[i],j=i*6;
   o[j]=a+mod(s[0]+drift-a,span);o[j+1]=h+mod(s[1]-fall-h,height);o[j+2]=b+mod(s[2]-b,span);
   o[j+3]=o[j]+t.wind*.022;o[j+4]=o[j+1]-t.fall*.022;o[j+5]=o[j+2]+.025;
  }
  pos.needsUpdate=true;geo.setDrawRange(0,total*2);material.opacity=Math.min(1,(.19+.2*t.rain)*(t.rainOpacity??1));
 }
 return {update};
}
export function buildSurfaceControls(T,scene){
 const sets=new Map(),counts=new Map(),atlas=[],tint=new T.Color(),local=new T.Color();
 // Shared materials stay shared. Capture once, then always apply absolute
 // changes from originals, preserving A/B equality and avoiding drift.
 for(const root of scene.children){
  root.traverse(o=>{
   if(!o.isMesh&&!o.isSprite)return;
   let group=root.userData.train?'Train':'Landscape';
   for(let a=o;a;a=a.parent)if(a.userData.stationSurface){group='Station';break;}
   for(const m of [].concat(o.material??[])){
    if(sets.has(m)||(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial&&!m.isMeshBasicMaterial&&!m.isSpriteMaterial))continue;
    if(m.name?.match(/^train:.*(?:glass|windshield)/i))continue;
    const name=m.name||({MeshBasicMaterial:'表示材',MeshStandardMaterial:'PBR素材',MeshLambertMaterial:'拡散光素材',SpriteMaterial:'スプライト'}[m.type]??m.type);
    const key=group+':'+name, n=(counts.get(key)??0)+1;
    counts.set(key,n);
    const id=key+':'+n;
    const a={id,group,rough:m.roughness,metal:m.metalness,color:m.color?.clone(),glow:m.emissive?.clone(),emissive:m.emissiveIntensity,
      opacity:m.transparent?m.opacity:null,normal:m.normalMap&&m.normalScale?m.normalScale.clone():null,ao:m.aoMap?m.aoMapIntensity:null};
    sets.set(m,a);
    const defaults={};
    if(a.color&&Math.max(a.color.r,a.color.g,a.color.b)<=1)defaults.color='#'+a.color.getHexString();
    if(a.opacity!==null)defaults.opacity=a.opacity;
    if(a.glow)defaults.emissive='#'+a.glow.getHexString();
    if(a.rough!==undefined)defaults.roughness=a.rough;
    if(a.metal!==undefined)defaults.metalness=a.metal;
    if(a.emissive!==undefined)defaults.emissiveIntensity=a.emissive;
    if(a.normal)defaults.normalScale=1;
    if(a.ao!==null)defaults.aoMapIntensity=a.ao;
    if(Object.keys(defaults).length)atlas.push({id,label:name+(n>1?' '+n:''),group,defaults});
   }
  });
 }
 return {atlas,apply(v){
  tint.set(v.tint);
  for(const [m,a] of sets){
   const x=v.materials?.[a.id];
   if(a.rough!==undefined)m.roughness=x?.roughness??T.MathUtils.clamp(a.rough+v.rough+v['rough'+a.group]-(a.group==='Train'?0:v.wet*.29),0,1);
   if(a.metal!==undefined)m.metalness=x?.metalness??T.MathUtils.clamp(a.metal+v.metal+v['metal'+a.group],0,1);
   if(a.color)m.color.copy(a.color).multiply(tint).multiply(local.set(v['tint'+a.group]));
   if(m.name==='train:lamp')m.color.multiplyScalar(v.lamps*v.emissive);
   const parkWater=['水盤・池','鳥類園・静かな池','東京湾・さざ波'].includes(m.name);
   if(parkWater)m.color.multiply(local.set(v.waterTint));
   if(x?.color)m.color.set(x.color);
   if(a.opacity!==null)m.opacity=x?.opacity??a.opacity;
   if(a.glow){m.emissive.copy(a.glow);if(x?.emissive)m.emissive.set(x.emissive);}
   if(a.emissive!==undefined)m.emissiveIntensity=x?.emissiveIntensity??a.emissive*v.emissive;
   if(a.normal)m.normalScale.copy(a.normal).multiplyScalar(x?.normalScale??(parkWater?v.waterRough:1));
   if(a.ao!==null)m.aoMapIntensity=x?.aoMapIntensity??a.ao;
  }
 }};
}
