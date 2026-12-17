import {STATION_NAMES as N} from './station-names.js';
/**
 * Maihama | dimensions in metres. Walking surface y=0, Tokyo -z, Soga +z.
 * Cross-sections, source review and assumptions: see ../STATION.md.
 * No external assets. Materials and labels are synthesized once per scene.
 */
const sources = {
  floorplan: 'https://www.jreast.co.jp/estation/stations/1414.html',
  boarding: 'https://media.jreast.co.jp/articles/4998'
};
const bays = [
  {z:-48, dir:-1, stairs:false},
  {z:-24, dir:-1, stairs:true},
  {z: 30, dir: 1, stairs:true},
  {z: 54, dir: 1, stairs:false}
];
const sides = [-1,1];
const shaftZ = [-3,7];

export function buildStation(T,scene,{grey=false}={}) {
  const root = new T.Group();
  root.name='舞浜・3F 島式ホーム';
  root.userData.sources=sources;
  scene.add(root);
  const colliders=[];
  const obstacle=(x,z,w,d)=>colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const pbr=(name,options={})=>new T.MeshStandardMaterial({name,...options});
  const base=pbr('建築 / matte',{roughness:.87});
  const steel=pbr('金属 / satin',{metalness:.47,roughness:.44});
  const light=pbr('灯具',{emissive:0xfff7e7,emissiveIntensity:2.8});
  const cube=new T.BoxGeometry();
  const tube=new T.CylinderGeometry(.5,.5,1,8,1,false);
  const stacks=new Map();
  const axis=new T.Vector3(0,1,0),pos=new T.Vector3(),sz=new T.Vector3();
  const q=new T.Quaternion(),mx=new T.Matrix4(),color=new T.Color();
  const put=(shape,mat,c,cast)=>{
    const k=shape.id+':'+mat.id+':'+Number(cast);
    let s=stacks.get(k);
    if(!s){s={shape,mat,cast,m:[],col:[]};stacks.set(k,s)}
    mx.compose(pos,q,sz).toArray(s.m,s.m.length);
    color.set(c).toArray(s.col,s.col.length);
  };
  function box(x,y,z,w,h,d,c,mat=base,cast=false,ax=0,ay=0,az=0) {
    // Limit clip-space precision loss for long, narrow elements on mobile GPUs.
    if(d>36&&!ax&&!ay){
      const n=Math.ceil(d/24),len=d/n;
      for(let k=0;k<n;k++)box(x,y,z-d/2+(k+.5)*len,w,h,len,c,mat,cast,ax,ay,az);
      return;
    }
    pos.set(x,y,z);sz.set(w,h,d);
    if(ax||ay||az)q.setFromEuler(new T.Euler(ax,ay,az));else q.identity();
    put(cube,mat,c,cast);
  }
  function bar(x,y,z,xx,yy,zz,w,d,c,mat=steel,cast=false,shape=cube) {
    pos.set(xx-x,yy-y,zz-z);const span=pos.length();
    q.setFromUnitVectors(axis,pos.normalize());sz.set(w,span,d);
    pos.set((x+xx)/2,(y+yy)/2,(z+zz)/2);put(shape,mat,c,cast);
  }
  function pipe(x,y,z,xx,yy,zz,r,c,mat=steel) {
    bar(x,y,z,xx,yy,zz,r*2,r*2,c,mat,false,tube);
  }
  function finish(){
    for(const g of stacks.values()){
      const count=g.m.length/16;
      const obj=new T.InstancedMesh(g.shape,g.mat,count);
      obj.name='舞浜 / '+g.mat.name+' ×'+count;
      obj.instanceMatrix.array.set(g.m);
      obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(g.col),3);
      obj.castShadow=g.cast;obj.receiveShadow=g.mat!==light;
      obj.computeBoundingSphere();root.add(obj);
    }
  }
  let seed=3479;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const clay=grey||typeof document==='undefined';
  const m=clay?new Proxy({},{get:()=>base}):createSurfaces(T,pbr,rand);
  const atlas=clay?null:signAtlas(T,pbr,rand);
  const faces=new Map();
  function panel(mat,x,y,z,u,v,uv=[0,0,1,1],tint=0xffffff) {
    let o=faces.get(mat);
    if(!o){o={p:[],idx:[],uv:[],c:[]};faces.set(mat,o)}
    const j=o.p.length/3;
    color.set(tint);
    for(const [f,g] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      o.p.push(x+(u[0]*f+v[0]*g)/2,y+(u[1]*f+v[1]*g)/2,z+(u[2]*f+v[2]*g)/2);
      o.uv.push(f<0?uv[0]:uv[2],g<0?uv[1]:uv[3]);
      o.c.push(color.r,color.g,color.b);
    }
    o.idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  function finishPanels(){
    for(const [mat,g] of faces){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));
      geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3));
      geo.setIndex(g.idx);geo.computeVertexNormals();geo.computeBoundingSphere();
      const surface=mat.clone();surface.vertexColors=true;
      const obj=new T.Mesh(geo,surface);obj.name='舞浜 / '+mat.name;
      obj.receiveShadow=true;root.add(obj);
    }
  }
  function print(name,x,y,z,w,h,dir=1,lit=true) {
    if(atlas)panel(lit?atlas.board:atlas.label,x,y,z,[w*dir,0,0],[0,h,0],atlas.uvs[name]);
  }
  const pale=0xd9dad2,greyWall=0x8a9394,ink=0x253238;

  function slab(){
    // The four openings pass through both the floor and the structural deck.
    let from=-146;
    for(const end of [...bays.map(b=>b.z-5),146]){
      const d=end-from;
      box(0,-.726,(from+end)/2,3.60,1.44,d,greyWall,base,true);
      panel(m.stamp,0,0,(from+end)/2,[3.60,0,0],[0,0,-d],[0,-end/4.25,1,-from/4.25]);
      from=end+10;
    }
    for(const s of sides){
      box(s*3.65,-.726,0,3.70,1.44,292,greyWall,base,true);
      // Individual maintenance strips create aperiodic surface variation.
      for(let i=0;i<73;i++){
        const z=-144+i*4,t=rand()*.7+.1,l=rand();
        const shade=new T.Color().setScalar(.88+rand()*.12);
        panel(m.asphalt,s*3.23,0,z,[2.86,0,0],[0,0,-4],[t,l,t+.58,l+.80],shade);
        panel(m.wall,s*5.504,-.725,z,[0,0,-s*4],[0,1.44,0],[l,0,l+1,1],shade);
      }
      box(s*5.08,.002,0,.84,.016,292,pale);
      panel(m.edge,s*5.08,.011,0,[0,0,s*292],[s*.84,0,0],[0,0,146,1]);
      const boarding=-40*s,center=104*s;
      // 680 tiles per active platform face; distant stud relief is in the map.
      box(s*4.50,.008,boarding,.32,.020,204,0xb9953a);
      panel(m.tactile,s*4.50,.019,boarding,[0,0,s*204],[s*.32,0,0],[0,0,680,1]);
      tactileDetails(s,boarding);
      for(let car=1;car<=10;car++){
        const mid=boarding-110+car*20;
        const both=(s===1?car<=8:car>=3);
        for(const off of [-7.2,-2.4,2.4,7.2]){
          if(!atlas)continue;
          const z=mid+off;
          panel(atlas.label,s*4.14,.004,z,[0,0,s*3.55],[s*.39,0,0],atlas.uvs[both?'lane':'shortlane']);
          panel(atlas.label,s*3.70,.005,z,[0,0,s*.29],[s*.29,0,0],atlas.uvs.arrow);
          panel(atlas.label,s*4.90,.014,z,[0,0,s*.26],[s*.27,0,0],atlas.uvs['car'+car]);
          for(const t of sides)for(const shift of [.5,1.13,1.75]){
            panel(base,s*3.26,.003,z+t*shift*s,[0,0,s*.034],[s*1.37,0,0],undefined,t===-1&&both?0xd77841:0xc04861);
          }
        }
      }
      obstacle(s*5.09,center,.12,84);
      for(const y of [.14,.74,1.15])pipe(s*5.09,y,center-42,s*5.09,y,center+42,.029,pale);
      for(let j=0;j<=42;j++)box(s*5.09,.58,s*(62+2*j),.068,1.16,.06,greyWall,steel);
      for(let j=1;j<672;j++)if(j%16)box(s*5.09,.64,s*(62+j*.125),.026,1.0,.022,0xacb2af,steel);
      for(const y of [.14,.74,1.15])box(0,y,s*145.78,10.96,.055,.05,pale,steel);
      for(let j=0;j<=66;j++)box(-5.42+j*.164,.58,s*145.78,.041,1.16,.044,greyWall,steel);
      obstacle(0,s*145.78,11,.10);
    }
    // Deck expansion joints at transitions, isolated from actual openings.
    for(const z of [-100,-60,-40,-10,20,40,60,100]){
      box(0,.003,z,8.68,.006,.061,0x626664,steel);
      for(const t of sides)box(0,.007,z+.022*t,8.68,.006,.013,0xcacaca,steel);
    }
  }
  function tactileDetails(s,mid){
    if(clay)return;
    const dot=new T.CylinderGeometry(.0082,.012,.005,6,1,true);
    const top=new T.CircleGeometry(.0082,6);top.rotateX(-Math.PI/2);top.translate(0,.0025,0);
    // Shape the raised studs and the longitudinal bar in a single tile mesh.
    const coords=[];
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(const shape of [dot,top]){
      const p=shape.getAttribute('position');
      for(const k of shape.index.array)coords.push((i-2)*.064+p.getX(k),p.getY(k),(j-2)*.06+p.getZ(k));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();
    const stud=pbr('点字鋲 / 近景',{roughness:.71});
    for(let j=0;j<20;j++){
      const z=mid-102+5.1+j*10.2;
      const bumps=new T.InstancedMesh(geo,stud,34);
      for(let i=0;i<34;i++){
        bumps.setMatrixAt(i,mx.makeTranslation(0,0,(i-16.5)*.3));
        bumps.setColorAt(i,color.set(0xdaae47).multiplyScalar(.91+rand()*.13));
      }
      bumps.receiveShadow=true;
      bumps.computeBoundingSphere();
      const lod=new T.LOD();lod.name='点字ブロック / 近距離のみ立体';
      lod.position.set(s*4.50,.0215,z);lod.addLevel(bumps,0);lod.addLevel(new T.Group(),14);
      root.add(lod);
    }
    box(s*4.352,.021,mid,.008,.004,204,0xdeb242);
  }
  function canopy(){
    for(const s of sides){
      box(s*2.85,4.31,0,5.73,.11,288,0x8d9190,base,true,0,0,s*.1014);
      box(s*5.63,4.46,0,.16,.39,288,pale,steel,true);
      box(s*5.59,4.30,0,.2,.048,288,0x626b6c,steel);
      box(s*4.16,4.23,0,.24,.28,288,0x808585,steel,true);
      for(let i=0;i<29;i++){
        const x=.48+i*.177;
        box(s*x,3.94+x*.1014,0,.065,.062,288,0x747c7d,m.painted);
      }
      // Long cable trays and protective conduit below the folded canopy.
      for(const x of [2.68,3.06])box(s*x,3.73,0,.035,.097,288,0xb3b9b8,steel);
      for(const x of [2.78,2.87,2.96])box(s*x,3.728,0,.063,.064,288,0x404a4a);
      for(let z=-143.8;z<144;z+=.61)box(s*2.87,3.681,z,.403,.025,.049,0x999f9c,steel);
      for(let z=-144;z<=144;z+=8) {
        const x=2.15*s;
        obstacle(x,z,.39,.39);
        box(x,2.06,z,.28,4.12,.28,0xe4e5db,m.painted,true);
        box(x,.069,z,.39,.138,.39,0x848684,steel,true);
        box(x,.147,z,.33,.027,.33,0xbcbeba,steel);
        panel(base,x,.002,z,[.81,0,0],[0,0,-.79],undefined,0x626764);
        for(const j of sides){
          box(x+j*.117,1.6,z,.025,2.89,.291,0xd4d6d1,m.painted);
          if(z%16===0)print('pillar',x,1.61,z+.146*j,.24,.52,j,false);
          if(atlas)panel(atlas.label,x+.141*j,1.61,z,[0,0,-.24*j],[0,.52,0],atlas.uvs.pillar);
        }
        bar(0,3.80,z,5.65*s,4.37,z,.215,.134,0x939c9f,steel,true);
        for(const y of [-.114,.11])bar(0,3.80+y,z,5.65*s,4.37+y,z,.023,.243,pale,steel);
        bar(x,3.00,z,4.11*s,4.24,z,.13,.113,0xcacfcb,steel,true);
        bar(x,3.28,z,.45*s,3.77,z,.11,.105,0xaeb2b0,steel,true);
        box(x,3.18,z,.347,.288,.325,0xc2c6c4,steel);
        box(s*2.88,3.88,z,.066,.42,.042,0x797e7c,steel);
        box(s*2.88,3.65,z,.46,.047,.097,0xb3b6b1,steel);
        if(z%24===0){
          pipe(x-s*.211,.04,z,x-s*.211,3.17,z,.05,0xc0c7c5);
          pipe(x-s*.211,3.17,z,s*.28,3.61,z,.05,0xc0c7c5);
          for(const y of [.53,2.66])box(x-s*.174,y,z,.159,.035,.123,0x879392,steel);
        }
        if(z<144){
          for(const j of [1,3,5,7]){
            box(s*4.16,4.068,z+j,.183,.082,1.84,ink,steel);
            box(s*4.16,4.006,z+j,.125,.055,1.68,0xf9f9f4,light);
          }
          for(const t of sides)bar(s*.64,3.91,z+4+t*3.9,s*4.09,4.284,z+4-t*3.9,.028,.03,0x778184);
        }
      }
    }
    box(0,3.84,0,.79,.28,288,0xaeb4af,steel,true);
    box(0,3.699,0,.67,.023,288,0xb4aa92,m.painted);
    for(const z of [-121,-92,-63,-21,16,42,73,119]){
      // Station name boards face the tracks. Direction boards below span the aisle.
      box(0,2.97,z,.14,.86,3.43,ink,base,true);
      for(const s of sides) {
        if(atlas)panel(atlas.board,.071*s,2.97,z,[0,0,-3.34*s],[0,.784,0],atlas.uvs.station);
        box(0,3.62,z+s*1.15,.048,.65,.046,ink,steel);
        const x=s*3.82, i=s===1?0:1;
        box(x,3.03,z,2.63,.65,.14,ink,base,true);
        for(const t of sides){
          box(x+.95*t,3.75,z,.04,.99,.047,0x626c6e,steel);
          const reverse=z*s>60&&s===-t;
          print((reverse?'back':'track')+i,x,3.03,z+t*.072,2.55,.58,t);
        }
      }
    }
  }
  function access(){
    for(const {z,dir,stairs} of bays){
      const top=z+5*dir;
      obstacle(0,z,3.79,10.22);
      for(const s of sides){
        box(s*1.80,-1.65,z,.086,5.20,10,0x8d979a,base,true);
        box(s*1.80,.947,z,.12,.064,10.05,pale,steel);
        pipe(s*1.80,1.026,z-5,s*1.80,1.026,z+5,.032,0xd4d6d3);
        for(let j=0;j<=5;j++)box(s*1.80,.51,z-4.97+j*1.99,.123,1.03,.047,0xa8b3b4,steel);
        box(s*1.80,.22,z,.093,.064,10,0xd7b659,m.painted);
        box(s*1.747,-1.17,z,.033,.052,9.96,0xf4ecd9,light);
      }
      box(0,-.63,z-4.96*dir,3.65,3.16,.085,0xa5b2b4,base,true);
      // A recessed landing is visible below the parapet; no walkable concourse.
      box(0,-2.19,z-4.94*dir,3.53,.095,.12,0x5d6d73,steel);
      box(0,-3.24,z-5.63*dir,3.60,2.30,.06,0x566164);
      box(0,-4.27,z-5.21*dir,3.6,.065,1.14,0x899899);
      for(const x of [-1,1])box(x,-2.31,z-5.04*dir,.75,.046,.09,0xfffadc,light);
      pipe(-1.8,1.026,z-4.97*dir,1.8,1.026,z-4.97*dir,.036,0xafbfba);
      box(0,2.83,top,2.63,.81,.13,ink,base,true);
      for(const s of sides){
        print('exit',0,2.83,top+s*.067,2.55,.738,s);
        box(s*.95,3.52,top,.05,.82,.05,ink,steel);
      }
      // One escalator beside the stair, and a pair at each outer access.
      const runs=stairs?[[1.07,1.22],[-.64,2.13]]:[[-.88,1.52],[.88,1.52]];
      for(const [cx,w] of runs){
        const stair=stairs&&cx<0;
        for(let k=0;k<25;k++){
          const y=-.17*(k+1),tz=top-dir*(k+.5)*.391;
          box(cx,y-.098,tz,w,.196,.391,stair?0x8c8d88:0x505d60,stair?base:steel);
          box(cx,y+.005,tz-.152*dir,w,.012,.061,stair?0xe2d8af:0xe8bc4d);
          box(cx,y+.004,tz-.10*dir,w,.011,.027,0x222928);
          if(!stair)for(let t=-4;t<=4;t++)box(cx+t*w*.10,y+.002,tz,.013,.006,.36,0x2e3336);
          if(!stair)for(const s of sides)box(cx+w*s*.487,y+.005,tz,.022,.011,.37,0xe3ad37);
        }
        for(const s of sides) {
          const x=cx+s*(w/2+.025);
          if(!stair)bar(x,.40,top,x,-3.84,top-9.75*dir,.069,.96,0x7d979a,steel);
          else for(let k=0;k<9;k++)box(x,.43-k*.51,top-k*1.173*dir,.037,.98,.037,0xa4acac,steel);
          pipe(x,.94,top,x,-3.3,top-9.75*dir,.041,stair?0xc5caca:ink);
          pipe(x,.04,top,x,.94,top,.04,stair?0xbac3c1:ink);
        }
      }
      box(0,-4.33,z,3.6,.16,10,ink);
      panel(m.tactile,0,.008,top+.42*dir,[3.47,0,0],[0,0,-.3],[0,0,11,1]);
      for(let i=0;i<3;i++)box(0,.008,top+.037*dir+.05*i*dir,3.53,.018,.024,0x959896,steel);
    }
    for(const z of shaftZ){
      const dir=-Math.sign(z);
      obstacle(0,z,2.70,3.4);
      box(0,1.50,z,2.70,3,3.4,0xbfc8c5,steel,true);
      box(0,3.02,z,2.77,.13,3.47,0x858d8e,steel,true);
      box(0,1.14,z+dir*1.705,1.83,2.28,.04,ink);
      for(const s of sides){
        box(s*.43,1.098,z+dir*1.73,.85,2.196,.037,0x9da5a4,steel);
        box(s*.43,1.34,z+dir*1.751,.37,1.23,.018,0x273e46,steel);
        box(s*.43,1.34,z+dir*1.762,.3,1.16,.012,0x516770,steel);
        box(s*1.35,1.53,z,.035,2.36,2.96,0x596971,steel);
        for(const t of sides){
          box(s*1.374,1.53,z+t*.73,.021,2.29,1.376,0x66848a,steel);
          box(s*1.345,1.50,z+t*1.59,.089,3.01,.093,0x999e9e,steel);
        }
      }
      print('panel',0,2.54,z+dir*1.709,.383,.25,dir);
      print('lift',0,2.33,z-dir*1.706,2.42,.69,-dir);
      box(1.082,1.15,z+dir*1.71,.166,.45,.072,0x556062,steel);
      box(1.082,1.13,z+dir*1.749,.09,.087,.013,0xf2ce8e,light);
      panel(m.tactile,0,.008,z+dir*2.17,[1.82,0,0],[0,0,-.30],[0,0,6,1]);
    }
  }
  function endCabinets(){
    // Small case at each outer platform, based on the silhouette in JRE photos.
    for(const s of sides){
      const z=s*97;
      obstacle(0,z,1.23,.88);
      box(0,.94,z,1.23,1.88,.88,0xe4e4dc,m.painted,true);
      box(0,.055,z,1.15,.11,.91,ink,steel);
      box(0,1.884,z,1.24,.041,.91,0xababac,steel);
      for(const dir of sides)print('vendor',0,.983,z+dir*.442,1.09,1.736,dir);
      for(const dir of sides){
        box(dir*.616,1.01,z,.022,1.66,.8,s<0?0xeacb4a:0xc7ebef,m.painted);
        for(let i=0;i<6;i++)box(dir*.627,.22+.025*i,z,.015,.011,.55,0x637075,steel);
      }
    }
  }
  function viaduct(){
    for(const s of sides) {
      const x=s*7.15,hi=s<0?207:380,length=hi+380,mid=(hi-380)*.5;
      box(s*7.4,-1.87,mid,5.10,.76,length,greyWall,base,true);
      box(x,-1.41,mid,3.28,.20,length,0x433f38);
      for(let at=-380;at<hi;at+=20) {
        const dz=Math.min(20,hi-at),z=at+dz*.5;
        panel(m.ballast,x,-1.306,z,[3.28,0,0],[0,0,-dz],[0,0,1.41,8.60]);
        panel(m.wall,s*9.453,-.61,z,[0,0,s*dz],[0,1.82,0],[0,0,5,1]);
        for(const k of sides){
          const r=x+k*.566;
          box(r,-1.211,z,.136,.031,dz,0x6b5141,steel);
          box(r,-1.167,z,.036,.09,dz,0x895b3d,steel);
          for(const t of sides)panel(m.iron,r+t*.019,-1.166,z,[0,0,-dz*t],[0,.094,0],[0,0,10,1]);
          box(r,-1.12,z,.067,.038,dz,0x8c6750,steel);
          box(r,-1.103,z,.062,.006,dz,0xe9e7e1,m.head);
        }
      }
      // Concrete sleepers and toe fastenings close to the island.
      for(let i=-345;i<=345;i++){
        const z=.656*i;if(z>hi-.15)continue;
        box(x,-1.303,z,2.34,.153,.235,0x89827a);
        if(Math.abs(z)<152)for(const k of sides)
          box(x+k*.566,-1.217,z,.285,.033,.18,0x604331,steel);
      }
      box(s*9.55,-.61,mid,.19,1.82,length,greyWall,base,true);
      box(s*9.55,.32,mid,.232,.062,length,0x848d8c,steel);
      for(let z=-200;z<=200;z+=4)box(s*9.43,-.56,z,.104,1.8,.106,greyWall,steel);
      // A few acoustic panels visible at the ends, leaving the high view open.
      for(let j=0;j<7;j++){
        const z=s*(78+2*j);
        box(s*9.45,1.4,z,.095,2.20,1.98,0x868e8f,steel);
        box(s*9.37,1.40,z-1,.14,2.26,.104,0xbac0b9,steel);
        for(let k=0;k<15;k++)box(s*9.393,.38+k*.146,z,.044,.030,1.97,0x5c6666,steel);
        bar(s*9.33,.38,z-.93,s*9.33,2.45,z+.93,.047,.047,pale);
        bar(s*9.33,2.45,z-.93,s*9.33,.38,z+.93,.047,.047,pale);
      }
      box(x,3.95,mid,.019,.019,length,0x403934);
      for(let z=-360;z<=Math.min(360,hi);z+=30){
        box(s*9.58,2.57,z,.23,7.92,.23,0x818782,steel,true);
        box(s*9.58,-.54,z,.38,1.85,.38,0x8a8a84,base,true);
        box(s*6.89,-6.96,z,1.28,9.82,1.96,greyWall,base,true);
        box(s*4.78,6.31,z,9.57,.127,.17,0x6f797b,steel,true);
        box(s*4.78,5.67,z,9.57,.116,.179,0x687578,steel,true);
        for(let i=0;i<10;i++){
          const y=i%2?5.67:6.31;
          bar(s*.957*i,y,z,s*.957*(i+1),11.98-y,z,.057,.049,0x667375);
        }
        box(x,5.13,z,.056,1.12,.057,0x4d5551,steel);
        for(let i=0;i<5;i++)box(x,5.42-i*.075,z,.18,.041,.124,0xa4a69e,steel);
        bar(s*9.45,4.62,z,x,3.974,z,.055,.055,0x747c78);
        if(z+30>hi)continue;
        for(let j=0;j<5;j++){
          const a=4.66+.29*Math.cos(j*Math.PI*.4),b=4.66+.29*Math.cos((j+1)*Math.PI*.4);
          bar(x,a,z+6*j,x,b,z+6*j+6,.022,.022,0x3a3a36);
          box(x,(a+3.95)/2,z+j*6,.013,a-3.95,.013,0x444842);
        }
      }
    }
  }
  function surroundings(){
    // Massing only. Low-rise built edges, no invented landmarks or signage.
    box(0,-11.91,0,1080,.45,1080,0x696e60);
    for(const s of sides){
      box(s*21,-11.62,0,13,.15,720,0x545658);
      for(const t of sides)box(s*21+t*6.49,-11.5,0,.24,.26,720,0x939089);
      for(let z=-282;z<=282;z+=8)box(s*21,-11.53,z,.112,.021,3.67,0xc6bda6);
      for(const row of [0,1,2]){
        let z=-321;
        while(z<321){
          const d=14+rand()*21,w=13+rand()*16;
          const h=(row?8+rand()*12:6+rand()*7);
          const x=s*(44+row*46+rand()*11),mid=z+d*.5;
          z+=d+rand()*7+2;
          if(s===1&&!row&&mid>-206&&mid<-102)continue;
          const c=[0xaaa295,0x9c9992,0x999c9b,0xc9bfac,0xabaca5,0x9b8d80][Math.floor(rand()*6)];
          if(s===-1 && mid+d*.5>-167 && mid-d*.5<-34)continue;
          box(x,-11.68+h*.5,mid,w,h,d,c);
          box(x,h-11.54,mid,w+.36,.29,d+.4,0x827f79);
          box(x+w*.12,h-11.02,mid,w*.45,1.04,d*.44,0xa7a7a0);
          for(let y=3;y<h-.8;y+=3.4){
            box(x-s*(w*.5+.014),y-11.7,mid,.06,1.09,d-2.75,0x586466,steel);
            box(x,y-11.7,mid+d*.5+.015,w-2.21,1.02,.057,0x626e6c,steel);
            box(x,y-11.7,mid-d*.5-.015,w-2.21,1.02,.057,0x626e6c,steel);
          }
          if(!row)for(let j=-d/2+3;j<=d/2-3;j+=3.52)
            box(x-s*(w*.5+.05),-11.68+h/2,mid+j,.16,h,.23,c);
        }
      }
    }
    // Two arched roof profiles observed in JR East's 2021 extension photo.
    const cap=new T.CylinderGeometry(1,1,1,24,1,false,0,Math.PI);
    for(const [x,y,z,w,r,h,c] of [[46,1.55,-179,21,16,6.0,0xa4473c],[37,.48,-144,15,15,4.8,0xb89a85]]){
      box(x,(y-11.65)/2,z,w,y+11.65,r*2,0xa9a192);
      pos.set(x,y,z);sz.set(h,w,r);q.setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);put(cap,m.painted,c,false);
      for(const t of sides){
        pos.set(x+t*w*.479,y,z);sz.set(h+.08,.14,r+.1);put(cap,steel,0x706965,false);
      }
    }
  }
  slab();canopy();access();viaduct();endCabinets();surroundings();finish();finishPanels();
  if(grey)root.traverse(o=>{if(o.isMesh){o.material=pbr('無彩色',{color:0xbcbcbc});o.instanceColor=null;}});
  return {colliders,root};
}

