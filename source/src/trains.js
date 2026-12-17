import {STATION_NAMES as N} from './station-names.js';
import {stopDoors} from './doors.js';
import {CYCLE,tokyoService} from './services.js';
// All geometry is in metres. A train is authored facing +Z; the Tokyo service
// is turned as a whole, so local −X in either train is the platform side.
const APPROACH = 57, DWELL = 26, LEAD = 4.5;
const MUSASHINO={name:'武蔵野線',series:'E231系',red:false,band:0xeb641d,seats:0x537a9a};
const KEIYO={name:'京葉線',series:'E233系5000番代',red:true,band:0xd00844,seats:0xae415b,code:'ケヨ 506',run:'1524Y',express:true};
const SERVICES = [
  { ...MUSASHINO,track:1,cars:8,x:7.15,z:-20,direction:1,arrival:61,destination:'府中本町',latin:'Fuchu-Hommachi',code:'MU21',run:'1531E' },
  { ...MUSASHINO,track:2,cars:8,x:-7.15,z:60,direction:-1,arrival:16,destination:'東京',latin:'Tokyo',code:'MU22',run:'1524E' }
];
const DOORS = [-7.2,-2.4,2.4,7.2], SIGNS=[-1,1];
const CAB_JOIN=8.988, FLOOR_TOP=.0405, FLOOR_COLOR=0x958d86;
const steel=0xbac3c6, bright=0xe7e9e6, dark=0x1a2328, rubber=0x14191d, sill=0x626f77;
const ink=0x242e33, plastic=0xe8e4d9, rail=0xb6bdbe;
const white=0xffffff;
function measure(t,s) {
  const cycle=Math.floor((t-s.arrival+APPROACH)/CYCLE);
  const p=t-s.arrival-CYCLE*cycle;
  // Shortened demo timetable; piecewise constant acceleration with a speed
  // limit off the platform, exactly stationary for the whole door cycle.
  const run=(dt,a)=>dt<22?a*dt*dt:a*44*(dt-11);
  const dz=p<0?-run(-p,.46):p>DWELL?run(p-DWELL,.43):0;
  const service=s.track===2?tokyoService(cycle):'local';
  if(service==='pass'){
    // One unboardable through working follows the express; never show an
    // open door or a boarding prompt while it travels through Maihama.
    const moving=p>=-37&&p<=DWELL+24;
    return {p,dz: moving ? p*19.4 : -1500,state:moving?'通過':'待機中',cycle,service,door:0,canCross:false};
  }
  const doors=stopDoors(p,DWELL);
  const label={opening:'開扉中',open:'停車中',bell:'発車ベル',closing:'閉扉中',closed:p<1?'到着':'発車前'};
  const state=p<-37?'待機中':p<-23?'接近中':p<0?'進入中':p<DWELL?label[doors.doorState]:p<DWELL+24?'発車中':'出発済';
  return {p,dz,state,cycle,service,...doors};
}

// One text/print atlas per livery. No loaded artwork, external fonts, URLs or
// opaque decals over the passenger windows. Signs remain legible in shadows.
function printAtlas(T,s){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const a=c.getContext('2d'), red=s.red;
  const band=red?'#c90940':'#eb6219';
  const tiles={};
  function fill(x,y,w,h,col){a.fillStyle=col;a.fillRect(x,y,w,h);}
  function text(str,x,y,size,col,w,weight=700){
    a.font=weight+' '+size+'px "Noto Sans CJK JP", "Yu Gothic", "Meiryo", Arial, sans-serif';
    a.textAlign='center';a.textBaseline='middle';a.fillStyle=col;a.fillText(str,x,y,w);
  }
  function tile(name,x,y,w,h,bg,draw){
    tiles[name]=[(x+2)/c.width,1-(y+h-2)/c.height,(x+w-2)/c.width,1-(y+2)/c.height];
    a.save();a.translate(x,y);fill(0,0,w,h,bg);draw(w,h);a.restore();
  }
  function grid(w,h){
    for(let x=3;x<w;x+=4)fill(x,0,1,h,'rgba(0,0,0,.3)');
    for(let y=3;y<h;y+=4)fill(0,y,w,1,'rgba(0,0,0,.3)');
  }
  const dest = s.destination.length>4?s.destination:s.destination.split('').join('　');
  tile('led',0,0,960,180,'#070b0e',(w,h)=>{
    if(red){
      fill(11,12,330,154,'#e4f3fc');
      text(s.pass?'回送':s.express?'急行':'各駅停車',176,72,68,'#142433',309);
      text(s.pass?'Out of service':s.express?'Express':'Local',176,135,35,'#142433',235);
      text(dest,647,70,106,'#fffff9',550);
      text(s.latin,647,142,44,'#fcfff7',460);
    }else{
      text(s.pass?'回送':'各駅停車',153,86,62,'#ff783a',285,500);
      text(dest,634,68,105,'#ff8d3e',545,500);
      text(s.latin,634,145,44,'#ffa951',399,500);
    }
    grid(w,h);
  });
  tile('route',0,180,960,168,'#0a0f13',(w,h)=>{
    if(red){
      fill(10,10,300,148,'#f1f8fa');
      text(s.pass?'回送':s.express?'急行':'各駅停車',158,61,63,'#10222a',276);
      text(s.pass?'Out of service':s.express?'Express':'Local',158,127,31,'#162b35',255);
    }else text(s.pass?'回送':'武蔵野線',162,80,64,'#ff7a31',270,500);
    text(dest,644,60,98,red?'#fffdec':'#ff9449',555);
    text(s.latin,644,133,41,red?'#fffdec':'#ff9449',470);
    grid(w,h);
  });
  tile('run',960,0,390,126,'#0d1215',(w,h)=>{
    text(s.run,195,59,93,'#ff7535',346,500);grid(w,h);
  });
  tile('set',1350,0,320,116,'#102027',()=>{
    text(s.code.replace('ケヨ ',''),160,55,86,'#e8f5f4',274);
  });
  tile('operator',960,126,780,91,'#121c21',()=>{
    text('EAST JAPAN RAILWAY COMPANY',390,42,44,'#e7eeee',738,700);
  });
  for(let i=0;i<10;i++)tile('car'+(i+1),976+102*i,229,98,98,'#243440',()=>{
    text(i+1,49,46,70,'#f8f9f3',87);
  });
  tile('caution',0,355,496,120,'#ffce34',()=>{
    fill(16,15,82,90,'#26292a');text('！',60,55,72,'#ffdd36',78);
    text('ドアにご注意',293,55,54,'#26292a',374);
  });
  tile('guide',500,355,610,120,'#ffffff',()=>{
    fill(0,0,104,120,band);text('→',52,55,70,'#fffffa',82);
    text('ひらくドアに注意',357,52,47,'#242d33',466);
    fill(110,96,491,7,band);
  });
  tile('crew',1122,355,407,120,'#c6cece',()=>{
    text('乗 務 員 室',203,56,55,'#1d2e36',388);
  });
  tile('badge',1544,355,492,120,'#eff0e8',()=>{
    text(s.code,246,57,64,'#2d4047',441);
  });
  tile('routeMap',0,480,1024,246,'#eeefeb',()=>{
    fill(0,0,1024,61,'#253345');
    text(red?'京葉線　　Keiyō Line':'武蔵野線　　Musashino Line',251,28,35,'#fff',475);
    text(N.maihama.ja+'  '+N.maihama.en,849,29,37,'#fff',312);
    fill(42,146,935,14,band);
    const names=red?['東京','八丁堀','越中島','潮見','新木場',N.kasai.ja,N.maihama.ja,N.urayasu.ja,'市川塩浜','二俣新町','南船橋']:['東京','八丁堀','越中島','潮見','新木場',N.kasai.ja,N.maihama.ja,N.urayasu.ja,'市川塩浜','西船橋','船橋法典'];
    names.forEach((name,i)=>{
      const x=49+i*92;fill(x-7,140,15,25,i===6?'#ffad12':'#3d5669');
      text(name,x,i%2?103:199,25,'#152930',110);
    });
  });
  tile('priority',1028,480,352,214,'#30779b',()=>{
    text('優先席',176,46,58,'#ffffff',266);
    text('Priority seats',176,99,28,'#ffffff',315);
    for(let j=0;j<4;j++){
      const x=56+j*79;fill(x-29,129,58,65,'#fff');
      fill(x-15,165,30,8,'#2a6688');fill(x-15,146,9,26,'#2a6688');fill(x+6,166,9,20,'#2a6688');
      fill(x-17,134,13,11,'#2a6688');
    }
  });
  tile('ad',1384,480,658,270,'#a9d9e2',()=>{
    fill(0,192,658,78,'#3588a3');
    a.fillStyle='#fff0a2';a.beginPath();a.arc(540,100,64,0,2*Math.PI);a.fill();
    for(let i=0;i<11;i++)fill(340+i*27,190-((i*37)%76),18,(i*37)%76,'#2e6272');
    text('海辺の休日',204,96,58,'#203f51',358);
    text('B A Y S I D E',196,154,26,'#344f62',343);
    text('水辺を、歩こう。',322,229,36,'#f9fcf5',532);
  });
  tile('notice',0,734,650,280,'#f1ecdd',()=>{
    fill(0,0,650,66,'#264d5b');
    text('車内マナーのお願い',325,31,43,'#fff',570);
    for(let j=0;j<3;j++){
      const x=112+215*j;
      a.strokeStyle='#496876';a.lineWidth=8;a.beginPath();a.arc(x,144,50,0,2*Math.PI);a.stroke();
      fill(x-19,116,38,53,'#456877');
      text(['通話はお控えください','荷物は手元に','座席は譲り合って'][j],x,236,21,'#253f4b',190);
    }
  });
  tile('emergency',660,734,346,280,'#dc3435',()=>{
    text('SOS',173,81,108,'#fff',300);text('非常通報器',173,177,49,'#fff',284);
    text('EMERGENCY',173,234,33,'#fff',280);
  });
  tile('window',1010,734,352,280,'#fafbf5',()=>{
    fill(0,0,352,43,'#244451');
    text('あぶない！',176,96,56,'#cf251e',327);
    text('かけこみ乗車は',176,169,41,'#1d343d',331);
    text('おやめください',176,226,41,'#1d343d',331);
  });
  tile('serial',1372,767,666,241,'#b6c1c5',()=>{
    text(s.series,333,75,62,'#36444a',629,500);
    text(s.code,333,179,48,'#354148',620,500);
  });
  const map=new T.CanvasTexture(c);
  map.name='train:print:'+s.series;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return {tiles,map};
}

