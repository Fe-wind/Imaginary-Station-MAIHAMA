// A condensed ride, not a survey of the line. Metres, Tokyo along -Z.
// Green through-trusses: https://www.djq.jp/bridge_liblary/river_edo/tokyo_bridge_kyuedo007_jrkyuedogawa.php
// Track-level profiles: https://www.tawatawa.com/shindensha/1jm/page022.html
// Landmark: https://www.senyo.co.jp/kasai/giant_wheel.html
// Everything here is local procedural geometry. The parent drives the camera,
// train, fade and reset; this module never changes the scene's light or fog.
export function buildRideScenery(T, scene) {
  const root = new T.Group();
  root.name = '東京方 / 旧江戸川の車窓（短縮模型）';
  root.visible = false;
  scene.add(root);
  const start = -555, end = -805, far = -1205, river = -13.24;
  const both = [-1, 1];
  let seed = 142061;
  const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
  const pick = a => a[Math.floor(rand()*a.length)];
  const cube = new T.BoxGeometry();
  const foliage = new T.IcosahedronGeometry(1, 0);
  const matte = new T.MeshLambertMaterial({name:'沿線 / 街区・堤防',emissive:0x393637});
  const paint = new T.MeshStandardMaterial({name:'鉄橋 / 塗装鋼材',roughness:.53,metalness:.23});
  const lamp = new T.MeshBasicMaterial({name:'沿線 / 灯り',color:new T.Color(2.5,2.15,1.65)});
  const steel = 0x527e72, edge = 0x82a596, dark = 0x2b514b, wall = 0x979b96;
  const axis = new T.Vector3(0,1,0), pos = new T.Vector3(), size = new T.Vector3();
  const quat = new T.Quaternion(), matrix = new T.Matrix4(), tint = new T.Color();
  const batches = new Map(), sections = [];
  function put(shape, color, material) {
    const key = shape.id+':'+material.id;
    if (!batches.has(key)) batches.set(key,{shape,material,m:[],c:[]});
    const b = batches.get(key);
    matrix.compose(pos,quat,size).toArray(b.m,b.m.length);
    tint.set(color).toArray(b.c,b.c.length);
  }
  function box(x,y,z,w,h,d,c,m=matte) {
    pos.set(x,y,z); size.set(w,h,d); quat.identity(); put(cube,c,m);
  }
  function bar(x,y,z,u,v,r,w,d,c,m=matte) {
    pos.set(u-x,v-y,r-z);
    size.set(w,pos.length(),d);
    quat.setFromUnitVectors(axis,pos.normalize());
    pos.set((x+u)/2,(y+v)/2,(z+r)/2);
    put(cube,c,m);
  }
  function finish(name,nearZ,farZ) {
    const group = new T.Group();
    group.name = name;
    for (const {shape,material,m,c} of batches.values()) {
      const mesh = new T.InstancedMesh(shape,material,c.length/3);
      mesh.name = name+' / '+material.name;
      mesh.instanceMatrix.array.set(m);
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(c),3);
      mesh.castShadow = mesh.receiveShadow = material === paint;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    batches.clear();
    root.add(group);
    sections.push({group,nearZ,farZ});
    return group;
  }

  // Match the rail heads, catenary, parapet and approach slab at the join.
  function track(a,b,bridge) {
    const n = Math.ceil((a-b)/24), length = (a-b)/n;
    for (const s of both) {
      const x = s*7.15;
      for (let j=0;j<n;j++) {
        const z = a-(j+.5)*length;
        box(s*7.4,-1.87,z,bridge?5.8:5.1,.76,length,bridge?dark:wall);
        box(x,-1.41,z,3.28,.20,length,0x4c443b);
        for (const t of both) {
          box(x+t*.566,-1.184,z,.115,.089,length,0x84573e);
          box(x+t*.566,-1.12,z,.069,.04,length,0xd1cfca,paint);
          if (bridge) box(x+t*.403,-1.175,z,.084,.095,length,0x785239);
        }
        box(x,3.95,z,.019,.019,length,0x403934);
        if (!bridge) {
          box(s*9.55,-.61,z,.19,1.82,length,wall);
          box(s*9.55,.32,z,.232,.062,length,0x848d8c,paint);
        }
      }
      for (let z=a-.33;z>b;z-=.656) box(x,-1.303,z,2.34,.153,.235,bridge?0x716557:0x89827a);
      if (!bridge) {
        for (let z=a-2;z>b;z-=4) box(s*9.43,-.56,z,.104,1.8,.106,0x858a87);
        for (let z=a-10;z>b;z-=30) {
          box(s*9.58,2.57,z,.23,7.92,.23,0x818782,paint);
          box(s*9.58,-.54,z,.38,1.85,.38,0x8a8a84);
          box(s*6.89,-6.96,z,1.28,9.82,1.96,wall);
          for (const y of [5.67,6.31]) box(s*4.78,y,z,9.57,.126,.17,0x687578);
          for (let j=0;j<10;j++) {
            const y = j%2?5.67:6.31;
            bar(s*.957*j,y,z,s*.957*(j+1),11.98-y,z,.057,.049,0x667375);
          }
          bar(s*9.45,4.62,z,x,3.974,z,.055,.055,0x747c78);
          box(x,5.13,z,.056,1.12,.057,0x4d5551);
          for (let j=0;j<5;j++) box(x,5.42-j*.075,z,.18,.041,.124,0xb2b6ab);
        }
      }
    }
  }
  for (let z=-360;z>far;z-=6) for (const s of both) {
    const x=s*7.15, a=4.66+.29*Math.cos(z*Math.PI/15), b=4.66+.29*Math.cos((z-6)*Math.PI/15);
    bar(x,a,z,x,b,z-6,.022,.022,0x3a3a36);
    box(x,(a+3.95)/2,z,.013,a-3.95,.013,0x444842);
  }
  finish('架線',-360,far);
  track(-380,start,false);
  finish('舞浜側の高架',-380,start);
  track(end,far,false);
  finish('葛西側の高架',end,far);
  track(start,end,true);

  // Three through spans, open Warren sides and flanged diagonal members.
  // Keep a clear view over the wind screen from a seated/standing side window.
  const span=(start-end)/3, bay=span/10, base=-1.47, top=7.98;
  for (let i=0;i<=3;i++) {
    const z=start-i*span;
    box(0,-8.96,z,18.8,11.9,3.9,0x8d9087);
    box(0,-12.89,z,20,1.95,4.85,0x606a66);
    box(0,-2.95,z,22.45,1.32,4.58,0xb3b6ac);
    for (const s of both) box(s*10.42,-2.17,z,1.63,.38,2.53,0x293f3f);
    if(i===3) break;
    for (const s of both) {
      const x=s*10.58, mid=z-span/2;
      box(x,base,mid,.67,1.12,span-.12,steel,paint);
      box(x,base+.57,mid,.82,.09,span-.11,edge,paint);
      box(x,top,mid,.56,.67,span-2*bay,steel,paint);
      box(x,top+.35,mid,.69,.065,span-2*bay,edge,paint);
      for (let j=0;j<10;j++) {
        const a=z-j*bay, b=a-bay, y=j%2?top:base, h=j%2?base:top;
        const w=j===0||j===9?.55:.37;
        bar(x,y,a,x,h,b,.43,w,steel,paint);
        // Flange ridges, splice plate, washers and bolted joint covers.
        for(const f of both) {
          const dy=f*w*.331, dz=f*w*.375*(h>y?1:-1);
          bar(x,y+dy,a+dz,x,h+dy,b+dz,.54,.054,f<0?dark:edge,paint);
        }
        const yy=y+(h-y)*.34, zz=a-bay*.34;
        bar(x-s*.233,yy-.4,zz+(h>y?.35:-.35),x-s*.233,yy+.4,zz-(h>y?.35:-.35),.043,w+.02,dark,paint);
        for(const f of both)for(const r of [-1,0,1]) {
          const t=.34+r*.024;
          box(x-s*.266,y+(h-y)*t+.067*f,a-bay*t+.075*f*(h>y?1:-1),.044,.043,.043,edge,paint);
        }
        if (j%2) {
          box(x,top-.24,a,.66,.99,1.17,steel,paint);
          bar(x,top,a,s*7.8,top-1.69,a,.195,.25,edge,paint);
          if (j<9) bar(x,top,a,-x,top,a-2*bay,.15,.14,steel,paint);
        } else {
          box(x,base+.49,a,.68,1.24,1.49,steel,paint);
          box(s*5.2,-1.87,a,10.4,.62,.51,dark);
        }
        const p=a-bay/2;
        box(s*9.74,-.49,p,.085,.86,bay-.025,0x8d9e9f,paint);
        for(let f=0;f<5;f++) box(s*9.681,-.79+f*.159,p,.05,.038,bay-.03,0x576f72);
        box(s*9.74,.01,p,.133,.095,bay,0xbfcac6,paint);
        for(let f=0;f<4;f++) box(s*9.61,-.652,a-f*bay/4,.104,1.49,.104,0x627980,paint);
      }
    }
    for(let j=1;j<10;j+=2) {
      const a=z-j*bay;
      box(0,top,a,21.26,.44,.33,steel,paint);
      if(j%4===1) for(const s of both) {
        box(s*7.15,6.28,a,.079,3.08,.079,0x454e4b);
        for(let f=0;f<5;f++) box(s*7.15,5.12+f*.109,a,.22,.065,.17,0xe1e4df);
      }
    }
  }
  finish('旧江戸川 / 連続する緑のトラス',start,end);

  // Low-rise edges, a waterside path on either bank, planting and revetments.
  function tree(x,z,h,ground=-11.67) {
    box(x,ground+h*.25,z,h*.055,h*.5,h*.06,0x4d4433);
    const c=pick([0x3b5945,0x536740,0x626d40,0x53693e,0x365242,0x58694c]);
    for (let j=0;j<3;j++) {
      pos.set(x+(j-1)*h*.184,ground+h*(j===1?.76:.57),z+h*(rand()-.5)*.24);
      size.set(h*(.24+rand()*.118),h*(.30+rand()*.12),h*.34);
      quat.setFromAxisAngle(axis,rand()*Math.PI);
      put(foliage,c,matte);
    }
  }
  function block(x,z,w,d,h) {
    const color=pick([0xa79e8d,0x959896,0xc7c1b5,0xa49483,0xb9b9b2]);
    box(x,h/2-11.7,z,w,h,d,color);
    box(x,h-11.55,z,w+.42,.34,d+.45,0x8a8881);
    box(x+.11*w,h-10.86,z,w*.45,1.17,d*.4,0xb1b3a9);
    for (let k=3;k<h-1;k+=3.35) {
      box(x-Math.sign(x)*(.5*w+.014),k-11.7,z,.06,1.24,d-3,0x535f60);
      for(const f of both) box(x,k-11.7,z+f*(d*.5+.013),w-2,1.28,.06,0x5b6a70);
    }
    if(Math.abs(x)<92) for(let j=-d/2+3;j<d/2;j+=3.48)
      box(x-Math.sign(x)*(.5*w+.05),h/2-11.68,z+j,.17,h,.26,color);
  }
  box(0,-12.12,-547.5,1080,.86,15,0x696e60);
  box(0,-12.12,-1015,1080,.86,420,0x617358);
  for (const f of both) {
    const shore=f===1?start:end;
    box(0,-12.35,shore+f*2.5,990,2.16,5,0x686f6d);
    box(0,-11.21,shore+f*3.3,990,.15,6.6,0xb6b4ab);
    box(0,-10.94,shore+f*.38,990,.5,.54,0xd2cdbb);
    box(0,-10.87,shore+f*11,990,1.71,10,0x77834d);
    for (let x=-240;x<=240;x+=5.6) {
      if(Math.abs(x)<15||Math.abs(x-67)<16) continue;
      if(rand()<.79) tree(x,shore+f*(17+rand()*13),3.5+rand()*6);
      if(rand()<.43) tree(x+2,shore+f*(32+rand()*9),6+rand()*9);
    }
    for (let x=-235;x<=235;x+=18) {
      box(x,-12.49,shore-f*.18,.53,1.79,.44,0x606767);
      if(Math.abs(x)<15||Math.abs(x-67)<14) continue;
      box(x,-8.74,shore+f*5,.125,5,.125,0x5f6662);
      box(x,-6.12,shore+f*5,.31,.24,.31,0xffefd3,lamp);
    }
    for (let j=0;j<8;j++) {
      const x=f*(108+j*18);
      block(x,-462+rand()*53,14+rand()*3,24+rand()*10,12+rand()*28);
    }
  }
  for (const s of both) {
    for(let j=0;j<6;j++) {
      block(s*(41+rand()*5),-357-j*23,17+rand()*4,16+rand()*6,7+rand()*11);
      block(s*(97+rand()*6),-358-j*23,21,19,13+rand()*12);
    }
    for(let j=0;j<29;j++) tree(s*(20+rand()*6),-352-j*5.25,4+rand()*7);
    for(let j=0;j<31;j++) tree(s*(20+rand()*23),-838-j*6,6+rand()*10);
  }
  for(let j=0;j<13;j++) block(111+j*13,-885-rand()*48,10+rand()*3,26+rand()*12,14+rand()*31);
  for(let j=0;j<104;j++) tree(-56-rand()*195,-844-rand()*116,7+rand()*12);
  finish('両岸の遊歩道・公園・街区',-336,-1052);

  // The parallel road viaduct sits upstream, to the right toward Tokyo.
  for(let z=-362;z>=-1082;z-=20) {
    box(67,-3.43,z,24,1.49,20,0x687577);
    box(67,-2.61,z,24.5,.23,20,0xb1ada5);
    for (const s of both) {
      box(67+s*12,-1.99,z,.45,1.11,20,0xb5b5ac);
      box(67+s*11.9,-1.32,z,.17,.16,20,0xe0dfce);
      box(67+s*11.6,1.86,z,.14,7.92,.14,0x777c7b);
      bar(67+s*11.6,5.8,z,67+s*10,6.33,z,.14,.145,0x858684);
      box(67+s*9.65,6.33,z,.95,.14,.36,0xffe4b2,lamp);
    }
    if(z%60===-2) {
      box(67,-9.42,z,14,10.6,3.83,0x8a8981);
      box(67,-4.91,z,22,1.48,4.19,0x9f9d95);
    }
  }
  finish('舞浜大橋 / 並走する道路',-352,-1092);
  const traffic=both.map(s=>{
    for(let i=0;i<20;i++) {
      const x=67+s*(3+rand()*6),z=-353-i*37-rand()*13,truck=rand()<.43;
      if(truck) {
        box(x,-.64,z,2.46,2.66,7.62,0xe1dfd7);
        box(x,-.95,z+s*4.86,2.31,2.16,2.03,pick([0x31828b,0xc4bfb0,0x4c6489]));
        box(x,-.55,z+s*4.86,2.35,.52,1.62,0x344853);
      } else {
        box(x,-1.94,z,1.96,.74,4.83,pick([0x4b585d,0xf2f1e5,0x9c4437,0xddd9d0]));
        box(x,-1.35,z,1.68,.51,2.49,0x49595c);
        box(x,-1.05,z,1.71,.11,2.41,0xbebeb9);
      }
    }
    return finish('湾岸線の車列',-218,-1280);
  });

  // A scaled distant landmark with paired rims, crossed spokes and cabins.
  const wheel=(u,v,w=0)=>[-141+.68*u+.733*w,16.2+v,-928-.733*u+.68*w];
  const line=(a,b,r,c)=>bar(...a,...b,r,r,c);
  for(const s of both) {
    for(const t of both) line(wheel(0,0,s*2.5),wheel(t*10,-27.8,s*6),.84,0xa8abad);
    line(wheel(-6,-16,s*4.5),wheel(6,-16,s*4.5),.45,0xdee1e2);
  }
  line(wheel(0,0,-4.5),wheel(0,0,4.5),2.2,0xd2d2c7);
  const rim=(i,r,w)=>wheel(Math.cos(i*Math.PI/34)*r,Math.sin(i*Math.PI/34)*r,w);
  for(let i=0;i<68;i++) {
    for(const s of both) {
      line(rim(i,25,s*.95),rim(i+1,25,s*.95),.26,0xc6cacb);
      line(rim(i,24,s*.95),rim(i+1,25,s*.95),.126,0xc6cacb);
      if(i%2===0) line(wheel(0,0,s*1.86),rim(i,24,s*.95),.095,0xa6b0af);
    }
    line(rim(i,24,0),rim(i+1,24,0),.17,0xd2d2cb);
    const [x,y,z]=rim(i,25,0);
    box(x,y-.44,z,1.12,.93,1.12,0x556873);
    box(x,y-.95,z,1.12,.42,1.12,0x9b433c);
    box(x,y+.09,z,1.19,.17,1.19,0xd5b3a5);
  }
  finish('上舞浜方面 / 遠景の観覧車',-900,-956);

  for(const [x,z,c] of [[-42,-594,0xa64339],[-56,-751,0x428561],[-105,-694,0xa54435],[35,-634,0xc08a39]]) {
    box(x,river+.34,z,1.52,.83,1.52,c);
    box(x,river+1.24,z,.26,1.49,.26,c);
    box(x,river+2.05,z,.28,.21,.28,0xffb13b,lamp);
  }
  finish('航路標識',start,end);
  // Small workboat with a low wake, moving upriver as the train passes.
  box(0,.28,0,14.8,1.11,4.27,0x304750);
  box(0,.91,0,15,.27,4.34,0xd9d8c8);
  box(1.35,1.55,0,6.5,1.08,3.53,0xd0cbc0);
  box(1.35,2.32,0,5.86,.7,3.37,0x384e58);
  box(1.35,2.74,0,6.45,.21,3.76,0xf2eae1);
  for(const s of both) {
    for(let i=-1;i<=1;i++) box(1.35+i*1.79,2.32,s*1.71,.2,.72,.17,0xe5e0d5);
    bar(7,.07,s*1.84,-11,.07,s*3.25,.12,.41,0xb1c8ce);
    bar(-11,.055,s*3.25,-19,.055,s*4.84,.08,.24,0x88a9ae);
  }
  box(-1,3.96,0,.13,2.57,.13,0xe9e8de);
  box(-1,4.65,0,.14,.14,2.13,0xe1e0d8);
  box(-4.6,1.74,0,1.3,1.52,1.21,0xba5a43);
  const boat=finish('川を行く小型船',start,end);
  boat.rotation.y=.27;
  const water=makeRiver(T,rand);
  water.position.set(0,river,(start+end)/2);
  root.add(water);

  // Distance as a clock keeps all the moving pieces in sync with pause, seek
  // and replay. No new timers, animation loops or off-screen render targets.
  function update({z,waves}) {
    root.visible = z < -151;
    if (!root.visible) return;
    for (const {group,nearZ,farZ} of sections)
      group.visible = z<nearZ+378 && z>farZ-378;
    const t=(-z-680)/31.25;
    water.visible = z<start+378 && z>end-378;
    water.material.uniforms.phase.value=t*(waves?.rate??1)+(waves?.offset??0);
    boat.position.set(-69+t*3.21,river+.049*Math.sin(t*1.92),-666-t*.89);
    traffic.forEach((lane,i)=>{lane.position.z=both[i]*t*14;});
  }
  return {root,update};
}