// Close-up colour + height fields. The pores, grooves, paver boundaries,
// oxidation and aggregate are deterministic; no network or image files.
function createSurfaces(T,pbr,rand) {
  function canvas(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const a=c.getContext('2d',{willReadFrequently:true});
    paint(a,w,h);
    const tex=new T.CanvasTexture(c);
    tex.anisotropy=4;
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  function grain(a,n,spread){
    const im=a.getImageData(0,0,n,n);
    for(let i=0;i<im.data.length;i+=4){
      const d=(rand()+rand()-1)*spread;
      im.data[i]+=d;im.data[i+1]+=d;im.data[i+2]+=d;
    }
    a.putImageData(im,0,0);
  }
  function rough(name,map,roughness,bumpScale,metalness=0){
    return pbr(name,{map,bumpMap:map,bumpScale,roughness,metalness});
  }
  function paving(stamped) {
    const n=768, tex=canvas(n,n,a=>{
      a.fillStyle=stamped?'#a29f96':'#838582';a.fillRect(0,0,n,n);
      for(let j=0;j<520;j++){
        const x=rand()*n,y=rand()*n,r=rand()*71+8;
        const t=a.createRadialGradient(x,y,0,x,y,r);
        t.addColorStop(0,rand()>.5?'#3e39302d':'#efe9d52d');
        t.addColorStop(1,'#99999900');a.fillStyle=t;a.fillRect(x-r,y-r,r*2,r*2);
      }
      if(stamped){
        // A fan-bond impression, interleaved joints and worn top edges.
        const w=n/16, h=n/19;
        function p(i,j){return[(i+.5*(j&1))*w+Math.cos(j*2.1+i*.5)*3,j*h+Math.sin(i*1.9+j)*4]}
        for(let j=-1;j<=19;j++)for(let i=-1;i<=16;i++){
          const [x,y]=p(i,j),[xx,yy]=p(i+1,j),[u,v]=p(i-(j&1),j-1);
          a.beginPath();a.moveTo(x,y);a.quadraticCurveTo((x+xx)*.5,(y+yy)*.5-8,xx,yy);
          a.moveTo((x+xx)*.5, (y+yy)*.5-4);a.lineTo((x+xx)*.5+u%8-4,v-1);
          a.lineWidth=2.1;a.strokeStyle='#e5dcca76';a.stroke();
          a.lineWidth=1.35;a.strokeStyle='#3e3b36a0';a.stroke();
        }
      }
      for(let j=0;j<7;j++){
        a.strokeStyle='#3b3e404d';a.lineWidth=.75;a.beginPath();
        let x=rand()*n,y=rand()*n;a.moveTo(x,y);
        for(let i=0;i<22;i++)a.lineTo(x+=rand()*8-3,y+=rand()*10-1);
        a.stroke();
      }
      grain(a,n,stamped?22:40);
    });
    return rough(stamped?'型押しコンクリート':'アスファルト',tex,.93,stamped?.007:.004);
  }
  const ballast=canvas(512,512,(a,n)=>{
    a.fillStyle='#443e37';a.fillRect(0,0,n,n);
    for(let i=0;i<4750;i++){
      const x=rand()*n,y=rand()*n,r=rand()*5+3,ang=rand()*6.28;
      a.save();a.translate(x,y);a.rotate(ang);a.beginPath();
      a.moveTo(-r,-r*.6);a.lineTo(0,-r);a.lineTo(.8*r,-.35*r);a.lineTo(r,.65*r);
      a.lineTo(.25*r,r);a.lineTo(-.7*r,.5*r);a.closePath();
      a.strokeStyle='#292620';a.lineWidth=2.4;a.stroke();
      a.fillStyle=['#777470','#8d8177','#62594f','#716c6a','#666360','#524a42'][i%6];a.fill();
      a.beginPath();a.moveTo(-.9*r,-.6*r);a.lineTo(.15*r,-.1*r);a.lineTo(.8*r,-.3*r);
      a.strokeStyle='#d2b89882';a.lineWidth=1;a.stroke();a.restore();
    }
  });
  const iron=canvas(256,256,(a,n)=>{
    a.fillStyle='#9c6a4b';a.fillRect(0,0,n,n);
    for(let i=0;i<140;i++){
      a.fillStyle=rand()>.5?'#3a291c45':'#e3a45d20';
      a.fillRect(rand()*n,rand()*n,rand()*84+5,rand()*13+1);
    }
    grain(a,n,38);
  });
  const wall=canvas(512,512,(a,n)=>{
    a.fillStyle='#a4a39d';a.fillRect(0,0,n,n);
    for(let j=0;j<115;j++){
      const x=rand()*n,r=rand()**4*445+28;
      const g=a.createLinearGradient(0,0,0,r);
      g.addColorStop(0,'#514d4357');g.addColorStop(1,'#534f4100');
      a.fillStyle=g;a.fillRect(x,0,rand()*9+1,r);
    }
    a.fillStyle='#e1daca4a';a.fillRect(3,255,499,4);
    for(let j=0;j<4;j++){
      const x=rand()*n,y=rand()*n;
      a.fillStyle='#bfbcb472';a.fillRect(x,y,30+rand()*125,12+rand()*92);
    }
    grain(a,n,23);
  });
  const edge=canvas(512,512,(a,n)=>{
    a.fillStyle='#cfcfc6';a.fillRect(0,0,n,n);
    a.fillStyle='#cf6659';a.fillRect(0,0,512,81);
    for(let j=0;j<4;j++){
      const k=j*128;
      a.fillStyle='#645a51';a.fillRect(k,0,2.5,n);
      a.fillStyle='#f4ece4';a.fillRect(k+2.5,0,1.5,n);
    }
    for(let i=0;i<18;i++){a.fillStyle='#2b303411';a.fillRect(0,98+i*22,n,3)}
    grain(a,n,24);
  });
  const tactile=canvas(256,256,(a,n)=>{
    a.fillStyle='#c59932';a.fillRect(0,0,n,n);
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const x=(i+.5)*n/5,y=(j+.5)*n/5;
      a.beginPath();a.arc(x+.8,y+2,9.8,0,Math.PI*2);a.fillStyle='#82631e';a.fill();
      a.beginPath();a.arc(x,y,8.4,0,Math.PI*2);a.fillStyle='#dbad42';a.fill();
    }
    a.strokeStyle='#835b1c';a.lineWidth=3;a.strokeRect(0,0,n,n);
    a.fillStyle='#705228';a.fillRect(0,n-20,n,8);a.fillStyle='#f2c95f';a.fillRect(0,n-18,n,4);
    grain(a,n,20);
  });
  return {
    stamp:paving(true),asphalt:paving(false),
    wall:rough('高架床版 / 雨筋・補修跡',wall,.87,.012),
    ballast:rough('砕石',ballast,.94,.039),
    iron:rough('レール腹 / 酸化皮膜',iron,.75,.006,.48),
    head:pbr('レール頭頂面',{metalness:.89,roughness:.19}),
    edge:rough('縁端タイル',edge,.82,.005),
    tactile:rough('点状ブロック',tactile,.73,.005),
    painted:pbr('塗装鋼板',{metalness:.18,roughness:.57})
  };
}