// Geometry writer. Each material/transform pair produces a single indexed
// mesh for the complete consist, irrespective of door/car count.
function writer(T,group,materials,tiles){
  const batches=new Map(),palette=new Map();
  let zOrigin=0, turn=1, moving=0;
  const slot=(k)=>{
    const id=k+':'+moving;
    if(!batches.has(id))batches.set(id,{k,moving,p:[],c:[],uv:[],i:[],cars:[]});
    return batches.get(id);
  };
  const linear=c=>{
    let col=palette.get(c);
    if(!col){col=new T.Color(c);palette.set(c,col);}
    return col;
  };
  function quad(k,c,a,b,d,e,tile,reverse=false){
    const batch=slot(k),idx=batch.p.length/3,color=linear(c);
    if(batch.lastZ!==zOrigin){
      batch.lastZ=zOrigin;
      batch.cars.push({z:zOrigin,begin:batch.i.length});
    }
    const triangle=d===e;
    for(const v of triangle?[a,b,d]:[a,b,d,e]){
      batch.p.push(turn*v[0],v[1],zOrigin+turn*v[2]);
      batch.c.push(color.r,color.g,color.b);
      if(k==='steel')batch.uv.push((v[0]+v[2])*.372,(v[1]+.43)*.308);
    }
    if(tile){
      const [u,v,w,h]=tiles[tile];
      batch.uv.push(u,v,w,v,w,h,u,h);
    }
    if(reverse){batch.i.push(idx,idx+2,idx+1);if(!triangle)batch.i.push(idx,idx+3,idx+2);}
    else{batch.i.push(idx,idx+1,idx+2);if(!triangle)batch.i.push(idx,idx+2,idx+3);}
  }
  function side(k,c,x,y,z,h,w,tile){
    const v=(x<0?-1:1)*w*.5;
    quad(k,c,[x,y,z+v],[x,y,z-v],[x,y+h,z-v],[x,y+h,z+v],tile);
  }
  function front(k,c,x,y,z,w,h,tile,rake=0){
    quad(k,c,[x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y+h,z-rake],[x-w*.5,y+h,z-rake],tile);
  }
  function box(k,c,x,y,z,w,h,d){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,n=z-d*.5,f=z+d*.5;
    const a=[l,b,n],j=[r,b,n],m=[r,t,n],u=[l,t,n],e=[l,b,f],o=[r,b,f],g=[r,t,f],v=[l,t,f];
    quad(k,c,e,o,g,v);quad(k,c,j,a,u,m);quad(k,c,o,j,m,g);
    quad(k,c,a,e,v,u);quad(k,c,v,g,m,u);quad(k,c,a,j,o,e);
  }
  // Thin rail or wiper arm, oriented on an arbitrary segment.
  function bar(k,c,p,q,d){
    const a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a).normalize();
    const e=new T.Vector3(1,0,0);
    if(Math.abs(v.x)>.9)e.set(0,0,1);
    const n=e.cross(v).normalize().multiplyScalar(d*.5);
    const t=v.clone().cross(n);
    const ring=P=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([u,w])=>[P.x+n.x*u+t.x*w,P.y+n.y*u+t.y*w,P.z+n.z*u+t.z*w]);
    const p1=ring(a),p2=ring(b);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(k,c,p1[i],p1[j],p2[j],p2[i]);}
  }
  function finish(){
    const pockets=[new T.Group(),new T.Group()];
    pockets.forEach((o,i)=>{o.name=i?'ホーム側戸・前方':'ホーム側戸・後方';group.add(o);});
    // Cars were appended in order. Intersect once in train-local space,
    // then submit only the contiguous visible span of each material. Shadow
    // passes still see every car, including off-camera shadow casters.
    const clip=new T.Matrix4(),frustum=new T.Frustum(),cell=new T.Box3();
    const count=group.userData.cars;
    const centers=Array.from({length:count},(_,n)=>20*n-10*(count-1));
    let seenFrame=-1,seenCamera=null,zMin,zMax;
    function select(renderer,camera){
      if(seenFrame===renderer.info.render.frame&&seenCamera===camera)return;
      seenFrame=renderer.info.render.frame;seenCamera=camera;
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
      frustum.setFromProjectionMatrix(clip);
      zMin=Infinity;zMax=-Infinity;
      for(const z of centers){
        cell.min.set(-1.55,-1.13,z-10.32);cell.max.set(1.55,4.01,z+10.32);
        if(frustum.intersectsBox(cell)){zMin=Math.min(zMin,z);zMax=Math.max(zMax,z);}
      }
    }
    for(const b of batches.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      if(b.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingSphere();
      const m=new T.Mesh(g,materials[b.k]);
      m.name=group.name+' / '+b.k+(b.moving?' / '+b.moving:'');
      m.castShadow=b.k==='steel'||b.k==='body';
      m.receiveShadow=!materials[b.k].transparent&&b.k!=='lamp'&&b.k!=='print';
      m.renderOrder=b.k==='cabGlass'?4:b.k.startsWith('windshield')?3:b.k==='glass'?2:0;
      const cars=b.cars;
      m.onBeforeRender=(renderer,scene,camera)=>{
        select(renderer,camera);
        let a=0,j=cars.length;
        while(a<j&&cars[a].z<zMin)a++;
        while(j>a&&cars[j-1].z>zMax)j--;
        const start=cars[a]?.begin??g.index.count;
        g.setDrawRange(start,(cars[j]?.begin??g.index.count)-start);
      };
      m.onAfterRender=()=>g.setDrawRange(0,Infinity);
      m.onBeforeShadow=()=>g.setDrawRange(0,Infinity);
      (b.moving?pockets[(b.moving+1)/2]:group).add(m);
    }
    batches.clear();
    return pockets;
  }
  return {quad,side,front,box,bar,finish,
    at(z,dir=1){zOrigin=z;turn=dir;},leaf(n){moving=n;}};
}

