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
  root.name='上舞浜・荒川放水路橋りょう';root.visible=false;scene.add(root);
  const both=[-1,1], center=-2040, A=2970, B=3816, mid=-5.05, river=-17.6;
  // JR East's three levels, opposed stair mouths, single bank of gates,
  // and marine décor. The section heights, openings and exit path here
  // are game dimensions; no surveyed elevations are available.
  // https://www.jreast.co.jp/estation/stations/img/floormap/0424_1f-3f.png
  // https://www.jreast.co.jp/chiba/news/pdf/pre1704_bsl.pdf (p.1)
  const hall=-5.82, ground=-11.64, street=-28;
  const topZ=30, footZ=17, upperHalf=1.60, exitX=-12, footX=-25;
  const tread=.3125, rise=-hall/36, landing=1.75, halfRun=18*tread;
  const lobbyBlocks=[], exitRails=[-5.4,-2.15,2.15,5.4];
  const engineRadius=.23;
  const clip=(a,b,c)=>Math.max(b,Math.min(c,a));
  const drop=t=>-rise*(clip(t/tread,0,18)+clip((t-halfRun-landing)/tread,0,18));
  function hallBlock(x,d,w,l){lobbyBlocks.push({x,d,w:w/2+engineRadius,l:l/2+engineRadius});}
  function platformSolid(x,z){
    return x>4.94||Math.abs(z-center)>130||(x< -4.92&&Math.abs(z-center)>104)||colliders.some(o=>
      x>o.minX-engineRadius && x<o.maxX+engineRadius && z>o.minZ-engineRadius && z<o.maxZ+engineRadius);
  }
  // Traverse only adjacent surfaces. At a shared X/Z under a platform,
  // the previous support plane chooses the level, never a teleport trigger.
  // Zero means ordinary platform/train contact, null means a blocked step.
  function surface(x,z,prior=0){
    const d=z-center,a=Math.abs(d);
    let y;
    if(a>footZ&&a<topZ&&Math.abs(x)<upperHalf){
      if(Math.abs(x)>upperHalf-.32 || (d<0&&x>.38))return null;
      y=drop(topZ-a);
    }else if(prior>-.14)return 0;
    else if(x>=exitX&&x<=5.5-engineRadius&&a<=footZ){
      if(a>footZ-engineRadius&&(Math.abs(x)>upperHalf-.32||(d<0&&x>.38)))return null;
      if(x<exitX+.32&&(a>5.08||exitRails.some(r=>Math.abs(r-d)<.32)))return null;
      if(lobbyBlocks.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(d-b.d)<b.l))return null;
      y=hall;
    }else if(x<exitX&&x>footX&&a<5.4){
      if(exitRails.some(r=>Math.abs(r-d)<.32))return null;
      y=hall+drop(exitX-x);
    }else if(x<=footX&&x>=street&&a<=5){
      if(x>footX-.32&&exitRails.some(r=>Math.abs(r-d)<.32))return null;
      y=ground;
    }
    else return null;
    return Math.abs(y-prior)<.15?y:null;
  }
  const walk={surface,platformSolid,center,street,hall,ground,topZ,footZ,exitX,footX};
  let seed=9061;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const cube=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,0);
  const plain=new T.MeshLambertMaterial({name:'臨海線・外景',emissive:0x17191c});
  const metal=new T.MeshStandardMaterial({name:'臨海線・鋼材',roughness:.57,metalness:.19});
  const station=new T.MeshStandardMaterial({name:'上舞浜・屋根下',roughness:.83,emissive:0x282827});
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
  // Subtract both stair shafts from the elevated track slab and platform:
  // splitting only the decorative tiles leaves a solid ceiling at eye level.
  function piercedDeck(left,right,y,h,z0,z1,shift,m){
    const cuts=[z0,...[-topZ,-16,16,topZ].map(d=>center+d).filter(z=>z>z0&&z<z1),z1];
    for(let i=1;i<cuts.length;i++){
      const z=(cuts[i]+cuts[i-1])/2,d=cuts[i]-cuts[i-1],a=Math.abs(z-center);
      if(a>=16&&a<topZ){
        const l=shift-upperHalf,r=shift+upperHalf;
        box((l+left)/2,y,z,l-left,h,d,gray,m);box((right+r)/2,y,z,right-r,h,d,gray,m);
      }else box((left+right)/2,y,z,right-left,h,d,gray,m);
    }
  }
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
      if(island&&Math.abs(z-center)<40) piercedDeck(left,right,-1.875,.76,-b,-a,express?4.8:0,plain);
      else box((left+right)/2,-1.875,z,right-left,.76,step,bridge?steel:gray);
      for(const side of ['L','R']){
        const x=k[side],u=h[side],w=bridge?.15:.19;
        rod(x,bridge?-.78:-.69,-a,u,bridge?-.78:-.69,-b,w,bridge?steel:gray,plain,bridge?1.38:1.62);
        rod(x,bridge?-.04:.15,-a,u,bridge?-.04:.15,-b,w+.05,white,metal,.075);
        for(let j=0;j<4;j++)box(x+(u-x)*j/4,-.6,-a-j*step/4,.14,1.57,.12,steel);
      }
      if(i%3===0){
        const w=k.R-k.L,c=(k.L+k.R)/2;
        if(!bridge&&Math.abs(-a-center)>33){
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
    return label('上舞浜・駅名標',1024,288,(c,print)=>{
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
    print(s===-1?'次駅・東京方面':N.maihama.ja+'・蘇我方面',448,55,54,'white');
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
  piercedDeck(-5.5,5.5,-.723,1.43,center-132,center+132,0,station);
  for(let i=0;i<132;i++){
    const z=center-131+2*i;
    for(const x of [-3.2,0,3.2])if(x!==0||Math.abs(z-center)<16||Math.abs(z-center)>topZ)box(x,-.007,z,3.185,.014,1.986,pick([0x948e82,0x968f84,0x97938c,0x8f8b83]),station);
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
      const z=center+(i===0?12:4+i*24),x=s*2.07;
      stand(x,z,1.66,s,info);
      obstacle(x,z,.23,3.16);
    }
  }
  // Upper stair halls: an original sea-gradient mosaic, open wells,
  // handrails, tactile paving, and a separate escalator on the Tokyo side.
  const guide=(title,en,warning=false)=>label(title,896,164,(c,print)=>{
    c.fillStyle=warning?'#ffcd35':'#173447';c.fillRect(0,0,896,164);
    print(title,448,56,72,warning?'#142432':'#fff','700',832);
    print(en,448,128,37,warning?'#2f3a40':'#91dadd','500',840);
  });
  const forPark=guide('↑  出口   臨海公園','Exit   ·   Seaside Park',true);
  const toTrack=guide('↑  京葉線・武蔵野線','Keiyō Line   ·   Musashino Line');
  const forLobby=guide('↓  改札口  ・  出口','Ticket Gates  /  Exit',true);
  const ticket=guide('きっぷうりば','Tickets');
  const locker=guide('コインロッカー','Coin Lockers');
  const toilets=guide('お手洗い','Restrooms');
  const elevator=guide('エレベーター','Elevator');
  const stopName=guide(N.kasai.ja+'駅',N.kasai.en+' Station');
  const trim=0x315969, amber=0xf7c53c, jade=0x1b847d, ink=0x20313c;
  const wall=0xe4e7de, stone=0xc4c6bd, rail=0xd1d8d7;
  const glass=new T.MeshBasicMaterial({color:0x89c0c7,transparent:true,opacity:.24,depthWrite:false});
  function hanging(mat,x,y,z,w,h,dir,front=false,roof=3.93){
    box(x,y,z,front?w+.06:.09,h+.06,front?.09:w+.06,ink,station);
    for(const s of both)box(x+(front?s*w*.37:0),(y+h*.5+roof)*.5,z+(front?0:s*w*.37),.032,roof-y-h*.5,.032,steel,metal);
    sign(mat,x+(front?0:dir*.048),y,z+(front?dir*.048:0),w,h,dir,front);
  }
  const tile=(x,y,z,w,d)=>box(x,y+.009,z,w,.018,d,amber,station);
  // A continuous collision slope under two sets of 18 individually nosed
  // treads and a flat landing. The same 13 m section is used at both levels.
  function stairs(upper,dir,l,r,mechanical=false){
    const y0=upper?0:hall, span=r-l, mid=(r+l)*.5;
    const xyz=(u,y,v)=>upper?[v,y0+y,center+dir*(topZ-u)]:[exitX-u,y0+y,center+v];
    const slab=(u,top,v,d,h,w,c,m=station)=>box(...xyz(u,top-h*.5,v),upper?w:d,h,upper?d:w,c,m);
    const hand=(a,b,v,height,size,c,m)=>rod(...xyz(a,drop(a)+height,v),...xyz(b,drop(b)+height,v),size,c,m);
    const joints=[0,halfRun,halfRun+landing,topZ-footZ];
    for(let k=0;k<3;k++){
      const a=joints[k],b=joints[k+1];
      if(k===1)slab((a+b)*.5,drop(a),mid,b-a,.32,span,stone);
      else for(let j=0;j<18;j++){
        const u=a+j*tread,h=drop(u+tread*.5),lip=j===0||j===17;
        slab(u+tread*.5,h,mid,tread,.31,span,mechanical?0x62696a:j%2?0xc3c4b9:0xbabbb2);
        slab(u+tread-.035,h+.008,mid,.056,.017,span-.024,mechanical||lip?amber:0x495f68);
        if(!upper&&j%3===1)slab(u+tread+.004,h-.033,mid,.008,.098,span-.02,[0x35938e,0x3482a4,0x5485b2][j%7%3]);
        if(mechanical)for(const side of [l+.035,r-.035])slab(u+tread*.5,h+.005,side,tread,.011,.035,amber);
      }
      // Tilt the support structure under the stairs, never above the tread.
      const g=xyz(a,drop(a)-.23,mid),e=xyz(b,drop(b)-.23,mid);
      const dz=e[2]-g[2],dx=e[0]-g[0],dy=e[1]-g[1];
      p.set((g[0]+e[0])/2,(g[1]+e[1])/2,(g[2]+e[2])/2);
      if(upper){sz.set(span,.23,Math.hypot(dy,dz));q.setFromAxisAngle(new T.Vector3(1,0,0),-Math.atan2(dy,dz));}
      else {sz.set(Math.hypot(dy,dx),.23,span);q.setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(dy,dx));}
      put(trim,station);
      for(const v of [l+.055,r-.055]){
        for(let j=0;j<(k===1?1:5);j++){
          const u=a+(b-a)*j/(k===1?1:5);
          slab(u,drop(u)+.91,v,.06,1.06,.06,trim,metal);
        }
        hand(a,b,v,.92,mechanical?.107:.058,mechanical?ink:rail,metal);
        hand(a,b,v,.67,.036,mechanical?ink:rail,metal);
        if(mechanical)hand(a,b,v,.35,.31,steel,station);
      }
    }
    for(const v of [l+.055,r-.055])slab(13,drop(13)+.91,v,.061,.98,.061,trim,metal);
  }
  for(const s of both){
    const c=center+s*23;
    stairs(true,s,-1.6,s<0?.66:1.6);
    if(s<0){
      stairs(true,s,.66,1.6,true);
      obstacle(1.13,center+s*topZ,.94,.12);
    }
    for(const side of both){
      const x=side*upperHalf;
      obstacle(x,c,.115,14);
      hallBlock(x,s*16.5,.115,1);
      box(x,(hall+1.12)/2,c,.115,1.12-hall,14,wall,station);
      box(x,1.14,c,.139,.069,14.04,rail,metal);
      sign(mural,x+side*.061,.61,c,13.93,.97,side);
      for(let j=0;j<2;j++){
        const z=center+s*(19.5+j*7);
        sign(mural,x-side*.061,-1.09,z,6.98,1.55,-side);
        sign(mural,x-side*.061,-3.22,z,6.98,1.55,-side);
        box(x-side*.069,-.18,z,.041,.082,6.97,0xc4f1ec,glow);
      }
      for(let j=0;j<7;j++)box(x+side*.063,.53,c-6.95+j*2,.058,1.16,.044,rail,metal);
    }
    obstacle(0,center+16*s,3.21,.14);
    box(0,-.16,center+s*16,3.2,2.51,.133,blue,station);
    sign(mural,0,.543,center+s*15.93,3.15,1.031,-s,true);
    box(0,1.13,center+s*16,3.24,.094,.145,rail,metal);
    hanging(forLobby,0,2.77,center+s*topZ,2.84,.52,s,true);
    hanging(toTrack,0,hall+2.72,center+s*15.6,2.8,.51,-s,true,-2.34);
    const arrow=guide((s===1?'←':'→')+'  改札口','Ticket Gates  /  Exit',true);
    // Upon arriving from +Z the park (-X) is to the left; reverse at -Z.
    hanging(arrow,0,hall+2.67,center+s*6.08,2.8,.51,s,true,-2.34);
    tile(0,0,center+s*30.62,3.1,.32);
    tile(0,0,center+s*31.18,8.95,.24);
    tile(0,hall,center+s*16.46,3.14,.33);
    tile(0,hall,center+s*15.94,.255,.875);
    for(const x of [-3.2,3.2]){
      hanging(exit,x,2.8,center+s*34,1.7,.43,s,true);
      for(const a of [51,77,97])hanging(forLobby,x,2.8,center+s*a,2.12,.385,s,true);
    }
  }
  // The lift and the other equipment are architectural landmarks; the
  // shared walking surface uses the stairs and does not require a button.
  obstacle(0,center,2.44,3.22);
  box(0,1.63,center,2.44,3.26,3.22,stone,station);
  for(const s of both){
    box(0,1.123,center+s*1.623,1.41,2.245,.044,steel,metal);
    for(const t of both)box(t*.325,1.08,center+s*1.65,.639,2.16,.037,rail,metal);
    sign(elevator,0,2.651,center+s*1.617,2.11,.38,s,true);
    sign(mural,s*1.225,1.52,center,3.18,.88,s);
  }
  // 2F ticket hall, seaward clerestory, original marine-themed terrazzo,
  // rest space, a bank of lockers, ticket dispensers and a staffed window.
  box(-3.25,hall-.245,center,17.5,.49,34,0xa8aba7,station);
  for(let i=0;i<17;i++)for(let j=0;j<34;j++)
    box(-11.46+i*1.025,hall-.003,center-16.5+j,1.018,.017,.991,
      (i+j)%9===0?0xb0cad0:(i+j)%2?0xd6d7ce:0xd7d9d1,station);
  box(5.62,hall+1.78,center,.24,3.56,34,wall,station);
  for(const s of both){
    box(-6.79,hall+1.78,center+s*17.1,10.42,3.56,.2,wall,station);
    box(3.54,hall+1.78,center+s*17.1,3.96,3.56,.2,wall,station);
    sign(mural,-6.8,hall+1.45,center+s*16.988,10.3,1.84,-s,true);
    sign(mural,5.491,hall+1.5,center+s*8.5,16.99,1.96,-1);
    box(-12.09,hall+1.75,center+s*11.21,.18,3.5,11.58,0x97bec2,glass);
    for(let j=0;j<=8;j++)box(-12.08,hall+1.75,center+s*(5.4+j*1.45),.23,3.51,.078,trim,metal);
    for(const dy of [.265,1.13,3.25])box(-12.08,hall+dy,center+s*11.2,.22,.12,11.6,steel,metal);
    for(const d of [6.3,14.65])for(const x of [-8.52,3.81]){
      box(x,hall+1.8,center+d*s,.78,3.6,.78,stone,station);
      box(x,hall+.43,center+d*s,.818,.86,.818,blue,station);
      box(x,hall+1.494,center+d*s,.823,.21,.823,0x75ccb9,station);
      hallBlock(x,d*s,.82,.82);
      box(x,hall-3.014,center+d*s,.881,5.683,.881,stone,station);
    }
    // Closed ends of the gate bank separate the public and paid zones.
    box(-6,hall+1.758,center+s*10.945,.38,3.516,12.09,wall,station);
    hallBlock(-6,s*10.945,.38,12.09);
    sign(mural,-5.804,hall+1.35,center+s*10.95,12.04,1.677,1);
    tile(-2.13,hall,center+s*7.69,.26,15.52);
    tile(-1.06,hall,center+s*15.42,2.38,.24);
    // Two long seat pads and a painted back at the inland wall.
    box(4.89,hall+.421,center+s*9.815,.65,.177,4.93,0xa37d59,station);
    box(5.235,hall+.78,center+s*9.815,.12,.55,4.93,0x296b7c,station);
    for(let i=0;i<5;i++)box(4.87,hall+.237,center+s*(7.64+i*1.08),.47,.47,.085,steel,metal);
    hallBlock(4.89,s*9.815,.65,4.93);
  }
  for(const x of [-10,-3.8,2.05]){
    for(let i=0;i<7;i++){
      const z=center-14.4+i*4.8;
      if(x===2.05&&Math.abs(z-center)>14)continue;
      box(x,-2.403,z,.389,.115,3.7,steel,metal);box(x,-2.482,z,.28,.046,3.56,0xeafff8,glow);
    }
  }
  tile(-7.102,hall,center,9.772,.28);
  for(const d of [-4.84,-3.5,-2.16,-.82,.82,2.16,3.5,4.84]){
    box(-6,hall+.43,center+d,1.736,.86,.33,steel,metal);
    box(-6,hall+.849,center+d,1.812,.141,.355,ink,station);
    box(-6,hall+.277,center+d,1.783,.106,.354,jade,station);
    for(const f of both){
      box(-6+f*.719,hall+.934,center+d,.306,.06,.295,0x498ac0,glow);
      box(-6+f*.883,hall+.705,center+d,.04,.182,.23,0x4ed377,glow);
      box(-6+f*.888,hall+.51,center+d,.035,.046,.219,ink,station);
      box(-6+f*.253,hall+.66,center+d,.146,.289,.371,ink,station);
    }
    hallBlock(-6,d,1.81,.37);
  }
  hanging(forPark,-5.15,hall+2.734,center,4.05,.744,1,false,-2.31);
  hanging(toTrack,-6.83,hall+2.734,center,4.05,.744,-1,false,-2.31);
  for(let i=0;i<4;i++){
    const d=-6.33-i*1.07;
    box(-6.519,hall+.904,center+d,.712,1.8,1.035,0x607a82,station);
    box(-6.896,hall+1.348,center+d,.062,.586,.806,ink,station);
    box(-6.934,hall+1.368,center+d,.028,.424,.689,0xbde5cc,glow);
    box(-6.947,hall+.898,center+d,.114,.17,.924,jade,station);
    box(-6.981,hall+.674,center+d,.136,.134,.388,ink,metal);
    hallBlock(-6.735,d,.64,1.03);
  }
  sign(ticket,-6.197,hall+2.673,center-7.94,3.97,.73,-1);
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){
    const d=6.71+i*.457;
    box(-6.526,hall+.34+j*.455,center+d,.686,.449,.449,j%2?0x98baba:0x6499a8,station);
    box(-6.884,hall+.35+j*.455,center+d+.157,.042,.164,.047,ink,metal);
  }
  hallBlock(-6.549,8.762,.73,4.625);
  sign(locker,-6.197,hall+2.597,center+8.78,3.976,.726,-1);
  sign(toilets,5.48,hall+2.664,center-9,3.63,.667,-1);
  for(const s of both){
    const z=center+1.36*s;
    box(5.133,hall+1.671,z,.73,3.342,2.72,stone,station);
    box(4.74,hall+1.145,z,.083,2.286,1.85,0xb8c5c7,metal);
    box(4.684,hall+1.145,z,.044,2.286,.037,steel,metal);
  }
  hallBlock(5.11,0,.89,5.44);
  sign(elevator,4.749,hall+2.623,center,2.63,.479,-1);
  // Ground-level fan of exit stairs facing the park; the centre channel
  // is uninterrupted for keyboard, touch and returning walkers.
  for(let i=1;i<exitRails.length;i++)stairs(false,0,exitRails[i-1],exitRails[i]);
  box(-18.5,-2.467,center,13.48,.531,11.97,wall,station);
  for(let j=0;j<4;j++){
    box(-13.64-j*3.25,-2.77,center,.173,.08,10.89,0xf6fff4,glow);
    for(const s of both)box(-13.64-j*3.25,-7.121,center+s*5.541,.19,9.036,.23,steel,metal);
  }
  hanging(forPark,-11.72,hall+2.558,center,3.314,.606,1,false,-2.30);
  for(const s of both){
    const z=center+s*5.584;
    box(-18.5,-7.164,z,13.19,8.883,.139,0x9badbf,glass);
    box(-18.5,-9.941,z,13.19,3.398,.166,blue,station);
    sign(mural,-18.505,-9.121,z-s*.089,13.07,1.72,-s,true);
    box(-19.42,-2.281,center+s*5.94,11.59,.79,.252,blue,metal);
    for(const x of [-25.43,-27.74])box(x,ground+.45,center+s*5.378,.08,.91,.084,rail,metal);
    for(const h of [.47,.91])box(-26.585,ground+h,center+s*5.378,2.37,.052,.057,rail,metal);
  }
  box(-26.5,ground-.031,center,3,.081,10.846,0xbfc4c1,station);
  tile(-26.54,ground,center,2.919,.24);
  box(-25.101,-5.071,center,.384,5.327,11.482,blue,station);
  for(let k=0;k<4;k++)box(-25.307,-3.095-k*.266,center,.052,.093,11.474,0x93d8d0,metal);
  sign(stopName,-25.303,-5.957,center,9.843,1.804,-1);
  sign(forPark,-24.902,-6.335,center,6.832,1.25,1);
  for(const s of both){
    for(const x of [-25.07,-18.64])box(x,-7.07,center+s*5.693,.386,9.08,.352,blue,station);
    for(const x of [-10,1.5])for(let j=0;j<5;j++)
      box(x,ground+2.785,center+s*(14+j*4.27),.866,5.57,.908,stone,station);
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
  const island=finish('JE 06  上舞浜・島式ホーム',1908,2172);
  island.userData.stationSurface=true;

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
    // The park supplies its own land and sea. Do not fill its water with
    // legacy grass, trees, a road, lamp posts or the old western apartment row.
    const lo=Math.max(a,1710),hi=Math.min(b,2380);
    if(lo<hi){
      box((560+street)/2,-12.3,-(lo+hi)/2,560-street,1.32,hi-lo,0x657a55);
      if(a<lo)box(0,-12.3,-(a+lo)/2,1120,1.32,lo-a,0x657a55);
      if(b>hi)box(0,-12.3,-(hi+b)/2,1120,1.32,b-hi,0x657a55);
    }else box(0,-12.3,-(a+b)/2,1120,1.32,b-a,0x657a55);
    for(let d=a+5;d<b-5;d+=7){
      tree(22+rnd()*12,-d,5+rnd()*10);
      if(d<1690||d>2400){
        tree(-23-rnd()*15,-d,6+rnd()*10);
        for(let j=0;j<3;j++)tree(-55-rnd()*128,-d+rnd()*8,7+rnd()*11);
      }else if(Math.abs(d+center)>39)tree(-21-rnd()*3,-d,5+rnd()*5);
    }
    for(let d=a+19;d<b-14;d+=35){
      building(96+rnd()*24,-d,26,21+rnd()*9,13+rnd()*49);
      building(149+rnd()*47,-d-3,24,27,20+rnd()*47);
      if(d>2400)building(-87-rnd()*27,-d,28,27,14+rnd()*9);
    }
    finish('上舞浜・街区と緑地 '+a,a,b);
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
  finish('公園の大観覧車・支持脚',2170,2310,null,465);
  for(let k=0;k<68;k++){
    for(const s of both){
      spoke(rim(k,55.5,1.91*s),rim(k+1,55.5,1.91*s),.51,white);
      spoke(rim(k,53.6,1.9*s),rim(k+1,55.5,1.9*s),.19,gray);
      if(k%2===0)spoke(wheel(0,0,s*3.76),rim(k,53.6,s*1.9),.18,0xabb4bc);
    }
    const lamp=[0x50bbff,0x4ee8d8,0xffeb9a,0xff8299][Math.floor(k/4)%4];
    spoke(rim(k,54.2),rim(k+1,54.2),.58,lamp,lights);
  }
  const wheelRing=finish('公園の大観覧車・回転輪',2170,2310,null,465);
  for(let k=0;k<68;k++){
    const lamp=[0x50bbff,0x4ee8d8,0xffeb9a,0xff8299][Math.floor(k/4)%4];
    const [x,y,z]=rim(k,55.5);
    box(x,y-1,z,2.41,1.76,2.36,0x3f6376);box(x,y-1.925,z,2.52,.59,2.55,0xab5140);
    box(x,y+.03,z,2.57,.26,2.57,0xebc279);
    box(x+1.29,y-.89,z,.075,.89,1.41,lamp,lights);
  }
  const wheelCabins=finish('公園の大観覧車・ゴンドラ',2170,2310,null,465);
  // Keep the cabins upright while the 111 m ring rotates about its axle.
  // The source operator specifies approximately 17 min per revolution.
  const wheelCenter=new T.Vector3(...wheel(0,0));
  const wheelAxis=new T.Vector3(.959,0,-.284).normalize();
  const wheelOffset=new T.Vector3();
  const cabinBases=wheelCabins.children.map(mesh=>({
    mesh,original:mesh.instanceMatrix.array.slice(),perCabin:mesh.count/68
  }));
  let lastWheelAngle=NaN;
  function animateWheel(elapsed){
    const angle=(elapsed%1020)*2*Math.PI/1020;
    if(angle===lastWheelAngle)return;
    lastWheelAngle=angle;
    wheelRing.quaternion.setFromAxisAngle(wheelAxis,-angle);
    wheelRing.position.copy(wheelCenter).sub(wheelOffset.copy(wheelCenter).applyQuaternion(wheelRing.quaternion));
    for(const {mesh,original,perCabin} of cabinBases){
      const a=mesh.instanceMatrix.array;
      for(let k=0;k<68;k++){
        const before=rim(k,55.5),after=rim(k+angle*34/Math.PI,55.5);
        for(let j=0;j<perCabin;j++){
          const i=(k*perCabin+j)*16;
          a[i+12]=original[i+12]+after[0]-before[0];
          a[i+13]=original[i+13]+after[1]-before[1];
          a[i+14]=original[i+14]+after[2]-before[2];
        }
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }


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
  finish('次駅方の坑口と擁壁',3918,3924);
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
  function update(ride,camZ=ride?.z??0,tuning){
    const stop=ride?.station==='kasai',service=stop?'local':ride?.service;
    const distance=-camZ;
    root.visible=(service==='local'||service==='express')&&!(ride.originZ>0)&&(stop||(distance>704&&distance<4292));
    if(!root.visible)return;
    island.position.x=service==='express'?4.8:0;
    for(const {g,from,to,service:kind,range} of sections){
      g.visible=(!kind||kind===service)&&distance>from-range&&distance<to+range;
    }
    if(wheelRing.visible)animateWheel(tuning?.elapsed??0);
    const t=((ride.distance??distance)-3453)/22.5;
    water.visible=distance>A-396&&distance<B+396;
    water.material.uniforms.elapsed.value=t*(tuning?.rate??1)+(tuning?.offset??0);
    const night=tuning?tuning.daylight==='night':(sun?.intensity??5)<1;
    water.material.uniforms.night.value=night?1:0;
    if(sun)direction.subVectors(sun.position,sun.target.position).normalize();
    station.emissiveIntensity=(night?3.5:1)*(tuning?.emissive??1)*(tuning?.lamps??1);
    lights.color.setScalar((night?2.4:.35)*(tuning?.lamps??1));
    boat.position.set(-82+2.93*t,river+.06*Math.sin(t*1.87),-3393-.28*t);
    for(let i=0;i<2;i++){
      // Wrap only the distant ends of the two traffic convoys.
      const current=both[i]*t*16.5;
      lanes[i].position.z=current+Math.round((camZ+609-current)/1218)*1218;
      lanes[i].position.y=distance>A-100&&distance<B+100?-3.27:-3.79;
    }
  }
  return {root,update,colliders,walk};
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