// Two mipmapped wave fields with a sky-coloured Fresnel term, a glint aligned
// with lighting.js and a distorted reflection of the parallel road viaduct.
function makeRiver(T,rand) {
  const noise = new Uint8Array(256*256*2);
  for(let i=0;i<noise.length;i++) noise[i]=Math.floor(rand()*256);
  const tex = new T.DataTexture(noise,256,256,T.RGFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=tex.needsUpdate=true;
  const material=new T.ShaderMaterial({
    name:'夕方の旧江戸川 / さざ波',fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),field:{value:tex},phase:{value:0}},
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 world;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 world;
      uniform sampler2D field;
      uniform float phase;
      void main(){
        vec2 p=world.xz;
        vec2 w=texture2D(field,(p*vec2(2.3,.56)+phase*vec2(.73,.36))/256.).rg-.5;
        vec2 b=texture2D(field,(p*vec2(.72,.25)+phase*vec2(-.33,.14))/256.).rg-.5;
        vec2 f=texture2D(field,(p*vec2(6.3,1.34)+phase*vec2(1.76,-.64))/256.).rg-.5;
        vec2 slope=(w+.62*b+.78*f)*vec2(.215,.129);
        vec3 eye=normalize(cameraPosition-world);
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 ref=reflect(-eye,n);
        vec3 sun=normalize(vec3(.83,.286,-.48));
        float facing=clamp(dot(sun,ref),0.,1.);
        float fresnel=pow(1.-max(0.,dot(eye,n)),3.);
        vec3 deep=vec3(.039,.123,.158);
        vec3 sky=mix(vec3(.224,.356,.55),vec3(.85,.696,.57),exp(-9.*max(ref.y,0.)));
        sky+=vec3(.63,.29,.07)*pow(facing,8.);
        vec3 col=mix(deep,sky,.18+.48*fresnel);
        col+=vec3(1.,.65,.24)*(.62*pow(facing,60.)+4.9*pow(facing,850.));
        float bridge=1.-smoothstep(11.,13.,abs(p.x+ref.x*9.81/max(.04,ref.y)-67.));
        col=mix(col,vec3(.083,.135,.143),bridge*.62);
        col*=.76+.24*smoothstep(0.,9.,125.-abs(p.y+680.));
        col*=.72+.28*smoothstep(9.,13.,abs(p.x+31.));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  });
  const water = new T.Mesh(new T.PlaneGeometry(1020,250),material);
  water.rotation.x=-Math.PI/2;
  water.name='旧江戸川 / 水面';
  return water;
}