// Window seals are annuli, not painted windows: both the side light and the
// door aperture give a real sight line through to the opposite bench.
function glazing(w,sid,x,z,y,width,height,r,door=false){
  const {quad,side}=w, a=x*sid;
  const th=door?.029:.038;
  const contour=(pad,cx)=>{
    const u=width*.5-pad,v=height*.5-pad,rad=Math.max(.008,r-pad),out=[];
    for(const [j,k] of [[1,-1],[1,1],[-1,1],[-1,-1]]){
      for(let i=0;i<=3;i++){
        const angle=(out.length/4-1)*Math.PI/2+i*Math.PI/24;
        out.push([cx*sid,y+k*(v-rad)+Math.sin(angle)*rad,z-sid*(j*(u-rad)+Math.cos(angle)*rad)]);
      }
    }
    return out;
  };
  const outer=contour(0,x+.006),inner=contour(th,x+.009),lip=contour(th+.009,x-.007);
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    quad(door?'steel':'trim',rubber,outer[i],outer[j],inner[j],inner[i]);
    quad(door?'steel':'trim',sill,inner[i],inner[j],lip[j],lip[i]);
    if(i%4!==3){
      const u=i<8?1:-1,v=i<4||i>=12?-1:1;
      const q=[a,y+v*height*.5,z-sid*u*width*.5];
      quad('steel',steel,outer[j],outer[i],q,q);
    }
  }
  side('glass',0x3b647b,sid*(x-.009),y-height*.5+.013,z,height-.026,width-.026);
}

function belt(w,s,sid,x,z,len,door=false){
  const {side}=w,red=s.red,k=door?'steel':'body';
  const face=(c,y,h)=>side(k,c,sid*x,y,z,h,len);
  if(red){
    face(0x9d1234,.427,.025);face(s.band,.452,.251);face(0xe83a5b,.703,.013);
  }else{
    face(0x583733,.372,.058);face(0xeae8e0,.430,.025);
    face(s.band,.455,.217);face(0xeeeae4,.672,.028);face(0x5e3932,.700,.045);
  }
}
function passengerDoor(w,s,sid,z,number){
  const {side,box}=w,red=s.red;
  // 1.30 m opening. Each leaf slides behind the solid stainless door pocket,
  // so opening a door does not cover the neighboring passenger window.
  for(const d of SIGNS){
    const a=z+d*.325;
    w.leaf(sid<0?d:0);
    const slab=(col,y,h,l=.65,c=a)=>box('steel',col,1.406*sid,y+h/2,c,.044,h,l);
    slab(0xbcc4c5,.042,.810);
    slab(0xcfd3d4,1.817,.115);
    for(const j of SIGNS)slab(steel,.852,.965,.097,a+j*.2765);
    glazing(w,sid,1.429,a,1.3345,.456,.965,.08,true);
    if(red)belt(w,s,sid,1.431,a,.649,true);
    side('steel',0x737c7f,sid*1.432,.066,a,.027,.636);
    side('steel',rubber,sid*1.433,.046,z+d*.011,1.884,.022);
    side('steel',0xefd458,sid*1.434,.083,z+d*.036,1.81,.012);
    side('print',white,sid*1.436,1.065,a,.064,.265,'guide');
    if(d===1)side('print',white,sid*1.436,1.156,a,.136,.169,'window');
  }
  w.leaf(0);
  for(const d of SIGNS){
    box('trim',rubber,sid*1.45,1.005,z+d*.664,.053,1.936,.029);
    side('trim',0xf4f4e9,sid*1.476,.038,z+d*.685,1.911,.021);
    side('trim',0x828d90,sid*1.477,.065,z+d*.702,1.86,.009);
  }
  box('trim',0x657077,sid*1.448,1.943,z,.067,.037,1.349);
  box('trim',bright,sid*1.443,.03,z,.132,.028,1.344);
  box('trim',0x6a716e,sid*1.436,.048,z,.017,.005,1.29);
  box('interior',0xf1bc41,sid*1.263,.043,z,.208,.004,1.326);
  side('print',white,sid*1.47,1.973,z,.087,.367,'caution');
  // Interior lintel, LCD/line diagram, location of emergency intercom.
  box('interior',plastic,sid*1.345,2.096,z,.109,.279,1.42);
  const inward=(t,z,y,h,b)=>{
    const x=sid*1.286,bh=sid*b*.5;
    w.quad('print',white,[x,y,z-bh],[x,y,z+bh],[x,y+h,z+bh],[x,y+h,z-bh],t);
  };
  inward('routeMap',z,1.986,.223,.944);
  inward('emergency',z+sid*.592,2.015,.16,.168);
  if(number===3||number===0){
    const u=z+sid*(number===3?-.90:.90);
    side('print',white,sid*1.48,1.655,u,.179,.179,'car'+s.carNo);
  }
  if((number===1&&sid>0)||(number===2&&sid<0)){
    const a=z-sid*1.21;
    box('trim',ink,sid*1.457,2.092,a,.042,.20,1.088);
    side('print',white,sid*1.481,1.998,a,.166,1.012,'route');
  }
  if(red&&number===2)side('print',white,sid*1.477,.135,z-sid*1.353,.115,.344,'serial');
}

