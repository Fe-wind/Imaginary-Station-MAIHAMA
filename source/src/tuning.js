// One schema drives rendering, controls, validation and persistence. Values
// are offsets or multipliers over the artwork, so Defaults preserve the scene.
export const PANEL = [
 ['照明',[
  ['exposure','露出',.25,2.5,.01,1],['meter','視線による露出補正',0,2,.01,1],
  ['sun','太陽・月の強さ',0,2.5,.01,1],['azimuth','方位補正 (°)',-180,180,1,0],['elevation','高度補正 (°)',-45,60,1,0],
  ['sunTint','太陽・月の色','color','#ffffff'],['bounce','空と地面の反射光',0,3,.01,1],
  ['skyTint','空からの光の色','color','#ffffff'],['groundTint','地面からの光の色','color','#ffffff'],
  ['ibl','環境光・映り込み',0,3,.01,1],['shadowBias','影の接地補正',.35,2.5,.01,1],['shadow','影の濃さ',0,1,.01,.97],['softness','影の広がり',0,3,.01,1],
  ['lamps','駅・車内の照明',0,2.5,.01,1],['tunnelLamps','トンネル常設灯',0,2.5,.01,1],
 ]],
 ['マテリアル',[
  ...[['','全体'],['Station','駅'],['Train','車両'],['Landscape','公園・沿線']].flatMap(([id,label])=>[
   ['rough'+id,label+'の粗さ',-.6,.6,.01,0],['metal'+id,label+'の金属感',-.6,.6,.01,0],
   ['tint'+id,label+'の色','color','#ffffff'],
  ]),
  ['emissive','発光材の明るさ',0,3,.01,1],['glass','ガラスの透過率補正',-.6,.6,.01,0],
  ['reflection','ガラスの反射強度',0,3,.01,1],['clearGlass','窓の反射方式','choice',['既存設定','反射なし','リアルタイム反射']],
  ['waterTint','水面の色','color','#ffffff'],['waterReflection','水面の空の映り込み',0,2,.01,1],['waterGlint','水面のきらめき',0,3,.01,1],['waterRough','波の強さ',0,3,.01,1],['waterSpeed','波の速さ',0,3,.01,1],
 ]],
 ['物理・動き',[
  ['walk','歩行速度 (m/s)',.5,4,.05,2.15],['run','ダッシュ速度 (m/s)',1,8,.05,4.4],
  ['gravity','重力 (m/s²)',3,20,.01,9.81],['jump','ジャンプの高さ倍率',.1,1,.01,1],
  ['floorEase','段差に追従する速さ',6,40,1,25],['stride','足運びの速さ',.25,2,.01,1],
 ]],
 ['天候・空',[
  ['weather','天気のひな形','choice',['晴れ','曇り','霧','雨']],
  ['fog','霧の濃さ',0,5,.01,1],['fogTint','霧の色','color','#ffffff'],['cloud','雲の量',-1,1,.01,0],
  ['wind','風速 (m/s)',-16,16,.1,0],['rain','降雨量',0,1,.01,0],['fall','雨の落下速度 (m/s)',2,24,.1,13],
  ['rainOpacity','雨筋の見えやすさ',0,2.5,.01,1],['cloudLight','雲の明るさ',0,2.5,.01,1],
  ['horizonTint','地平線の色','color','#ffffff'],['zenithTint','頭上の空の色','color','#ffffff'],['sunDisc','太陽・月の見た目の強さ',0,2.5,.01,1],
  ['wet','濡れによる粗さ低下',0,1,.01,0],['sky','空の明るさ',0,2.5,.01,1],['skyColor','空の色','color','#ffffff'],
 ]],
 ['カメラ・描画',[
  ['period','時間帯','choice',['既存設定','朝','昼','夕方','夜']],
  ['fov','一人称・三人称の画角補正 (°)',-30,35,1,0],['eye','目線の高さ補正 (m)',-.35,.25,.01,0],
  ['sensitivity','視点の感度',.2,3,.01,1],['bob','歩行・列車の揺れ',0,2,.01,1],
  ['tpsDistance','TPSの距離倍率',.45,1.9,.01,1],['tpsHeight','TPSの高さ補正 (m)',-.3,.3,.01,0],
  ['drawDistance','描画距離 (m)',180,1500,10,780],['resolution','描画解像度倍率',.4,1.5,.05,1],
  ['viewMode','視点','choice',['既存設定','一人称','三人称']],
  ['pitch','見上げ・見下ろしの限界 (°)',25,87,1,71.62],
  ['near','手前の描画限界 (m)',.035,.23,.005,.095],['shadows','影の描画','choice',['オン','オフ']],
  ['tone','トーンマッピング','choice',['ACES','Neutral','Reinhard','AgX']],
 ]],
];
const definitions = PANEL.flatMap(([,rows])=>rows);
export const DEFAULT_TUNING = Object.freeze(Object.fromEntries(definitions.map(
 ([id,,a,b,,v])=>[id,a==='color'?b:a==='choice'?0:v])));