// The pictograms, bilingual labels and lane markers are freshly typeset.
// Only the printed surfaces are flat: casings, supports and lights are solid.
function signAtlas(T,pbr,rand){
  const el=document.createElement('canvas');el.width=el.height=2048;
  const a=el.getContext('2d'), uvs={};
  const white='#fffef4',ink='#192630',red='#c52648',orange='#de671b';
  const fill=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(x,y,w,h)};
  const text=(s,x,y,n,c,max=1900,weight=700)=>{
    a.font=weight+' '+n+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,Arial,sans-serif';
    a.textAlign='center';a.textBaseline='middle';a.fillStyle=c;a.fillText(s,x,y,max);
  };
  function tile(name,x,y,w,h,color,draw) {
    a.save();a.translate(x,y);a.beginPath();a.rect(0,0,w,h);a.clip();
    fill(0,0,w,h,color);draw(w,h);a.restore();
    uvs[name]=[(x+2)/2048,1-(y+h-2)/2048,(x+w-2)/2048,1-(y+2)/2048];
  }
  tile('station',0,0,1402,333,white,(w,h)=>{
    fill(42,42,153,146,red);fill(54,54,129,122,white);
    text('JE',118,85,47,ink);text('07',118,140,63,ink);
    text(N.maihama.ja,w/2,73,129,ink);text(N.maihama.kana,w/2,167,46,ink);
    fill(0,202,w,53,'#398a47');fill(w/2-55,202,110,53,red);
    text(N.maihama.en,w/2,292,62,ink);
  });
  for(let i=0;i<2;i++){
    const col=i?'#f4adc7':'#8bd6ef';
    tile('track'+i,0,348+i*265,1072,250,col,(w,h)=>{
      fill(16,16,204,h-32,ink);text(String(i+1),117,125,185,white);
      text(i?N.kasai.ja+'・新木場・東京 方面':N.urayasu.ja+'・蘇我・西船橋 方面',644,83,71,ink,784);
      text(i?'for '+N.kasai.en+', Shin-Kiba & Tokyo':'for '+N.urayasu.en+', Soga & Nishi-Funabashi',644,179,43,ink,784,600);
    });
    tile('back'+i,1090,348+i*265,942,250,col,()=>{
      text('↶',100,124,182,ink,160);
      text(i?'東京方面は後方に停まります':'西船橋・蘇我方面は後方に停まります',551,86,55,ink,742);
      text(i?'Trains for Tokyo stop behind you':'Trains for Soga & Nishi-Funabashi stop behind you',551,174,39,ink,742,500);
    });
  }
  tile('pillar',1420,0,155,332,white,()=>{
    fill(0,0,155,16,red);fill(0,315,155,18,'#388152');
    [...N.maihama.ja].forEach((ch,i)=>text(ch,77,52+i*76,73,ink));text('JE 07',77,277,37,ink,137);
  });
  tile('exit',0,880,828,249,'#f4c739',()=>{
    text('↓',100,122,166,ink);text('改札口',482,79,95,ink);
    text('Ticket Gates   /   Exit',485,188,50,ink,609);
  });
  tile('lift',842,880,828,249,'#f4c739',()=>{
    text('⇅',92,122,144,ink);text('エレベーター',477,78,81,ink,625);
    text('Elevator     2F  •  3F',481,187,50,ink,609);
  });
  tile('panel',1592,0,443,332,ink,()=>{
    text('▼   3F',222,164,140,'#ffb759',385);
  });
  tile('lane',0,1147,1433,159,orange,(w,h)=>{
    fill(530,0,373,h,'#424b82');fill(903,0,530,h,red);
    for(const i of [0,1]){
      const x=i?945:27, c=i?red:orange;
      fill(x,25,103,106,white);text(i?'JE':'JM',x+52,78,47,c);
      text(i?'京葉線':'武蔵野線',x+247,50,50,white,203);
      text(i?'Keiyo Line':'Musashino Line',x+247,109,27,white,210);
      text(i?'↖':'↗',x+427,82,94,white);
    }
    text('降車スペース',716,51,50,white,332);text('Getting off space',716,111,30,white,329);
    for(let i=0;i<600;i++)fill(rand()*w,rand()*h,rand()*4,rand()*3,'#e1d4c648');
  });
  tile('shortlane',0,1320,1433,159,'#424b82',(w,h)=>{
    fill(0,0,520,h,red);fill(913,0,520,h,red);
    for(const x of [0,913]){text('JE　京葉線',x+257,53,53,white);text('Keiyo Line',x+257,110,32,white);}
    text('降車スペース',716,51,50,white,332);text('Getting off space',716,111,30,white,329);
  });
  tile('arrow',1690,886,208,202,white,()=>{text('↓',104,103,150,'#454c83')});
  for(let i=0;i<10;i++){
    tile('car'+(i+1),i*140,1499,127,128,'#ffc945',()=>{
      text(String(i+1),63,65,95,ink,116);
    });
  }
  tile('vendor',1451,1151,510,856,'#dce6e6',()=>{
    fill(16,15,478,381,'#334a53');fill(22,22,466,366,'#b3ced4');
    for(let i=0;i<3;i++){
      for(let j=0;j<10;j++){
        const x=34+j*45,y=32+120*i;
        const c=['#d63f50','#795c3e','#478867','#d99a39','#28698f','#306599'][Math.floor(rand()*6)];
        fill(x+6,y+2,15,13,'#eff6f2');fill(x,y+15,28,60,c);
        fill(x+6,y+14,4,56,'#ffffff6a');fill(x,y+32,28,21,'#ffffffc0');
        fill(x,y+92,28,11,'#21384d');fill(x+5,y+94,18,4,'#98f2c5');
      }fill(26,110+i*120,456,7,'#546c78');
    }
    fill(350,419,137,186,'#263342');fill(367,438,103,60,'#92bbbf');fill(404,530,37,38,'#bbc5cb');
    fill(46,656,419,129,'#384754');fill(55,678,401,90,'#182b3b');
    a.fillStyle='#54bac4';a.beginPath();a.arc(173,515,86,0,Math.PI*2);a.fill();
    text('水',173,514,104,white);
  });
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const board=pbr('照明付案内板',{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.55,roughness:.56});
  const label=pbr('掲示・路面の塗装',{map,roughness:.82});
  return {uvs,board,label};
}