function saloonBay(w,s,sid,z0,z1,endSeat,cab){
  const {box,side,quad,bar}=w, z=(z1+z0)*.5, len=z1-z0;
  // A dedicated, narrow cab door replaces the end pair of seats.
  if(cab){
    const zc=z+cab*.03;
    // Both crew doors have real apertures instead of painted dark rectangles.
    const W=s.red?.49:.46,H=s.red?.77:.72,Y=1.415;
    const wall=(y0,y1,zlo,zhi)=>{
      if(zhi>zlo)box('steel',0xc0c8cb,sid*1.418,(y0+y1)/2,
        (zlo+zhi)/2,.09,y1-y0,zhi-zlo);
    };
    const left=zc-W/2,right=zc+W/2,bottom=Y-H/2,top=Y+H/2;
    wall(.014,bottom,z0,z1);wall(top,2.129,z0,z1);
    wall(bottom,top,z0,left);wall(bottom,top,right,z1);
    for(const sign of SIGNS){
      side('trim',ink,sid*1.466,.116,zc+sign*.371,1.912,.014);
    }
    for(const y of [.116,2.014])side('trim',ink,sid*1.466,y,zc,.014,.743);
    for(const sign of SIGNS){
      side('trim',rubber,sid*1.474,bottom,zc+sign*(W-.032)/2,H,.032);
      side('trim',rubber,sid*1.474,Y+sign*(H-.032)/2-.016,zc,.032,W);
    }
    side('glass',0x3b647b,sid*1.47,bottom+.022,zc,H-.044,W-.044);
    side('print',white,sid*1.475,.813,zc,.104,.36,'crew');
    box('trim',bright,sid*1.483,.96,zc+cab*.311,.029,.151,.022);
    belt(w,s,sid,1.474,zc,len);
    return;
  }
  const pane=endSeat?Math.min(len-.53,1.038):2.182;
  const paneZ=z,half=(len-pane)/2;
  const wall=(c,y,h,l=len,q=z)=>box('steel',c,sid*1.412,y+h*.5,q,.11,h,l);
  wall(0xc6cccb,.024,.782);
  wall(0xcad1d1,1.844,.126);
  for(const j of SIGNS){
    const at=paneZ+j*(pane+half)*.5;
    wall(steel,.806,1.038,half,at);
    // Thread of light at the jamb and the recessed seal on the inside.
    side('interior',plastic,sid*1.355,.804,at,1.04,half);
  }
  glazing(w,sid,1.467,paneZ,1.325,pane,1.038,.098);
  if(!endSeat){
    box('trim',0x354449,sid*1.456,1.313,paneZ,.033,.969,.027);
    side('trim',0x8e999b,sid*1.478,.844,paneZ,.943,.011);
  }
  belt(w,s,sid,1.469,z,len);
  side('trim',0xe6e9e8,sid*1.47,.764,z,.016,len);
  side('trim',0x889596,sid*1.47,.112,z,.012,len);
  const priority=endSeat&&z*sid<0;
  if(priority)side('print',white,sid*1.472,1.28,paneZ,.176,.293,'priority');
  // Warm upholstery, visual breaks between positions and a thin return lip.
  const h=priority?0x64779a:s.seats, steelLeg=0x7c8588;
  const width=len-.268;
  box('interior',0x828f93,sid*1.141,.212,z,.37,.33,width-.06);
  box('interior',h,sid*1.066,.429,z,.555,.129,width);
  box('interior',h,sid*1.301,.669,z,.113,.389,width);
  box('interior',0xdddad0,sid*1.14,.354,z,.652,.046,width);
  const count=endSeat?3:7;
  for(let n=1;n<count;n++){
    const q=z-width*.5+n*width/count;
    side('interior',priority?0x98a4b4:(s.red?0xe87383:0x7299ab),sid*.785,.38,q,.105,.012);
  }
  box('interior',0xc9d0cd,sid*1.13,1.793,z,.478,.029,width);
  for(const j of SIGNS){
    const q=z+j*width*.5;
    box('interior',plastic,sid*1.069,.672,q,.60,.636,.035);
    bar('interior',rail,[sid*.779,.864,q],[sid*.779,1.888,q],.034);
    bar('interior',rail,[sid*.779,1.888,q],[sid*1.29,2.067,q],.034);
    bar('interior',rail,[sid*.779,1.287,q],[sid*1.18,1.31,q],.024);
  }
  const x=sid*1.331,t=sid*Math.min(width*.37,.313);
  quad('print',white,[x,1.877,z-t],[x,1.877,z+t],[x,2.121,z+t],[x,2.121,z-t],priority?'priority':s.carNo%2?'ad':'notice');
  if(!endSeat){
    bar('interior',rail,[sid*.779,.438,z],[sid*.779,1.889,z],.03);
    box('interior',0xdae0dd,sid*1.181,.854,z,.055,.029,width);
  }
}

// A closed crew door with real vision lights. Keep the passenger face on
// the same 7.938 m plane as the walking cylinder limit (see contact.js).
function cabPartition(w,dir){
  const {quad,box}=w;
  const slab=(k,c,x0,x1,y0,y1,z=7.977,d=.078)=>
    box(k,c,(x0+x1)/2,(y0+y1)/2,dir*z,x1-x0,y1-y0,d);
  const wall=0xb7c0bd;
  slab('interior',wall,-1.376,1.376,2.092,2.267);
  for(const j of SIGNS){
    const at=j*.873;
    slab('interior',wall,at-.503,at+.503,.034,.956);
    slab('interior',wall,at-.503,at+.503,1.922,2.092);
    for(const edge of [-.452,.452])
      slab('interior',wall,at+edge-.051,at+edge+.051,.956,1.922);
    // Stainless jambs and a recessed draught seal at the crew door.
    box('trim',sill,j*.362,1.063,dir*7.973,.016,2.058,.084);
    box('trim',bright,j*.346,1.063,dir*7.973,.016,2.058,.084);
  }
  slab('interior',plastic,-.338,.338,.034,.956);
  slab('interior',plastic,-.338,.338,1.922,2.092);
  for(const [x,half] of [[-.873,.401],[0,.338],[.873,.401]]){
    for(const j of SIGNS){
      box('trim',rubber,x+j*(half-.015),1.439,dir*7.977,.030,.966,.076);
      box('trim',rubber,x,1.439+j*.468,dir*7.977,2*half-.06,.030,.076);
    }
    // A single pane, not a transparent box with duplicated faces.
    w.front('cabGlass',0x375968,x,.986,dir*7.973,2*half-.06,.906);
  }
  const z=dir*7.932, x=dir*.154;
  quad('print',white,[x,.783,z],[-x,.783,z],[-x,.874,z],[x,.874,z],'crew');
  box('trim',sill,-dir*.260,.806,dir*7.933,.053,.183,.009);
  box('trim',rail,-dir*.206,.831,dir*7.904,.149,.023,.031);
  box('trim',rail,0,.143,dir*7.935,.664,.181,.007);
}