export function normalizeTuning(input={},materials=new Set()){
 const out={...DEFAULT_TUNING};
 for(const [id,,min,max] of definitions){
  if(!input || !Object.hasOwn(input,id))continue;
  const v=input[id];
  if(min==='color'){if(typeof v==='string'&&/^#[\da-f]{6}$/i.test(v))out[id]=v.toLowerCase();}
  else if(min==='choice'){if(Number.isInteger(v)&&v>=0&&v<max.length)out[id]=v;}
  else if(typeof v==='number'&&Number.isFinite(v))out[id]=Math.max(min,Math.min(max,v));
 }
 out.materials={};
 for(const [id,x] of Object.entries(input?.materials??{})){
  if(!materials.has(id)||!x||typeof x!=='object')continue;
  const m={};
  for(const k of ['roughness','metalness','opacity','emissiveIntensity','normalScale','aoMapIntensity']){
   if(typeof x[k]==='number'&&Number.isFinite(x[k]))m[k]=Math.max(0,Math.min(k==='emissiveIntensity'?8:k==='normalScale'||k==='aoMapIntensity'?3:1,x[k]));
  }
  for(const k of ['color','emissive'])if(typeof x[k]==='string'&&/^#[\da-f]{6}$/i.test(x[k]))m[k]=x[k].toLowerCase();
  if(Object.keys(m).length)out.materials[id]=m;
 }
 return out;
}
const weatherBase=[
 {cloud:0,sun:1,fog:1,rain:0,wet:0,wind:0},
 {cloud:.32,sun:.44,fog:1.2,rain:0,wet:0,wind:.7},
 {cloud:.21,sun:.48,fog:3.1,rain:0,wet:0,wind:.3},
 {cloud:.46,sun:.32,fog:1.85,rain:.58,wet:.65,wind:2.4},
];
const builtins=[
 ['標準',{}],
 ['雨の夜',{...weatherBase[3],weather:3,period:4,exposure:1.15}],
 ['澄んだ朝',{period:1,fog:.46,cloud:-.16}],
 ['撮影：柔らかい曇り',{...weatherBase[1],weather:1,bob:0,exposure:1.09,shadow:.65}],
];
export function createTuning(store,onChange,atlas=[],context=v=>v){
 const ids=new Set(atlas.map(m=>m.id));
 const normalize=v=>normalizeTuning(v,ids);
 const key='maihama.studio.v1', maxPresets=24;
 let data;try{data=JSON.parse(store?.getItem(key)??'null');}catch{}
 let draft=normalize(data?.draft), baseline=normalize(data?.baseline??context({...DEFAULT_TUNING}));
 let before=false, profiles=new Map();
 const listeners=new Set();
 if(Array.isArray(data?.profiles))for(const p of data.profiles.slice(0,maxPresets)){
  if(Array.isArray(p)&&validName(p[0]))profiles.set(p[0],normalize(p[1]));
 }
 function validName(s){return typeof s==='string'&&!!s.trim()&&s.length<=36;}
 function emit(){onChange(before?baseline:draft);for(const update of listeners)update();}
 function persist(){
  if(!store)return false;
  try{store.setItem(key,JSON.stringify({draft:context(draft),baseline,profiles:[...profiles]}));return true;}catch{return false;}
 }
 return {
  subscribe(fn){listeners.add(fn);},
  state:()=>({draft:normalize(draft),baseline:normalize(baseline),before,profiles:[...profiles.keys()]}),
  change(id,v){draft=normalize({...draft,...(id==='weather'?weatherBase[v]:null),[id]:v});before=false;emit();},
  changeMaterial(id,k,v){
   draft=normalize({...draft,materials:{...draft.materials,[id]:{...draft.materials[id],[k]:v}}});
   before=false;emit();
  },
  resetMaterial(id){
   const materials={...draft.materials};delete materials[id];
   draft=normalize({...draft,materials});before=false;emit();
  },
  compare(){before=!before;emit();},
  capture(){baseline=normalize(context(draft));before=false;emit();return persist();},
  reset(){draft=normalize();before=false;emit();},
  select(id){
   const v=id.startsWith('b:')?builtins[+id.slice(2)]?.[1]:profiles.get(id.slice(2));
   if(!v)return false;
   draft=normalize(v);before=false;emit();return true;
  },
  save(name){
   name=typeof name==='string'?name.trim():'';
   if(!validName(name)||(!profiles.has(name)&&profiles.size>=maxPresets))return null;
   profiles.set(name,normalize(context(draft)));return persist();
  },
  remove(name){if(!profiles.delete(name))return null;return persist();},
  persist,emit,
  exportPreset:()=>JSON.stringify({schema:'maihama-studio',version:1,tuning:context(draft)},null,2),
  importPreset(text){
   if(typeof text!=='string'||text.length>2097152)return false;
   let input;try{input=JSON.parse(text);}catch{return false;}
   if(input?.schema!=='maihama-studio'||input.version!==1||!input.tuning||
     !Object.keys(input.tuning).some(k=>Object.hasOwn(DEFAULT_TUNING,k)))return false;
   draft=normalize(input.tuning);before=false;emit();return true;
  }
 };
}
export function mountTuning(host,controller,atlas=[]){
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 const add=(parent,tag,text,cls)=>parent.appendChild(el(tag,text,cls));
 const action=(p,text,fn)=>{const b=add(p,'button',text);b.type='button';b.onclick=fn;return b;};
 const bar=add(host,'div',null,'tune-compare-bar');
 const toolbar=add(bar,'div',null,'tune-actions');
 const compare=action(toolbar,'変更前を表示',()=>{controller.compare();sync();});
 action(toolbar,'現在を比較基準に',()=>{note(controller.capture(),'比較基準に設定');sync();});
 compare.setAttribute('aria-keyshortcuts','B');
 compare.title='B：変更前／変更後を切替';
 const indicator=add(bar,'p',null,'tune-compare-label');
 const msg=add(host,'p',null,'tune-message');msg.setAttribute('role','status');
 const select=add(host,'select');select.setAttribute('aria-label','プリセット');
 const buttonRow=add(host,'div',null,'tune-actions');
 const name=add(host,'input');name.type='text';name.maxLength=36;name.placeholder='プリセット名';name.setAttribute('aria-label','プリセット名');
 const saveRow=add(host,'div',null,'tune-actions');
 action(saveRow,'名前をつけて保存',()=>{
  const n=name.value.trim(), key='u:'+n, exists=controller.state().profiles.includes(n);
  // Never silently replace the selected file preset with an accidental click.
  if(exists&&select.value!==key){msg.textContent='上書きするには、先に同名のプリセットを選んでください。';return;}
  const result=controller.save(n);note(result,'プリセットを保存');options(key);
 });
 action(saveRow,'選択中を削除',()=>{
  if(!select.value.startsWith('u:')){msg.textContent='自分で保存したプリセットのみ削除できます。';return;}
  note(controller.remove(select.value.slice(2)),'プリセットを削除');options();
 });
 action(buttonRow,'標準値に戻す',()=>{controller.reset();options();sync();status('標準値に戻しました。保存済みのプリセットはそのままです。');});
 action(buttonRow,'現在値を保存',()=>note(controller.persist(),'現在値を保存'));
 const file=add(host,'input');file.type='file';file.accept='.json,application/json';file.hidden=true;
 const portable=add(host,'div',null,'tune-actions');
 action(portable,'JSONを書き出す',()=>{
  const url=URL.createObjectURL(new Blob([controller.exportPreset()],{type:'application/json'}));
  const a=el('a');a.href=url;a.download='南舞浜駅3D_設定.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
 });
 action(portable,'JSONを読み込む',()=>file.click());
 file.onchange=async()=>{
  const f=file.files?.[0];
  try{
   if(!f)return;
   if(f.size>2097152||!controller.importPreset(await f.text())){status('対応する設定JSONを選んでください。');return;}
   options();sync();status('読み込みました。保持するには保存してください。');
  }catch{status('ファイルを読み込めませんでした。');}
  finally{file.value='';}
 };
 const inputs=new Map(), materialInputs=new Map();
 function status(s){msg.textContent=s;}
 function note(ok,label){status(ok===null?'1〜36文字の別の名前を入力してください（最大24件）。':ok?label+'しました。':label+'：このブラウザでは永続保存できません。残したい場合はJSONを書き出してください。');}
 function opt(p,label,value){const e=add(p,'option',label);e.value=value;}
 function options(id=''){select.replaceChildren();opt(select,'プリセットを選ぶ','');builtins.forEach(([label],i)=>opt(select,label,'b:'+i));for(const n of controller.state().profiles)opt(select,n,'u:'+n);select.value=id;}
 select.onchange=()=>{
  if(!controller.select(select.value))return;
  name.value=select.value.startsWith('u:')?select.value.slice(2):'';
  sync();status('プリセットを反映しました。');
 };
 for(const [group,rows] of PANEL){
  const details=add(host,'details',null,'tune-group');add(details,'summary',group);
  if(group==='マテリアル'&&atlas.length)mountMaterials(details);
  for(const [id,label,min,max,step] of rows){
   const row=add(details,'label',null,'tune-row');add(row,'span',label);
   const input=add(row,min==='choice'?'select':'input');input.dataset.tune=id;
   const out=add(row,'output');
   if(min==='choice')max.forEach((v,i)=>opt(input,v,String(i)));
   else if(min==='color')input.type='color';
   else{input.type='range';input.min=min;input.max=max;input.step=step;}
   input.oninput=()=>{
    const v=min==='color'?input.value:Number(input.value);
    controller.change(id,v);sync();
   };
   inputs.set(id,{input,out,min});
  }
 }
 function mountMaterials(parent){
  const details=add(parent,'details',null,'tune-group');add(details,'summary','個別マテリアル');
  add(details,'p','選択した素材だけ調整します。個別値は全体・カテゴリの補正に優先します。','keyhint');
  const filter=add(details,'select');filter.setAttribute('aria-label','素材カテゴリ');
  const choices=[['Station','駅'],['Train','車両'],['Landscape','公園・沿線']];
  choices.forEach(([id,label])=>opt(filter,label,id));
  const picker=add(details,'select');picker.setAttribute('aria-label','対象の素材');
  const fields=add(details,'div');
  let selected;
  const names={color:'ベース色',emissive:'発光色',roughness:'粗さ',metalness:'金属感',opacity:'不透明度',emissiveIntensity:'発光強度',normalScale:'凹凸の強さ',aoMapIntensity:'接触陰影の強さ'};
  function rows(){
   selected=atlas.find(m=>m.id===picker.value);fields.replaceChildren();materialInputs.clear();
   if(!selected)return;
   for(const [k,value] of Object.entries(selected.defaults)){
    const row=add(fields,'label',null,'tune-row');add(row,'span',names[k]);
    const input=add(row,'input'),out=add(row,'output'),isColor=typeof value==='string';
    input.type=isColor?'color':'range';
    if(!isColor){input.min=0;input.max=k==='emissiveIntensity'?8:k==='normalScale'||k==='aoMapIntensity'?3:1;input.step=.01;}
    input.oninput=()=>controller.changeMaterial(selected.id,k,isColor?input.value:Number(input.value));
    materialInputs.set(k,{input,out,value,id:selected.id});
   }
   action(fields,'この素材の個別値を戻す',()=>controller.resetMaterial(selected.id));
   sync();
  }
  function materials(){
   picker.replaceChildren();
   for(const m of atlas.filter(m=>m.group===filter.value))opt(picker,m.label,m.id);
   rows();
  }
  filter.onchange=materials;picker.onchange=rows;materials();
 }
 function sync(){
  const {before,draft,baseline}=controller.state();
  compare.setAttribute('aria-pressed',String(before));
  compare.textContent=before?'変更後に戻す':'変更前を表示';
  indicator.textContent=(before?'表示中：変更前':'表示中：変更後')+' ｜ Bで切替';
  for(const [k,{id,input,out,value}] of materialInputs){
   const v=(before?baseline:draft).materials?.[id]?.[k];
   input.value=String(v??value);out.textContent=v===undefined?'元の値':String(v);
  }
  for(const [id,{input,out,min}] of inputs){
   const v=(before?baseline:draft)[id];
   input.value=String(v);out.textContent=min==='choice'?'':String(v);
  }
 }
 options();sync();controller.subscribe(sync);
}
