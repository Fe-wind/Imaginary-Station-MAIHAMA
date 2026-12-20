import {BORE_IN,BORE_LENGTH,RUN,EXPRESS_BORE,EXPRESS_RUN} from './ride.js';

// One continuous fictional bore. Its modelling origin, all the cast light
// pools and the fixtures are in the same tunnel-local coordinate system.
// No timer-driven flicker, curtain overlay, camera cut or moving lamps.
export function buildTunnel(T,scene){
  const root=new T.Group();
  root.name='帰路 / 照明のある隧道'; scene.add(root);
  const west=-9.34,east=-3.70,mid=(west+east)*.5, span=east-west;
  const lampPitch=14, sectionLength=56;
  const sun=scene.children.find(o=>o.isDirectionalLight);
  let daylight=sun?.intensity??4, lastSun=daylight;
  const glassPanes=[], sections=[];
  let foundGlass=false;

  // Small local, deterministic grain field for cast concrete and damp seams.
  const pixels=new Uint8Array(128*128);
  let seed=23;
  for(let i=0;i<pixels.length;i++)pixels[i]=(seed=Math.imul(seed,1664525)+1013904223)>>>24;
  const grain=new T.DataTexture(pixels,128,128,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=grain.needsUpdate=true;
  const material=new T.ShaderMaterial({
    name:'覆工 / 常設灯と坑口からの光',
    uniforms:{grain:{value:grain},ambient:{value:1},inside:{value:0}, lampScale:{value:1},
      skyColor:{value:scene.fog?.color||new T.Color(0xc3daeb)}},
    vertexShader:`
      varying vec3 bore, tint, face;
      varying float depth;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        bore=p.xyz; tint=instanceColor;
        face=normalize(mat3(instanceMatrix)*normal);
        vec4 view=modelViewMatrix*p;
        depth=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float ambient, inside, lampScale;
      uniform vec3 skyColor;
      varying vec3 bore,tint,face;
      varying float depth;
      void main(){
        float s=-bore.z;
        float edge=min(s,${BORE_LENGTH.toFixed(1)}-s);
        float mouth=1.-smoothstep(-1.,25.,edge);
        float side=step(${mid.toFixed(2)},bore.x);
        float loc=s-mix(9.,5.,side);
        float bay=floor(loc/14.+.5);
        float dz=abs(loc-bay*14.);
        float ly=bore.y-1.49;
        // Tubular luminaires in steel pans. Two falloffs: a broad pool on
        // the lining and a narrow reflector just around the luminous strip.
        float d=max(0.,dz-.83);
        float pool=1./(1.+.47*d*d+1.17*ly*ly);
        float close=1./(1.+10.*d*d+23.*ly*ly);
        vec3 lightColor=mix(vec3(.72,.90,1.),vec3(1.,.80,.56),
          step(5.5,mod(bay+side*2.,7.)));
        vec2 uv=vec2(s+.24*bore.x,bore.y+.4*bore.x);
        float noise=texture2D(grain,uv*vec2(.095,.018)).r-.5;
        float grit=texture2D(grain,uv*.59).r-.5;
        float joint=1.-smoothstep(.012,.032,abs(mod(s+1.75,3.5)-1.75));
        float wet=1.+noise*.33+grit*.29-.24*joint;
        float shade=.82+.18*face.y+.07*abs(face.x);
        vec3 lighting=vec3(.044,.065,.10)+lightColor*(.41*pool+.39*close);
        lighting+=ambient*mouth*vec3(.90,.90,.86)*(1.+.22*face.y);
        // Inside the tunnel, only the light fittings read. Keep the
        // physical shell as an occluder; do not brighten it with pools.
        vec3 col=mix(tint*lighting*wet*shade,vec3(.00005),smoothstep(-.7,1.3,edge));
        if(max(tint.r,max(tint.g,tint.b))>1.01) col=tint*lampScale;
        float haze=(1.-exp(-.000030*depth*depth))*(1.-.94*inside);
        col=mix(col,mix(skyColor,vec3(.009,.016,.026),max(inside,smoothstep(9.,45.,edge))),haze);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  // Section batches allow the near stretch to be submitted in a few draws.
  // Every bracket, lamp, crown rib, cable and fixture is real geometry.
  const cube=new T.BoxGeometry(),mat=new T.Matrix4(),color=new T.Color();
  let matrices=[],colors=[];
  function box(x,y,s,w,h,l,c,angle=0){
    const a=Math.cos(angle),b=Math.sin(angle);
    mat.set(a*w,-b*h,0,x,b*w,a*h,0,y,0,0,l,-s,0,0,0,1);
    mat.toArray(matrices,matrices.length);
    color.set(c).toArray(colors,colors.length);
  }
  function batch(start){
    const mesh=new T.InstancedMesh(cube,material,colors.length/3);
    mesh.name='隧道 / '+start+' m';
    mesh.instanceMatrix.array.set(matrices);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
    mesh.computeBoundingSphere();root.add(mesh);sections.push(mesh);
    matrices=[];colors=[];
  }
  function crown(s,length,offset,thickness,color){
    const steps=12;
    for(let k=0;k<steps;k++){
      const a=k*Math.PI/steps,b=(k+1)*Math.PI/steps;
      const ax=mid+(span*.5+offset)*Math.cos(a),ay=2.62+(2.49+offset)*Math.sin(a);
      const bx=mid+(span*.5+offset)*Math.cos(b),by=2.62+(2.49+offset)*Math.sin(b);
      box((ax+bx)*.5,(ay+by)*.5,s,Math.hypot(bx-ax,by-ay)+.10,thickness,length,color,Math.atan2(by-ay,bx-ax));
    }
  }
  const tube=new T.Color(2.80,3.70,4.12),warm=new T.Color(4.35,3.12,1.71);
  const amber=new T.Color(2.53,1.18,.21);
  for(let start=0;start<BORE_LENGTH;start+=sectionLength){
    const centre=start+sectionLength*.5;
    const length=sectionLength+.002;
    box(mid,-1.53,centre,span+.45,.43,length,0x444953);
    box(-7.15,3.95,centre,.035,.034,length,0x867462);
    for(const sign of [-1,1]) box(-7.15+sign*.566,-1.14,centre,.069,.072,length,0x8e8e94);
    crown(centre,length,.14,.30,0x66717c);
    for(const sign of [-1,1]){
      const x=sign===1?west:east;
      const trim=(off,y,s,w,h,l,c,rot)=>box(x+sign*off,y,s,w,h,l,c,rot);
      trim(-.17,.62,centre,.34,4.22,length,0x77818a);
      // A raised walkway on one side, a narrow cable trough on the other.
      const width=sign===1?.32:1.35;
      trim(width*.5,-.85,centre,width,1.06,length,0x484c54);
      trim(width*.5,-.27,centre,width,.10,length,0x899397);
      trim(width-.063,-.208,centre,.047,.025,length,0xe2ab46);
      for(const y of [.37,.475,.58,2.13,2.22])
        trim(.080,y,centre,.074,.057,length,y===.475?0xb57749:0x3b424a);
      trim(.067,.316,centre,.11,.048,length,0x727f88);
      for(let q=0;q<sectionLength;q+=lampPitch){
        const base=start+q, n=Math.round(base/lampPitch);
        const s=base+(sign===1?9:5);
        const bulb=(n+(sign===1?0:2))%7===6?warm:tube;
        for(const off of [0,7]){
          trim(.056,1.14,base+off,.12,3.03,.184,0x414c58);
          trim(.12,1.14,base+off,.025,3.03,.24,0x606e7c);
          trim(.135,.53,base+off,.038,.62,.103,0x929aa1);
          trim(.14,2.18,base+off,.03,.26,.104,0x929aa1);
        }
        // Offset the lamps on opposite sides so glow moves past both sets
        // of windows in turn. The steel clips frame a frosted diffuser.
        trim(.042,1.49,s,.083,.30,2.06,0x343e4a);
        trim(.093,1.49,s,.037,.208,1.96,0xa4b4bd);
        trim(.125,1.49,s,.045,.102,1.82,bulb);
        for(const j of [-1,1])trim(.149,1.49,s+j*.863,.018,.155,.029,0x9da5a6);
        trim(.067,1.84,s+.75,.061,.51,.059,0x59636b);
        if(n%3===1){
          const at=s-2.74;
          trim(.082,1.02,at,.14,.92,.56,0x343f4c);
          trim(.158,1.02,at,.036,.84,.485,0x6c7981);
          trim(.18,1.29,at,.023,.053,.153,amber);
          for(let k=0;k<4;k++)trim(.184,.70+.055*k,at,.025,.031,.29,0x293340);
        }

      }
    }
    for(let q=0;q<sectionLength;q+=14){
      crown(start+q,.23,-.050,.129,0x3f4a56);
      box(-7.15,4.56,start+q,.072,1.13,.091,0x777066);
      for(let j=0;j<4;j++)box(-7.15,4.34+j*.08,start+q,.204,.044,.135,0x9cabac);
    }
    for(const p of [0,BORE_LENGTH]){
      if(p===0?start!==0:start+sectionLength!==p)continue;
      // Concrete portal, projecting lip, stepped face and striped jambs.
      const side=p===0?-1:1;
      crown(p,1.12,.28,.66,0xa4a7a2);
      crown(p+side*.64,.21,.17,.39,0x868c91);
      for(const sign of [-1,1]){
        const x=sign===1?east:west;
        box(x+sign*.42,.58,p,.86,4.25,1.16,0xa4a7a2);
        // Wing walls support the portal and step down towards open track.
        box(x+sign*1.68,-4.63,p-side*1.3,1.84,14.02,3.65,0x797f7d);
        box(x+sign*1.67,2.42,p-side*1.3,1.94,.10,3.74,0xa3a8a6);
        for(let i=0;i<3;i++){
          const h=1.87-.62*i,at=p+side*(1.33+1.52*i);
          box(x+sign*.55,(h-1.76)*.5,at,.65,h+1.76,1.525,0x777e82);
          box(x+sign*.55,h,at,.77,.094,1.53,0xa7aeaa);
        }
        for(let k=0;k<7;k++)
          box(x-sign*.018,.10+k*.29,p+side*.55,.116,.284,.18,k%2?0xe9ac43:0x363e45);
      }
    }
    batch(start);
  }
  function update(ride,camZ=ride?.z??0){
    // Leave the portal on the far side of the station in the walking scene.
    // Exchange distant stretches only when neither mouth is in visual range.
    const express=ride?.service==='express';
    const gate=express?EXPRESS_BORE:BORE_IN;
    const length=express?EXPRESS_RUN:RUN;
    const origin=(!ride||ride.distance<600)?length:ride.originZ;
    root.position.z=gate+origin;
    const s=root.position.z-camZ;
    const edge=Math.min(s,BORE_LENGTH-s);
    const enclosed=ride?.service==='local'?0:T.MathUtils.smoothstep(edge,-2,9);
    root.visible=ride?.service!=='local'&&edge>-370;
    for(let n=0;n<sections.length;n++)
      sections[n].visible=Math.abs(s-(n+.5)*sectionLength)<(enclosed>.99?194:388);
    // Reduce outdoor direct light inside the tube. Re-observe the source
    // after a time-of-day switch so its exact intensity is restored on exit.
    if(sun){
      if(sun.intensity!==lastSun)daylight=sun.intensity;
      lastSun=sun.intensity=daylight*(1-.98*enclosed);
    }
    material.uniforms.inside.value=enclosed;
    material.uniforms.ambient.value=Math.min(1,daylight*.21);
    if(!foundGlass){
      const car=scene.children.find(o=>o.userData.train&&o.userData.track===2);
      if(car){
        const seen=new Set();
        car.traverse(o=>{
          if(o.material?.name==='train:glass'&&!seen.has(o.material)){
            glassPanes.push([o.material,o.material.opacity]); seen.add(o.material);
          }
        });
        foundGlass=true;
      }
    }
    // The outdoor station reflection is not a source of light underground.
    for(const [pane,alpha] of glassPanes)pane.opacity=alpha*(1-.55*enclosed);
    return enclosed;
  }
  return {root,update,setLampScale(v){material.uniforms.lampScale.value=v;}};
}