function body(w,s,cab){
  const {box,quad,side,bar}=w;
  const high=cab===1?CAB_JOIN:9.77,low=cab===-1?-CAB_JOIN:-9.77;
  const z=(high+low)*.5, len=high-low;
  // Curved upper shoulder. Separate steel facets pick up the sky, fascia
  // and platform in the station probe at different grazing angles.
  const roof=[[1.465,2.204],[1.457,2.321],[1.429,2.427],[1.369,2.509],[1.286,2.562],[1.16,2.607],[.95,2.636],[.58,2.665],[0,2.68]];
  box('steel',0x929d9c,0,-.071,z,2.819,.198,len);
  box('interior',FLOOR_COLOR,0,FLOOR_TOP-.0065,z,2.837,.013,len);
  box('interior',0xd9d9ce,0,2.303,z,2.75,.077,len);
  for(const sid of SIGNS){
    for(let n=0;n<roof.length-1;n++){
      const [a,b]=roof[n],[c,d]=roof[n+1];
      quad('steel',n<4?steel:0x909a9b,[sid*a,b,high],[sid*a,b,low],[sid*c,d,low],[sid*c,d,high],undefined,sid===-1);
    }
    box('steel',0xc4ccca,sid*1.405,2.094,z,.12,.269,len);
    box('steel',0x707b7f,sid*1.429,-.018,z,.066,.067,len);
    side('body',s.band,sid*1.468,2.155,z,.122,len);
    if(!s.red)side('body',0x4e3831,sid*1.468,2.128,z,.027,len);
    side('trim',0x6f8389,sid*1.469,2.29,z,.016,len);
    box('trim',0xd5dbda,sid*1.449,2.319,z,.06,.026,len);
    box('interior',0xe6dfcb,sid*.608,2.234,z,.185,.064,len-.171);
    box('lamp',0xffefd6,sid*.608,2.196,z,.117,.023,len-.286);
    box('interior',rail,sid*.684,1.938,z,.034,.034,len-.356);
    // Straps have visible eyelets and open handles (no textured billboards).
    const zLo=cab===-1?-7.9:-9.16, zHi=cab===1?7.9:9.16;
    for(let at=zLo;at<=zHi;at+=.534){
      const x=sid*.684,p=Math.abs(at)>8?0xe5ac36:0xe9e8de;
      const y=Math.abs(at)>8?1.525:1.641;
      side('interior',0x686762,x,y+.117,at,1.938-y-.117,.026);
      const [a,b,c]=[[x,y+.132,at],[x,y,at-.07],[x,y,at+.07]];
      // A double-sided sheet loop is considerably cheaper than a torus here.
      const top=[x,y+.094,at],lt=[x,y+.021,at-.043],rt=[x,y+.021,at+.043];
      quad('interior',p,a,b,lt,top);quad('interior',p,b,c,rt,lt);quad('interior',p,c,a,top,rt);
    }
    let edge=low;
    for(let i=0;i<=4;i++){
      const end=i===4?high:DOORS[i]-.674;
      if(end-edge>.16)saloonBay(w,s,sid,edge,end,i===0||i===4,(i===0&&cab===-1)||(i===4&&cab===1)?cab:0);
      if(i!==4){
        passengerDoor(w,s,sid,DOORS[i],i);edge=DOORS[i]+.674;
      }
    }
  }
  for(const dir of SIGNS){
    if(cab===dir){
      cabPartition(w,dir);
      continue;
    }
    const end=dir*9.72;
    box('steel',0x939b9b,0,1.235,end,2.79,2.59,.09);
    box('interior',0xbfc3c1,0,1.144,dir*9.661,2.679,2.234,.067);
    box('interior',0xe8e6dd,0,1.044,dir*9.611,.839,2,.047);
    box('interior',0x39515a,0,1.278,dir*9.58,.688,1.156,.037);
    bar('interior',rail,[.348,.835,dir*9.551],[.348,1.186,dir*9.551],.024);
  }
}

