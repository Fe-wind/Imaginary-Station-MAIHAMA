import {STATION_NAMES as N} from './station-names.js';
// Local + express continuation, in world metres (Tokyo = -Z).
// JR East: https://www.jreast.co.jp/chiba/news/pdf/pre1704_bsl.pdf
// Station lengths, approaches and artwork are for this fictional ride.
// JRTT: https://www.jrtt.go.jp/corporate/public_relations/asset/HP_keiyoarakawa_announcement.pdf
// JRCPC, 1984: https://jcmanet.or.jp/bunken/wp-content/uploads/1984/jcma-1984_11.pdf#page=45
// 845.6 m ≈ 846 m. Seven spans, Warren trusses below deck, central
// 110 m Langer girder above deck. Gradients and lateral offsets simplified.
export function buildExpressScenery(T,scene){
  const root=new T.Group(), colliders=[],sections=[];
  root.name='葛西臨海公園・荒川放水路橋りょう';root.visible=false;scene.add(root);
  const both=[-1,1], center=-2040, A=2970, B=3816, mid=-5.05, river=-17.6;
  let seed=9061;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const cube=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,0);
  const plain=new T.MeshLambertMaterial({name:'臨海線・外景',emissive:0x17191c});
  const metal=new T.MeshStandardMaterial({name:'臨海線・鋼材',roughness:.57,metalness:.19});
  const station=new T.MeshStandardMaterial({name:'葛西臨海公園・屋根下',roughness:.83,emissive:0x282827});
  const glow=new T.MeshBasicMaterial({name:'湾岸の光',color:new T.Color(1.85,1.8,1.7)});
  const lights=new T.MeshBasicMaterial({name:'観覧車の灯り'});
  const axis=new T.Vector3(0,1,0),p=new T.Vector3(),sz=new T.Vector3();
  const q=new T.Quaternion(),matrix=new T.Matrix4(),tint=new T.Color(),batch=new Map();
  const steel=0x637b88,gray=0x999e9c,white=0xd7dedb,blue=0x266785;
  function put(c,m=plain,shape=cube){
    const key=shape.id+':'+m.id;
    if(!batch.has(key))batch.set(key,{m,shape,a:[],b:[]});
    const {a,b}=batch.get(key);
    matrix.compose(p,q,sz).toArray(a,a.length);tint.set(c).toArray(b,b.length);
  }
  function box(x,y,z,w,h,d,c,m,shape){
    p.set(x,y,z);sz.set(w,h,d);q.identity();put(c,m,shape);
  }
  function rod(x,y,z,u,v,r,w,c,m,thick=w){
    p.set(u-x,v-y,r-z);sz.set(w,p.length(),thick);q.setFromUnitVectors(axis,p.normalize());
    p.set((u+x)/2,(v+y)/2,(r+z)/2);put(c,m);
  }
  function finish(name,from,to,service=null,range=396){
    const g=new T.Group();g.name=name;
    for(const {shape,m,a,b} of batch.values()){
      const o=new T.InstancedMesh(shape,m,b.length/3);
      o.instanceMatrix.array.set(a);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b),3);
      o.castShadow=o.receiveShadow=m===station||m===metal;o.computeBoundingSphere();g.add(o);
    }
    batch.clear();root.add(g);sections.push({g,from,to,service,range});return g;
  }
  function obstacle(x,z,w,d){colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});}
  // Only the near rail and its passengers stay fixed. The station and its
  // other three tracks follow the selected path between a pair of turnouts.
  function road(a,b,x,u){
    const span=b-a;
    function lane(off,y,w,h,c,m){
      p.set((x+u)/2+off,y,-(a+b)/2);sz.set(w,h,Math.hypot(span,u-x)+.001);
      q.setFromAxisAngle(axis,Math.atan2(x-u,span));put(c,m);
    }
    lane(0,-1.414,3.25,.19,0x554f47);
    for(const s of both){
      lane(s*.566,-1.19,.115,.10,0x79533c);
      lane(s*.566,-1.12,.069,.04,0xcbcaca,metal);
    }
    const n=Math.round(span/.68);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n;
      box(x+t*(u-x),-1.303,-a-t*span,2.32,.151,.211,i%5?0x8b8580:0x77716b);
    }
    lane(0,3.95,.022,.022,0x423a38);
    lane(0,4.66,.021,.021,0x433e3a);
    for(let i=0;i<span;i+=6)box(x+i*(u-x)/span,4.305,-a-i,.018,.71,.018,0x454747);
  }
  const ease=(d,lo,hi)=>T.MathUtils.smoothstep(d,lo,hi);
  function tracks(begin,end,service=null){
    const island=service!==null,express=service==='express',bridge=begin>=A&&begin<B;
    const width=d=>ease(d,1610,1850)*(1-ease(d,2210,2470));
    const opp=d=>7.15-10.1*ease(d,2240,2640)+5.6*ease(d,B,3920);
    function layout(d){
      const k=island?width(d):0, shift=express?4.8*k:0;
      const l=-7.15+shift,r=opp(d)+shift;
      const margin=bridge?3.35:2.5;
      return {l,r,u:l-4.8*k,v:r+4.8*k,L:l-4.8*k-margin,R:r+4.8*k+margin};
    }
    const count=Math.ceil((end-begin)/12),step=(end-begin)/count;
    for(let i=0;i<count;i++){
      const a=begin+i*step,b=a+step,z=-(a+b)/2,k=layout(a),h=layout(b);
      road(a,b,k.l,h.l);road(a,b,k.r,h.r);
      if(island){road(a,b,k.u,h.u);road(a,b,k.v,h.v);}
      const left=Math.min(k.L,h.L),right=Math.max(k.R,h.R);
      box((left+right)/2,-1.875,z,right-left,.76,step,bridge?steel:gray);
      for(const side of ['L','R']){
        const x=k[side],u=h[side],w=bridge?.15:.19;
        rod(x,bridge?-.78:-.69,-a,u,bridge?-.78:-.69,-b,w,bridge?steel:gray,plain,bridge?1.38:1.62);
        rod(x,bridge?-.04:.15,-a,u,bridge?-.04:.15,-b,w+.05,white,metal,.075);
        for(let j=0;j<4;j++)box(x+(u-x)*j/4,-.6,-a-j*step/4,.14,1.57,.12,steel);
      }
      if(i%3===0){
        const w=k.R-k.L,c=(k.L+k.R)/2;
        if(!bridge){
          box(c,-7.14,-a,Math.min(7.8,w*.6),10.1,2.4,gray);
          box(c,-2.96,-a,w*.91,1.53,3.25,gray);
        }
        for(const x of [k.L,k.R])box(x,2.61,-a,.211,8.04,.21,0x7f898c,metal);
        for(const y of [5.85,6.43])box(c,y,-a,w,.12,.15,steel);
        for(let j=0;j<16;j++)rod(k.L+w*j/16,j%2?5.85:6.43,-a,k.L+w*(j+1)/16,j%2?6.43:5.85,-a,.066,steel);
        for(const x of island?[k.u,k.v,k.l,k.r]:[k.l,k.r]){
          box(x,5.21,-a,.08,1.28,.078,steel);
          for(let j=0;j<4;j++)box(x,5.55-j*.09,-a,.19,.058,.19,white);
          rod(x,4.84,-a,x+.72,4,-a,.05,steel);
        }
      }
    }
    finish('高架・架線 '+begin,begin,end,service);
  }
  for(const [a,b] of [[1101,1380],[1380,1610],[2470,2720],[2720,A],[A,3270],[3270,3540],[3540,B],[B,3920]])tracks(a,b);
  for(const s of ['local','express'])for(const [a,b] of [[1610,1850],[1850,2210],[2210,2470]])tracks(a,b,s);

  // A ten-car canopy, a teal wave fascia and original aquarium motifs.
  // Canvas is used only for paint, signage and tile relief on real geometry.
  const face=new T.PlaneGeometry(1,1);
  const label=(name,w,h,draw)=>{
    if(typeof document==='undefined')return station;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const c=cv.getContext('2d');
    const print=(text,x,y,size,color,weight='700',max=w)=>{
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
      c.font=weight+' '+size+'px "Noto Sans CJK JP","Yu Gothic",Meiryo,sans-serif';
      c.fillText(text,x,y,max);
    };
    draw(c,print);
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,name});
  };
  function sign(mat,x,y,z,w,h,dir,front=false){
    p.set(x,y,z);sz.set(w,h,1);
    q.setFromAxisAngle(axis,front?(dir===1?0:Math.PI):dir*Math.PI/2);put(0xffffff,mat,face);
  }
  function nameboard(s){
    return label('葛西臨海公園・駅名標',1024,288,(c,print)=>{
      c.fillStyle='#faf9ef';c.fillRect(0,0,1024,288);
      c.fillStyle='#b92447';c.fillRect(24,22,124,121);c.fillRect(0,174,1024,44);
      c.fillStyle='#fff';c.fillRect(32,61,108,73);
      print('JE',86,44,35,'white');print('06',86,100,66,'#161f2e');
      print(N.kasai.ja,565,65,88,'#172735');
      print(N.kasai.kana,565,135,39,'#1b2935','500');
      print(N.kasai.en,512,252,49,'#1b2935');
      print(s===1?N.maihama.ja:'新 木 場',125,196,31,'#fff');print(s===1?'新 木 場':N.maihama.ja,896,196,31,'#fff');
      print('KEIYO  LINE',512,196,24,'#fff');
    });
  }
  const mural=label('公園の水辺',1024,192,(c,print)=>{
    const sea=c.createLinearGradient(0,0,0,192);sea.addColorStop(0,'#62c0cb');sea.addColorStop(1,'#0c4678');
    c.fillStyle=sea;c.fillRect(0,0,1024,192);
    for(let i=0;i<9;i++){
      c.beginPath();c.moveTo(0,20*i);
      for(let x=0;x<=1024;x+=8)c.lineTo(x,i*20+10*Math.sin(x*.024+i*.2));
      c.strokeStyle='rgba(222,252,255,.17)';c.lineWidth=3;c.stroke();
    }
    for(let i=0;i<18;i++){
      const x=24+rnd()*975,y=20+rnd()*150,a=5+rnd()*18;
      c.fillStyle=i%3===1?'#a9e0dc':'#d2f4ee';c.beginPath();c.ellipse(x,y,a,a*.31,-.12,0,Math.PI*2);c.fill();
      c.beginPath();c.moveTo(x+a*.80,y-2);c.lineTo(x+a*1.43,y-a*.48);c.lineTo(x+a*1.43,y+a*.35);c.fill();
    }
  });
  const platformNumber=both.map(s=>label('番線標',768,160,(c,print)=>{
    c.fillStyle='#172b39';c.fillRect(0,0,768,160);c.fillStyle='#bb2543';c.fillRect(0,0,135,160);
    print(s===-1?'2':'1',67,84,113,'white');
    print(s===-1?'新木場・東京方面':N.maihama.ja+'・蘇我方面',448,55,54,'white');
    print(s===-1?'for Shin-Kiba & Tokyo':'for '+N.maihama.en+' & Soga',448,119,32,'#dfe8e4','500');
  }));
  const exit=label('改札口',512,128,(c,print)=>{
    c.fillStyle='#f8ca32';c.fillRect(0,0,512,128);print('↓  出口    Exit',256,66,72,'#172936');
  });
  const boarding=label('乗車位置',384,130,(c,print)=>{
    c.fillStyle='#a32c48';c.fillRect(0,0,384,130);print('乗 車 口',192,46,54,'white');print('Boarding area',192,102,29,'white');
  });
  const tactile=label('点字タイル',128,128,(c)=>{
    c.fillStyle='#dbad3b';c.fillRect(0,0,128,128);
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      c.beginPath();c.arc(13+25*i,13+25*j,5.6,0,Math.PI*2);c.fillStyle='#8f6929';c.fill();
      c.beginPath();c.arc(12+25*i,12+25*j,4.6,0,Math.PI*2);c.fillStyle='#efca4c';c.fill();
    }
    c.strokeStyle='#a3792f';c.strokeRect(0,0,128,128);
  });
  function floorLabel(mat,x,y,z,w,d,dir,repeat=1){
    if(mat.map){mat.map.wrapS=T.RepeatWrapping;mat.map.repeat.x=repeat;}
    p.set(x,y,z);sz.set(d,w,1);
    q.setFromEuler(new T.Euler(-Math.PI/2,0,dir*Math.PI/2));put(0xffffff,mat,face);
  }
  box(0,-.723,center,11,1.43,264,gray,station);
  for(let i=0;i<132;i++){
    const z=center-131+2*i;
    for(const x of [-3.2,0,3.2])box(x,-.007,z,3.185,.014,1.986,pick([0x948e82,0x968f84,0x97938c,0x8f8b83]),station);
  }
  for(const s of both){
    const info=nameboard(s),back=nameboard(-s);
    const stand=(x,z,postY,dir,mat,scale=1)=>{
      box(x,postY,z,.13,.895*scale,3.13*scale,0x314654,metal);
      sign(mat,x+dir*.068,postY,z,3.02*scale,.85*scale,dir);
      if(Math.abs(x)<5)sign(back,x-dir*.068,postY,z,3.02*scale,.85*scale,-dir);
      for(const f of both){
        box(x,postY/2-.218,z+f*1.21*scale,.092,postY-.42,.096,0x6e797c,metal);
        box(x,.054,z+f*1.21*scale,.23,.108,.21,gray);
      }
    };
    for(let i=0;i<264;i++){
      box(s*5.08,.001,center-131.5+i,.84,.018,.99,i%3?0xd3d1c6:0xc9c9c1,station);
    }
    for(let i=0;i<8;i++)floorLabel(tactile,s*4.49,.018,center-115.5+33*i,.32,33,s,110);
    for(let i=-5;i<5;i++)for(const off of [-7.2,-2.4,2.4,7.2]){
      const z=center+10+20*i+off;
      floorLabel(boarding,s*4.07,.015,z,.255,.78,s);
      for(const f of both)box(s*3.62,.005,z+f*.75,1.18,.009,.039,0xb53550);
    }
    for(const y of [.15,.74,1.14])box(0,y,center+s*131.76,10.93,.054,.065,white,metal);
    for(let i=0;i<=72;i++)box(-5.4+.15*i,.594,center+s*131.76,.039,1.16,.042,gray);
    for(const e of both){
      const z=center+e*118;
      for(const y of [.18,.77,1.11])box(s*5.19,y,z,.055,.051,27.5,white,metal);
      for(let i=-13;i<=13;i++)box(s*5.19,.56,z+i,.062,1.13,.069,gray);
    }
    // Separate ribs, fascia, cable runs, roof lights and seaward wind baffles.
    for(let i=0;i<13;i++){
      const z=center-96+i*16;
      box(s*2.885,4.27,z,5.79,.125,16,0xb2bcbb,station);
      box(s*5.69,4.196,z,.18,.404,16,blue,metal);
      box(s*5.715,4.064,z,.17,.051,16,0x86d9d6);
      for(let k=0;k<19;k++)box(s*(.15+k*.298),4.17,z,.08,.083,16,0x9aacab,station);
      for(const x of [2.9,3.08,4.45])box(s*x,3.84,z,.092,.11,16,0x6c7a83,metal);
      for(let k=0;k<4;k++){
        box(s*4.45,3.75,z-6+k*4,.256,.108,3.65,0x5c6c72,metal);
        box(s*4.45,3.682,z-6+k*4,.176,.048,3.48,0xf5fff7,glow);
      }
      box(s*14.28,.245,z,.13,1.06,16,0x2d7692);
      sign(mural,s*14.205,.249,z,7.92,1.016,-s);
      for(const d of [-6,6])sign(mural,s*14.205,.249,z+d,3.94,1.016,-s);
      for(const d of [-8,-4,0,4])box(s*14.15,.14,z+d,.11,1.6,.093,white,metal);
      if(i%2===0)stand(s*14.13,z,1.38,-s,back,1.22);
    }
    for(let k=-13;k<=13;k++){
      const z=center+k*8,x=s*2.07;
      box(x,2,z,.29,4,.29,white,station);
      box(x,.14,z,.416,.28,.416,0x687c86,metal);
      box(x,1.63,z,.31,.65,.31,blue,station);
      box(x,1.88,z,.318,.071,.318,0x9cdadb);
      obstacle(x,z,.416,.416);
      box(s*2.85,4.016,z,5.71,.21,.236,0x687b80,metal);
      rod(x,2.94,z,s*4.25,4,z,.155,white,station);
      rod(x,3.16,z,s*.11,4,z,.123,white,station);
      if(k%4===0){
        const x=s*3.29;
        for(const t of both){
          sign(platformNumber[s===-1?0:1],x,2.943,z+t*.071,1.952,.412,t,true);
          box(x+t*.67,3.52,z,.037,.71,.035,0x687278,metal);
        }
        box(x,2.94,z,2,.452,.135,0x243845,station);
      }
    }
    for(let i=-4;i<=4;i++){
      const z=center+4+i*24,x=s*2.07;
      stand(x,z,1.66,s,info);
      obstacle(x,z,.23,3.16);
    }
  }
  // Two stair wells recessed into the slab are represented by enclosures.
  for(const dir of both){
    const z=center+dir*28;
    obstacle(0,z,3.1,9.2);
    box(0,.61,z,3.08,1.22,9.17,0x347084,station);
    for(const s of both){
      sign(mural,s*1.547,.646,z,9.12,1.025,s);
      box(s*1.50,1.25,z,.123,.12,9.27,white,metal);
      sign(exit,0,2.75,z+4.62*s,1.8,.45,s,true);
      for(const t of both)box(t*.68,3.47,z+4.62*s,.038,1.02,.042,steel);
    }
    box(0,1.23,z,2.84,.045,9.07,0x233844);
    for(let i=0;i<4;i++)box(0,1.255,z+dir*(4.39-i*.36),2.62,.035,.046,0xebe2ae);
  }
  for(const dz of [-87,-53,-9,9,53,87]){
    const z=center+dz;obstacle(0,z,1.49,3.57);
    for(const s of both){
      for(let k=0;k<6;k++){
        box(.395*s,.441,z-1.44+k*.576,.545,.096,.54,k%2?blue:0x328ba4,station);
        box(.14*s,.735,z-1.44+k*.576,.088,.55,.54,0x327c95,station);
      }
      for(const t of both)box(.41*s,.218,z+1.22*t,.169,.43,.11,steel,metal);
    }
  }
  const island=finish('JE 06  葛西臨海公園・島式ホーム',1908,2172);

  function tree(x,z,h){
    box(x,-11.64+h*.27,z,.063*h,h*.54,.064*h,0x615441);
    const color=pick([0x385a4e,0x477060,0x53694b,0x697742,0x425d43]);
    for(let i=-1;i<=1;i++)box(x+i*h*.21,-11.64+h*(i===0?.77:.57),z+(rnd()-.5)*h*.33,h*.31,h*(.32+.08*rnd()),h*.36,color,plain,leaf);
  }
  function building(x,z,w,d,h){
    const side=Math.sign(x),wall=pick([0xb4b4a8,0xa1988e,0xb7b6b7,0xc6bdab,0x919a9e]);
    box(x,-11.68+h*.5,z,w,h,d,wall);box(x,-11.47+h,z,w+.53,.36,d+.58,0x969d9e);
    box(x+w*.17,-10.4+h,z,w*.39,1.98,d*.24,0xabb1b4);
    for(let i=2.8;i<h-1;i+=3.36){
      box(x-side*(w*.5+.02),i-11.6,z,.058,1.42,d-1.67,0x536368);
      for(const s of both)box(x,i-11.6,z+s*(d*.5+.019),w-2,1.35,.062,0x546772);
      if(rnd()<.44)box(x-side*(w*.5+.079),i-11.65,z+(rnd()-.5)*(d-5),.073,1.13,2.52,0xf4d6a1,lights);
    }
    for(let t=-d/2+2;t<d/2;t+=3.72)box(x-side*(w*.5+.057),h*.5-11.63,z+t,.139,h,.224,wall);
  }
  for(const [a,b] of [[1340,1650],[1650,1960],[1960,2270],[2270,2580],[2580,A],[B,4200]]){
    box(0,-12.3,-(a+b)/2,1120,1.32,b-a,0x657a55);
    for(let d=a+5;d<b-5;d+=7){
      tree(-23-rnd()*15,-d,6+rnd()*10);tree(22+rnd()*12,-d,5+rnd()*10);
      for(let j=0;j<3;j++)tree(-55-rnd()*128,-d+rnd()*8,7+rnd()*11);
    }
    for(let d=a+19;d<b-14;d+=35){
      building(96+rnd()*24,-d,26,21+rnd()*9,13+rnd()*49);
      building(149+rnd()*47,-d-3,24,27,20+rnd()*47);
      if(a>2300)building(-87-rnd()*27,-d,28,27,14+rnd()*9);
    }
    if(a>=1650&&a<2300){
      box(-49,-11.56,-(a+b)/2,8,.18,b-a,0x99978b);
      for(let i=a+7;i<b;i+=14){
        box(-45,-8.2,-i,.128,6.8,.128,steel);box(-45,-4.78,-i,.48,.21,.48,0xffefc1,glow);
      }
    }
    finish('葛西臨海公園・街区と緑地 '+a,a,b);
  }
  // A single source-sized waterfront wheel (111 m diameter, 68 cabins).
  // https://www.senyo.co.jp/kasai/giant_wheel.html
  const wheel=(u,v,w=0)=>[-147+.284*u+.959*w,49.86+v,-2242+.959*u-.284*w];
  const spoke=(a,b,w,c,m)=>rod(...a,...b,w,c,m);
  const rim=(i,r,w=0)=>wheel(r*Math.cos(i*Math.PI/34),r*Math.sin(i*Math.PI/34),w);
  for(const s of both){
    for(const f of both)spoke(wheel(0,0,4*s),wheel(f*24,-61.51,13*s),1.66,white,metal);
    spoke(wheel(-17,-44,10*s),wheel(17,-44,10*s),.74,gray);
  }
  spoke(wheel(0,0,-7),wheel(0,0,7),3.47,0xbdc4c4,metal);
  for(let k=0;k<68;k++){
    for(const s of both){
      spoke(rim(k,55.5,1.91*s),rim(k+1,55.5,1.91*s),.51,white);
      spoke(rim(k,53.6,1.9*s),rim(k+1,55.5,1.9*s),.19,gray);
      if(k%2===0)spoke(wheel(0,0,s*3.76),rim(k,53.6,s*1.9),.18,0xabb4bc);
    }
    const lamp=[0x50bbff,0x4ee8d8,0xffeb9a,0xff8299][Math.floor(k/4)%4];
    spoke(rim(k,54.2),rim(k+1,54.2),.58,lamp,lights);
    const [x,y,z]=rim(k,55.5);
    box(x,y-1,z,2.41,1.76,2.36,0x3f6376);box(x,y-1.925,z,2.52,.59,2.55,0xab5140);
    box(x,y+.03,z,2.57,.26,2.57,0xebc279);
    box(x+1.29,y-.89,z,.075,.89,1.41,lamp,lights);
  }
  finish('公園の大観覧車',2170,2310,null,465);

  // Parallel Bayshore roadway: four lanes with moving lorries and cars.
  for(const [a,b] of [[1380,1850],[1850,2300],[2300,2700],[2700,A],[A,3393],[3393,B],[B,4140]]){
    const bottom=a>=A&&a<B?-4.6:-5.1;
    const n=Math.ceil((b-a)/27);
    for(let i=0;i<n;i++){
      const length=(b-a)/n,z=-(a+length*(i+.5));
      box(64,bottom,z,27,2.42,length,0x51727c);box(64,bottom+1.27,z,27,.22,length,0x8b8b8c);
      for(const s of both){
        const x=64+s*13;
        box(x,bottom+1.9,z,.57,1.23,length,0xa7aaa9);
        box(x,bottom+5.5,z,.15,8.8,.15,gray);
        rod(x,bottom+9.9,z,x-s*1.89,bottom+10.7,z,.159,gray);
        box(x-s*2.43,bottom+10.7,z,1.25,.129,.37,0xffe4a4,glow);
      }
      if(i%3===0){box(64,bottom-6.96,z,12,12.47,4.64,gray);box(64,bottom-2.17,z,22,2.2,4.82,gray);}
    }
    finish('湾岸道路 '+a,a,b);
  }
  const lanes=[];
  for(const s of both){
    for(let j=0;j<21;j++){
      const x=64+s*(3.2+5*rnd()),z=-j*58-rnd()*18;
      if(j%3===0){
        box(x,1.63,z,2.5,2.86,7.89,0xe6e2d9);
        box(x,1.22,z+s*4.95,2.39,2.16,2.11,pick([0x297085,0xc5a666,0x92534b]));
        box(x,1.61,z+s*5.08,2.42,.56,1.71,0x2d4858);
      }else{
        box(x,.59,z,1.94,.86,4.53,pick([0xe7ddcb,0xadbabc,0x3c4c5a,0x954842]));
        box(x,1.19,z,1.65,.57,2.68,0x364957);
        box(x,1.5,z,1.69,.13,2.46,0xb3bfc0);
      }
      for(const t of both)box(x+t*.77,.68,z+s*(j%3===0?6.05:2.28),.29,.17,.12,0xffefca,glow);
    }
    lanes.push(finish('湾岸道路の車列',1380,4140));
  }
  // The bridge has a clear side view for most of its length. Only the
  // middle Langer girder rises around the window; the other six spans
  // have their trussing below rail level.
  const paint=0x67899a,edge=0x9ab8c2,chord=0x345863;
  const spans=[A,3073,3193,3318,3468,3593,3713,B];
  for(let i=0;i<8;i++){
    const z=-spans[i];
    box(mid,-13.77,z,8.79,9.72,4.94,0x7e8787);
    box(mid,-9.25,z,10.58,1.52,5.91,gray);
    box(mid,river+.33,z,10.88,1.83,6.16,0x53615e);
    if(i===7)break;
    for(const s of both){
      const x=mid+s*5.01,L=spans[i+1]-spans[i],half=L*.5;
      box(x,-2.34,z-half,.57,.8,L,paint,metal);
      box(x,-8.12,z-half,.56,.51,L,chord);
      box(x,-.43,z-half,.102,.98,L,0x73888a,metal);
      for(const y of [-.7,-.55,-.4,-.25,-.1])box(x-s*.079,y,z-half,.045,.046,L,0xa7babc);
      const n=Math.round(L/16);
      for(let j=0;j<n;j++){
        const d=z-L*j/n;
        rod(x,-8.12,d,x,-2.33,d-half/n,.46,paint);
        rod(x,-2.33,d-half/n,x,-8.12,d-L/n,.46,paint);
        for(let r=0;r<5;r++)box(x,-.378,d-r*.2*L/n,.117,1.31,.13,edge);
      }
    }
  }
  finish('荒川放水路・橋脚と上路トラス',A,B);
  const archY=i=>-1.04+18.9*(1-(i/10-1)**2),archZ=i=>-3338-5.5*i;
  for(let i=0;i<20;i++){
    const z=archZ(i),y=archY(i),v=archY(i+1);
    for(const s of both){
      const x=mid+5.06*s;
      rod(x,y,z,x,v,z-5.5,.87,paint,metal,.92);
      rod(x,y+.47,z,x,v+.47,z-5.5,.98,edge,metal,.085);
      if(i>0){
        box(x,(y-1.34)/2,z,.37,y+1.34,.49,paint,metal);
        box(x-s*.2,(y-1.34)/2,z,.075,y+1.34,.54,edge,metal);
        for(const h of [y-.37,.84]){
          box(x-s*.024,h,z,.52,.79,.74,chord,metal);
          for(const t of both)for(const u of both)box(x-s*.31,h+t*.24,z+u*.24,.11,.084,.084,edge);
        }
      }
      if(i>=3&&i<17&&i%2===1)rod(x,y,z,mid-5.06*s,archY(i+2),z-11,.206,paint,metal);
    }
    if(i>=3&&i<=17&&i%2===1)box(mid,y,z,10.45,.48,.41,paint,metal);
  }
  finish('中央径間・下路ランガー桁',3338,3448);

  // Retaining walls, a short concrete flood embankment between channels,
  // projected navigation lights, shoreline cranes and a passing pilot boat.
  for(const s of both){
    const z=s>0?-A:-B;
    box(0,-14.82,z+s*2.45,970,6.15,4.93,gray);
    box(0,-11.63,z+s*5.5,970,.21,10.9,0xb9b5a6);
    for(let x=-216;x<=216;x+=9){
      if(Math.abs(x)<14||Math.abs(x-64)<17)continue;
      tree(x,z+s*(16+rnd()*12),7+rnd()*8);
      if(x%27===0){box(x,-7.9,z+s*5,.135,7.6,.135,steel);box(x,-4.04,z+s*5,.52,.23,.52,0xffefbd,glow);}
    }
  }
  box(164,-16.88,-3169,328,2.79,5.53,0x737f7e);
  box(164,-15.38,-3169,328,.28,6.4,0xadb2ac);
  for(const d of [3028,3139,3258,3372,3426,3536,3651,3764]){
    const x=-33-42*rnd(),c=d<3393?0xba5142:0x429373;
    box(x,river+.34,-d,1.64,.81,1.64,c);box(x,river+1.68,-d,.34,1.92,.34,c);
    box(x,river+2.77,-d,.39,.33,.39,0xf6bb67,glow);
  }
  for(const z of [-3002,-3829])for(const x of [-134,-179]){
    const c=0xb65843;
    for(const f of both){
      rod(x-5,13,z+f*5,x+7,-11,z+f*5,1.07,c);rod(x-5,13,z+f*5,x-11,-11,z+f*5,1.22,white);
    }
    box(x,14,z,21,1.7,12,c);box(x,22,z,1.27,17,1.28,white);
    rod(x,29,z,x+19,14,z,1.22,c);box(x+15,13,z,42,.92,1.55,c);
    rod(x,29,z,x+33,13,z,.24,steel);box(x,30.63,z,.77,.48,.7,0xff6842,glow);
  }
  finish('河口の堤防・航路標識とクレーン',A-28,B+28);
  for(let j=0;j<3;j++){
    const x=4-j*5;
    box(x,1.16,0,5.23,1.14,5.63,0xe4e2d6);box(x,2.21,0,5.13,.94,5.57,0x305160);
    box(x,2.81,0,5.32,.31,5.77,0xebdfcc);
    for(const s of both)for(const d of [-2.24,0,2.24])box(x+d,2.17,s*2.79,.19,1.06,.14,white);
  }
  box(0,.33,0,24,1.44,6.1,0x2a4761);box(0,1.05,0,24.3,.23,6.28,0xdf653e);
  box(2,4.23,0,.17,3.25,.17,white);box(2,5.68,0,.17,.21,3.67,white);
  for(const s of both)rod(-9,.075,s*2.93,-31,.072,s*5.89,.26,0xabc7c7,plain,.5);
  const boat=finish('河口を進む小型船',3260,3540);
  // Secondary portal belongs to the unoccupied counter-direction track.
  box(2.65,1.95,-3922,5.16,7.22,.2,0x060a11);
  box(2.65,5.69,-3921.12,6.35,1.05,2.25,gray);
  for(const s of both)box(2.65+s*2.86,1.68,-3921.12,.65,7.63,2.25,gray);
  finish('新木場方の坑口と擁壁',3918,3924);
  const sun=scene.children.find(o=>o.isDirectionalLight),direction=new T.Vector3(.8,.3,-.48);
  const water=makeEstuary(T,rnd,direction);water.position.set(0,river,-(A+B)/2);root.add(water);
  const bridgePlate=label('河川橋名標',768,172,(c,print)=>{
    c.fillStyle='#24547b';c.fillRect(0,0,768,172);
    c.strokeStyle='#d8e5f1';c.lineWidth=5;c.strokeRect(7,7,754,158);
    print('荒 川 放 水 路',384,63,78,'#fcfdfc');print('ARAKAWA    846 m',384,132,35,'#dceefd');
  });
  for(const d of [A+4,B-8])for(const s of both){
    const x=mid+s*5.43;
    box(x,1.17,-d,.11,.772,3.37,0x354c58,metal);sign(bridgePlate,x-s*.059,1.17,-d,3.28,.74,-s);
    for(const t of both)box(x,.15,-d+t*1.21,.091,1.42,.095,steel,metal);
  }
  finish('橋名標',A,B);
  function update(ride,camZ=ride?.z??0){
    const stop=ride?.station==='kasai',service=stop?'local':ride?.service;
    const distance=-camZ;
    root.visible=(service==='local'||service==='express')&&!(ride.originZ>0)&&(stop||(distance>704&&distance<4292));
    if(!root.visible)return;
    island.position.x=service==='express'?4.8:0;
    for(const {g,from,to,service:kind,range} of sections){
      g.visible=(!kind||kind===service)&&distance>from-range&&distance<to+range;
    }
    const t=((ride.distance??distance)-3453)/22.5;
    water.visible=distance>A-396&&distance<B+396;
    water.material.uniforms.elapsed.value=t;
    const night=(sun?.intensity??5)<1;
    water.material.uniforms.night.value=night?1:0;
    if(sun)direction.subVectors(sun.position,sun.target.position).normalize();
    station.emissiveIntensity=night?3.5:1;
    lights.color.setScalar(night?2.4:.35);
    boat.position.set(-82+2.93*t,river+.06*Math.sin(t*1.87),-3393-.28*t);
    for(let i=0;i<2;i++){
      // Wrap only the distant ends of the two traffic convoys.
      const current=both[i]*t*16.5;
      lanes[i].position.z=current+Math.round((camZ+609-current)/1218)*1218;
      lanes[i].position.y=distance>A-100&&distance<B+100?-3.27:-3.79;
    }
  }
  return {root,update,colliders};
}
function makeEstuary(T,rnd,direction){
  const signal=new Uint8Array(256*256*2);
  for(let i=0;i<signal.length;i++)signal[i]=Math.floor(rnd()*256);
  const map=new T.DataTexture(signal,256,256,T.RGFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=map.needsUpdate=true;
  const material=new T.ShaderMaterial({
    name:'荒川河口の水面',fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),wave:{value:map},sun:{value:direction},elapsed:{value:0},night:{value:0}},
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform sampler2D wave;
      uniform float elapsed,night;
      uniform vec3 sun;
      varying vec3 world;
      void main(){
        vec2 p=world.xz;
        vec2 a=texture2D(wave,(p*vec2(2.1,.61)+vec2(.69,.43)*elapsed)/256.).rg-.5;
        vec2 b=texture2D(wave,(p*vec2(.8,.28)+vec2(-.48,.17)*elapsed)/256.).rg-.5;
        vec2 c=texture2D(wave,(p*vec2(5.1,1.4)+vec2(1.65,-.56)*elapsed)/256.).rg-.5;
        vec2 slope=(a+.72*b+.61*c)*vec2(.21,.148);
        vec3 viewDir=normalize(cameraPosition-world),normal=normalize(vec3(slope.x,1.,slope.y));
        vec3 reflected=reflect(-viewDir,normal);
        float sparkle=clamp(dot(sun,reflected),0.,1.);
        float edge=pow(1.-max(dot(normal,viewDir),0.),3.);
        vec3 sky=mix(vec3(.16,.36,.54),fogColor,exp(-6.*max(reflected.y,0.)));
        vec3 col=mix(vec3(.016,.097,.14),sky,.25+.44*edge);
        col*=1.-.88*night;
        col+=mix(vec3(1.,.71,.36),vec3(.21,.33,.5),night)*(.33*pow(sparkle,55.)+5.7*pow(sparkle,900.));
        float bridge=1.-smoothstep(12.,14.,abs(p.x+reflected.x*13./max(.04,reflected.y)-64.));
        col*=1.-.57*bridge;
        col*=.7+.3*smoothstep(3.,11.,abs(p.x+5.05));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1330,846),material);mesh.name='荒川放水路・水面';mesh.rotation.x=-Math.PI/2;
  return mesh;
}