// An articulated cab end: a raked wraparound screen, separately modelled
// corner shoulders, inset dashboard, lights, wipers, skirt and coupler.
function face(w,s,lead){
  const {quad,box,front,bar}=w,red=s.red;
  const rake=red?.100:.025;
  const plane=y=>9.937-Math.max(0,y-.535)*rake;
  const section=(y,x=1.463,depth=plane(y),flat=red?1.216:1.277)=>{
    const r=x-Math.min(flat,x-.116),ret=[];
    const pts=[[x,8.971],[x,depth-r-.07],[x-r*.077,depth-r*.617],[x-r*.293,depth-r*.293],[x-r*.617,depth-r*.077],[x-r,depth]];
    for(const [a,b] of pts)ret.push([-a,y,b]);
    for(let i=pts.length-1;i>=0;i--)ret.push([pts[i][0],y,pts[i][1]]);
    return ret;
  };
  const layers=red?[
    [-.159,1.313,9.789,0x596269],[.003,1.392,9.891,0xaeb5b5],[.081,1.416,9.932,0xe6e8e5],
    [.392,1.456,plane(.392),0x969b9f],[.731,1.463,plane(.731),0xcb1020],
    [.742,1.463,plane(.742),0xbf1a42],[.951,1.463,plane(.951),0x111c21],
    [2.032,1.463,plane(2.032),0x192329],[2.292,1.456,plane(2.292),0x111c21],
    [2.385,1.427,plane(2.385)-.008,0x111c21],[2.475,1.382,plane(2.475)-.038,0x182329],
    [2.541,1.312,plane(2.541)-.089,0xbec8ca],[2.606,1.169,9.479,0xe5e9e7],
    [2.651,.889,9.344,0xa3b0b0],[2.68,.532,9.197,0x808b8c]
  ]:[
    [-.147,1.357,9.783,0x596269],[.014,1.396,9.898,0xabb3b5],[.284,1.425,9.922,0xc7cfcf],
    [.365,1.453,plane(.365),0xd5d9da],[.393,1.46,plane(.393),0xf0eee5],
    [.682,1.463,plane(.682),s.band],[.729,1.463,plane(.729),0xeee9df],
    [.794,1.463,plane(.794),0xeaeae6],[.963,1.463,plane(.963),0x121c22],
    [2.034,1.463,plane(2.034),0x142028],[2.341,1.458,plane(2.341),0x111b1d],
    [2.404,1.426,plane(2.404)-.015,0x121c21],[2.5,1.356,9.805,0xced4d4],
    [2.579,1.212,9.669,0xdfdfdb],[2.644,.963,9.518,0x999e9d],[2.68,.54,9.28,0x798287]
  ];
  // Split the curved shell at the exact saloon floor height. Sharing its
  // contour keeps the footwell sealed without a box poking out of the nose.
  const cut=layers.findIndex(([y])=>y>FLOOR_TOP);
  const [y0,x0,z0]=layers[cut-1],[y1,x1,z1,color]=layers[cut];
  const t=(FLOOR_TOP-y0)/(y1-y0);
  layers.splice(cut,0,[FLOOR_TOP,x0+(x1-x0)*t,z0+(z1-z0)*t,color]);
  let prev;
  layers.forEach(([y,width,d,c],n)=>{
    const cur=section(y,width,d);
    if(n===cut||n===0){
      const bottom=n===0;
      const p=cur.map(([x,h,z])=>[x,h,Math.max(CAB_JOIN,z)]);
      for(let i=0;i<5;i++)quad(bottom?'steel':'interior',bottom?c:FLOOR_COLOR,
        p[i],p[i+1],p[10-i],p[11-i],undefined,bottom);
    }
    if(prev){
      for(let i=1;i<cur.length;i++){
        if(i===6&&(y===2.032||y===2.034))continue;
        let col=c;
        if(red && i!==6 && y>.39 && y<2.542)col=0xe4e9e6;
        if(!red && i!==6 && (y>.73||y<.39))col=0xd1d8d8;
        quad('body',col,prev[i-1],prev[i],cur[i],cur[i-1]);
      }
    }
    prev=cur;
  });
  for(let i=0;i<5;i++)quad('steel',0x909a99,prev[i],prev[11-i],prev[10-i],prev[i+1]);
  const screen=(k,col,x,y,b,h,pad=0,tile)=>front(k,col,x,y,plane(y)+pad,b,h,tile,h*rake);
  // Matched one-sided surfaces: a reflective exterior and restrained tint
  // from the cab. No station reflection should glow over a dark tunnel.
  screen('windshieldOuter',0x375666,0,.948,red?2.457:2.558,1.097,.002);
  screen('windshield',0x234151,0,.948,red?2.457:2.558,1.097,.002);
  box('trim',0x182027,0,2.129,9.274,2.628,.244,.688);
  for(const j of SIGNS){
    box('trim',0x182027,j*1.308,1.537,9.202,.132,1.142,.526);
    bar('trim',ink,[j*1.177,.955,plane(.955)-.046],[j*1.177,2.028,plane(2.028)-.046],.058);
  }
  box('trim',0x243440,0,.863,9.23,2.489,.514,.943);
  box('trim',0x384b53,.696,1.115,9.429,.885,.123,.363);
  // The driver's seat and instrument hood sit to the left of the forward
  // sightline (+X in cab coordinates). Keep the centre clear at eye level.
  box('trim',0x23323c,.853,1.242,8.601,.472,.636,.152);
  box('trim',0x32444e,.853,1.593,8.605,.326,.12,.136);
  box('trim',0x19262d,.853,.879,8.674,.481,.114,.417);
  box('trim',sill,.853,.429,8.661,.104,.823,.104);
  box('trim',ink,.717,1.187,9.269,.756,.211,.205);
  for(let i=0;i<2;i++){
    const x=.544+i*.346;
    box('trim',0x172c38,x,1.192,9.162,.308,.144,.012);
    for(let k=0;k<4;k++)
      box('lamp',k===1?0x6d995b:0x43616f,x-.104+k*.069,1.159,9.154,.049,.012,.006);
  }
  box('trim',0x30414a,-.696,1.09,9.432,.885,.099,.363);
  for(const j of SIGNS){
    screen('trim',0x10191d,j*(red?1.198:1.239),.931,.052,1.137,.015);
    const x=j*.493;
    const arm=(u,y)=>[x+u,y,plane(y)+.054];
    bar('trim',rubber,arm(.437,.991),arm(-.116,1.111),.022);
    bar('trim',0x151e24,arm(.422,.978),arm(-.113,1.085),.013);
    bar('trim',rubber,arm(.272,1.035),arm(-.513,1.22),.026);
    box('trim',dark,x+.437,.992,plane(.992)+.052,.079,.05,.033);
    box('trim',0x4c565b,j*.718,.004,9.911,.191,.046,.059);
  }
  screen('trim',0x111c20,0,2.044,red?1.636:2.185,.304,.012);
  screen('print',white,0,2.067,red?1.522:1.672,.274,.019,'led');
  if(red){
    screen('print',white,-.801,.759,.516,.167,.021,'run');
    screen('print',white,.632,.777,.862,.087,.022,'operator');
  }
  screen('print',white,-.962,red?1.199:1.814,red?.254:.405,.097,.024,'set');
  if(!red){
    front('trim',0x131b21,0,.062,9.942,2.421,.264);
    front('trim',0x0c1218,0,.081,9.947,2.366,.223);
  }
  // Deep-blue sun shade behind the windshield and a bowed upper bezel.
  screen('trim',0x193248,0,1.86,red?2.394:2.431,.136,-.008);
  screen('trim',0x232f38,0,1.833,red?2.398:2.431,.025,-.008);
  const pt=(x,y,z,r,i,n=16)=>[x+r*Math.cos(Math.PI*2*i/n),y+r*Math.sin(Math.PI*2*i/n),z-rake*r*Math.sin(Math.PI*2*i/n)];
  function lens(x,y,r,on,shade){
    const z=plane(y)+.035;
    for(let n=0;n<16;n++){
      quad('trim',0x869294,pt(x,y,z,r,n),pt(x,y,z,r,n+1),pt(x,y,z+.008,r*.75,n+1),pt(x,y,z+.008,r*.75,n));
      const ctr=[x,y,z+.009];
      quad(on?'lamp':'trim',shade,ctr,pt(x,y,z+.008,r*.748,n),pt(x,y,z+.008,r*.748,n+1),ctr);
    }
  }
  for(const j of SIGNS){
    const y=red?2.215:.197;
    if(red)screen('trim',0x0b151a,j*1.012,y-.09,.366,.171,.026);
    lens(j*(red?1.015:.753),y,red?.072:.093,lead,lead?0xfff1cb:0x424851);
    if(!lead)lens(j*(red?.881:.594),y,.048,true,0xff2318);
    else if(!red)lens(j*.594,y,.044,false,0x262526);
    // Anti-climber fairing with sloped cheeks and a recess at the coupling.
    const U=(x,y,d)=>[x*j,y,d];
    const aa=U(.725,-.348,9.804),bb=U(1.312,-.348,9.686),cc=U(1.137,-.745,9.796),dd=U(.399,-.745,9.864);
    quad('body',0xd0d4cf,aa,bb,cc,dd,undefined,j===1);
    quad('trim',0x39444a,dd,cc,U(1.049,-.781,9.732),U(.416,-.781,9.802),undefined,j===1);
    quad('trim',0x344047,cc,bb,U(1.296,-.325,9.209),U(1.04,-.713,9.372),undefined,j===1);
    if(red&&j===1)for(let k=0;k<2;k++)box('trim',0x20292d,j*.965,-.443-k*.065,9.811+k*.012,.225,.032,.037);
    bar('trim',rubber,[.416*j,-.275,9.676],[.272*j,-.581,9.889],.069);
    bar('trim',rubber,[.272*j,-.581,9.889],[.311*j,-.694,9.737],.068);
    bar('trim',0xd6dacc,[1.291*j,2.41,9.38],[1.291*j,2.523,9.268],.024);
  }
  box('body',red?0x303639:0xb7b9b3,0,-.69,9.761,1.24,.14,.188);
  box('trim',0x242a2c,0,-.309,9.29,2.389,.316,.446);
  box('trim',0x20282d,0,-.338,9.411,.53,.401,.717);
  box('trim',0x343e41,0,-.353,9.817,.377,.237,.296);
  box('trim',0x11171b,0,-.36,9.964,.32,.178,.053);
  box('trim',0x606863,-.048,-.359,9.993,.138,.108,.022);
  box('trim',0x464d50,.081,-.354,10,.069,.062,.031);
  box('trim',0x30363a,0,-.192,9.898,.517,.074,.149);
  box('trim',0xb3bdbe,0,2.682,8.501,.279,.105,.475);
  box('trim',0x636c6f,0,2.809,8.489,.065,.214,.124);
}

// Linear-light microvariation aligned with the brushed horizontal grain.
// A mipmapped repeating texture prevents shimmer at shallow viewing angles.
function brush(T){
  const w=256,h=1024,pixels=new Uint8Array(w*h*4);
  let state=1789;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  for(let y=0;y<h;y++){
    const row=245+10*(rand()-.5)+3*Math.sin(y*.066)+1.6*Math.cos(y*.51);
    for(let x=0;x<w;x++){
      const offset=(w*y+x)*4;
      const v=Math.min(255,Math.floor(row+9*(rand()-.5)));
      pixels[offset]=pixels[offset+1]=pixels[offset+2]=v;pixels[offset+3]=255;
    }
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
function consist(T,scene,s,brushed){
  const root=new T.Group();
  root.name=s.name+' '+s.series+' '+s.cars+'両';
  root.userData={train:true,track:s.track,cars:s.cars};
  root.position.set(s.x,0,s.z);
  if(s.direction<0)root.rotation.y=Math.PI;
  const {map,tiles}=printAtlas(T,s);
  const expressMap=s.track===2?printAtlas(T,{...s,...KEIYO}).map:null;
  const passMap=s.track===2?printAtlas(T,{...s,pass:true,destination:'—',latin:'Out of service'}).map:null;
  const both={vertexColors:true,side:T.DoubleSide};
  const standard=(name,roughness,metalness,opts={})=>new T.MeshStandardMaterial({...both,name:'train:'+name,roughness,metalness,...opts});
  const materials={
    steel:standard('steel',.27,.57,{map:brushed}),
    body:standard('body',.29,.19),
    trim:standard('trim',.51,.28),
    interior:new T.MeshLambertMaterial({...both,name:'train:interior',emissive:0x373028}),
    print:new T.MeshBasicMaterial({...both,name:'train:print',map,toneMapped:false}),
    lamp:new T.MeshBasicMaterial({...both,name:'train:lamp',color:new T.Color(3.5,3.43,3.29)}),
    glass:standard('glass',.08,.15,{transparent:true,opacity:.50,depthWrite:false}),
    windshieldOuter:standard('windshieldOuter',.095,.32,{side:T.FrontSide,transparent:true,opacity:.79,depthWrite:false}),
    windshield:new T.MeshBasicMaterial({name:'train:windshield',vertexColors:true,side:T.BackSide,transparent:true,opacity:.14,depthWrite:false}),
    cabGlass:new T.MeshBasicMaterial({...both,name:'train:cabGlass',transparent:true,opacity:.07,depthWrite:false})
  };
  materials.glass.forceSinglePass=materials.cabGlass.forceSinglePass=true;
  // Shared pose, train floor, doors and materials; different cabs, bands,
  // seats and pantographs. Only the active consist is rendered or picked.
  function model(stock){
    const group=new T.Group();
    group.userData.cars=stock.cars;
    group.name=stock.name+' '+stock.series+' '+stock.cars+'両';
    group.raycast=()=>group.visible;
    root.add(group);
    const w=writer(T,group,materials,tiles);
    for(let i=0;i<stock.cars;i++){
      const z=20*i-(stock.cars-1)*10,cab=i===0?-1:i===stock.cars-1?1:0;
      const carNo=stock.direction>0?i+1:stock.cars-i;
      w.at(z);body(w,{...stock,carNo},cab);
      equipment(w,stock,i,cab);
      if(cab){w.at(z,cab);face(w,stock,cab===1);}
    }
    const [rear,front]=w.finish();
    return {group,rear,front,stock};
  }
  const regular=model(s), rapid=expressMap?model({...s,...KEIYO}):null;
  function setService(service){
    const active=rapid&&service==='express'?rapid:regular;
    regular.group.visible=active===regular;
    if(rapid)rapid.group.visible=active===rapid;
    materials.print.map=active===rapid?expressMap:service==='pass'?passMap:map;
    root.name=active.group.name;
    Object.assign(root.userData,{service,line:active.stock.name,band:active.stock.band,series:active.stock.series});
  }
  scene.add(root);
  function setPose(z,door){
    root.position.z=z;
    root.userData.open=door;
    root.visible=Math.abs(z)<685;
    regular.rear.position.z=-door*.650;
    regular.front.position.z=door*.650;
    if(rapid){rapid.rear.position.z=-door*.650;rapid.front.position.z=door*.650;}
  }
  return {root,setPose,setService,run(t){
    const m=measure(t,s);
    setPose(s.z+s.direction*m.dz,m.door);
    setService(m.service);
    Object.assign(root.userData,{service:m.service,closeIn:DWELL-m.p,canCross:m.canCross,cue:m.cue,cueAge:m.cueAge,cueDuration:m.cueDuration,cycle:m.cycle});
    return (s.track!==2?'武蔵野線 '+s.destination+'行':m.service==='express'?'京葉線 急行 東京行':m.service==='pass'?'回送（乗車不可）':'武蔵野線 各駅停車 東京行')+' · '+m.state;
  }};
}

export function buildTrains(THREE,scene){
  const brushed=brush(THREE);
  const trains=SERVICES.map(s=>consist(THREE,scene,s,brushed));
  const update=(t,track2Offset=0)=>trains.map((train,i)=>train.run(t+(i===1?track2Offset:0)));
  const next=(t,index,lead=LEAD)=>{
    const seek=s=>{
      const start=s.arrival-lead;
      return start+CYCLE*(1+Math.floor((t-start+.0001)/CYCLE));
    };
    return SERVICES[index]?seek(SERVICES[index]):Math.min(...SERVICES.map(seek));
  };
  update(0);
  return {update,next,setRidePose:(z,door,service)=>{trains[1].setPose(z,door);trains[1].setService(service);trains[1].root.visible=true;},roots:trains.map(t=>t.root),views:[
    {position:[4.02,1.68,64.58],target:[6.44,1.16,59.6],label:'武蔵野線の先頭'},
    {position:[-3.65,1.57,-25.0],target:[-6.4,1.26,-19.3],label:'東京方面の先頭（2番線）'},
    {position:[3.1,1.5,8.05],target:[6.65,1.09,7.57],label:'武蔵野線のドア'},
    {position:[-3.1,1.5,11.95],target:[-6.65,1.09,12.43],label:'東京方面のドア（2番線）'}
  ]};
}

// Inter-car bellows, paired wheelsets (rail top -1.1 m), bogie frames,
// underfloor cabinets, ventilation, roof packs and single-arm collectors.
function equipment(w,s,index,cab){
  const {box,bar,quad,side}=w;
  if(index<s.cars-1){
    box('trim',0x232d32,0,1.052,10,1.273,2.196,.549);
    box('trim',0x343e42,0,-.249,10,.504,.287,.679);
    for(let n=0;n<6;n++){
      const z=9.806+.077*n;
      for(const d of SIGNS)box('trim',0x525858,d*.676,1.098,z,.092,2.169,.042);
      box('trim',0x535958,0,2.192,z,1.39,.103,.038);
    }
    for(const d of SIGNS){
      box('trim',0x30363b,d*1.232,.961,9.937,.151,1.789,.187);
      bar('trim',0x3a4145,[d*.658,-.01,9.693],[d*.658,-.278,10],.07);
      bar('trim',0x3a4145,[d*.658,-.278,10],[d*.658,-.01,10.307],.07);
    }
  }
  for(const dir of SIGNS){
    const cz=dir*6.835;
    box('trim',0x252d31,0,-.445,cz,1.696,.362,2.26);
    for(const offset of SIGNS){
      const z=cz+1.03*offset;
      box('trim',0x343a40,0,-.677,z,1.791,.163,.17);
      for(const sid of SIGNS){
        const rim=(r,x,k)=>{
          const a=2*Math.PI*k/12;
          return [x*sid,-.675+Math.sin(a)*r,z+Math.cos(a)*r];
        };
        for(let n=0;n<12;n++){
          const v=rim(.425,.611,n),u=rim(.425,.611,n+1);
          quad('trim',0x595f5e,v,u,rim(.425,.46,n+1),rim(.425,.46,n));
          quad('trim',0x353c41,v,u,rim(.321,.613,n+1),rim(.321,.613,n));
          quad('trim',0x1a2126,rim(.321,.613,n),rim(.321,.613,n+1),rim(.028,.617,n+1),rim(.028,.617,n));
        }
        box('trim',0x3d4548,sid*.915,-.666,z,.249,.281,.407);
        box('trim',0x252d30,sid*.932,-.47,z,.236,.227,.232);
        box('trim',0x596163,sid*1.061,-.685,z,.081,.16,.172);
      }
    }
    for(const sid of SIGNS){
      box('trim',0x303739,sid*.964,-.491,cz,.183,.197,2.727);
      box('trim',0x23292a,sid*.924,-.293,cz,.367,.222,.623);
      bar('trim',0x5d6465,[sid*1.049,-.685,cz-.802],[sid*1.049,-.421,cz],.08);
      bar('trim',0x5d6465,[sid*1.049,-.421,cz],[sid*1.049,-.685,cz+.802],.08);
    }
    box('trim',0x272e31,0,-.421,dir*9.043,1.62,.212,1.11);
    const x=dir*.645;
    box('trim',0x5e696a,x,-.477,dir*2.501,.946,.59,3.944);
    box('trim',0x454e50,-x,-.467,dir*2.417,.859,.537,3.499);
    for(let n=0;n<6;n++){
      const z=dir*(1.025+n*.598);
      box('trim',0x3f494b,dir*1.126,-.451,z,.061,.456,.013);
      box('trim',0x939997,dir*1.145,-.497,z+.092,.038,.104,.039);
    }
  }
  box('trim',0x242e33,0,-.471,0,1.87,.432,1.396);
  box('trim',0x5c6769,0,2.676,0,1.634,.091,4.78);
  box('steel',0xabb1ad,0,2.798,0,1.456,.249,4.52);
  for(const d of SIGNS){
    box('trim',0x566264,0,2.924,d*.979,1.102,.012,1.471);
    for(let n=0;n<17;n++){
      const z=d*(.304+.0833*n);
      quad('trim',0x859191,[-.56,2.942,z+.013],[.56,2.942,z+.013],[.56,2.942,z-.013],[-.56,2.942,z-.013]);
    }
    for(let n=0;n<5;n++)side('trim',0x4f5e5f,d*.731,2.738+.031*n,0,.016,3.974);
    box('trim',0x959d9d,d*1.178,2.643,0,.043,.045,17.837);
  }
  if((s.red?[1,4,7]:[1,5]).includes(index)){
    const z=5.979;
    for(const d of SIGNS){
      box('trim',0x586061,d*.456,2.719,z,.081,.097,2.473);
      for(const j of SIGNS){
        box('trim',0xc6c7b7,d*.403,2.832,z+j*.816,.118,.174,.117);
        box('trim',0x555c59,d*.403,2.932,z+j*.816,.16,.053,.155);
      }
      bar('trim',0x313a3e,[d*.242,2.943,z-.761],[d*.153,3.373,z+.671],.049);
      bar('trim',0x404b50,[d*.153,3.373,z+.671],[d*.124,3.871,z-.258],.042);
      bar('trim',0x5a6260,[d*.192,2.948,z-.513],[d*.157,3.536,z+.362],.026);
      box('trim',0x525657,0,3.917,z-.258+d*.092,1.693,.065,.044);
      bar('trim',0x252a2a,[d*.838,3.919,z-.258],[d*.992,3.771,z-.258],.045);
    }
    box('trim',0x333c3e,0,2.945,z,.951,.058,1.862);
    box('trim',0x475150,0,3.871,z-.258,.661,.059,.246);
  }
}
