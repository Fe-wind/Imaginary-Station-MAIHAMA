// 上舞浜臨海公園 — original, walkable interpretation. Units are world metres.
// The published park plan (Aug 2026) and promenade, lawn and dome photographs:
// https://www.tokyo-park.or.jp/park/kasairinkai/
// https://www.city.edogawa.tokyo.jp/foreign/yumei/kasairinkai.html
// https://kasaikaihinpark.com/
// Station/fountain → promenade → lookout → shore, wheel to the west, aquarium
// and two bird ponds to the east. The 75 m facade, 21 m dome and existing
// 117 m wheel are anchors, not a survey. Footpaths, grades, stair, crossing,
// west beach and buildings are compressed or interpreted for the game.
// No downloaded image is included. Textures here are only paint on geometry.
export function buildPark(T,scene){
  const root=new T.Group(), Y=-11.64, Z=-2040, PI=Math.PI, TAU=2*PI;
  root.name='上舞浜臨海公園';root.visible=false;
  // Local coordinates d: distance from station toward bay; u: right/west.
  root.position.set(0,Y,Z);root.rotation.y=PI;scene.add(root);
  let seed=3723;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const choose=values=>values[Math.floor(random()*values.length)];
  const clamp=t=>Math.min(1,Math.max(0,t));
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  const sq=t=>t*t, signs=[-1,1];
  const hill=(d,u)=>3.4*ease((d-235)/65)*ease((466-d)/123)*ease((108-Math.abs(u))/53);
  const beach=(d,u)=>sq((d-680)/74)+sq((u-85)/189);
  function floor(x,z){
    const d=-x,u=Z-z;
    if(d>607)return Y-1.06*ease((d-621)/122);
    if(d>508)return Y;
    if(d>301&&d<328.5&&u> -37.5&&u< -3.6&&(d>321.5||Math.abs(u+22)<2.3))
      return Y+3.4+5.2*clamp((d-301)/20.5);
    return Y+hill(d,u);
  }
  // Only inspect shapes in a visitor's cell; players can walk on grass.
  const bins=new Map(), key=(d,u)=>Math.floor(d/12)*128+Math.floor(u/12);
  function obstacle(d,u,w,l,oval=false){
    const a=w/2+.27,b=l/2+.27;
    for(let i=Math.floor((d-a)/12);i<=Math.floor((d+a)/12);i++)
      for(let j=Math.floor((u-b)/12);j<=Math.floor((u+b)/12);j++){
        const k=i*128+j;
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push({d,u,a,b,oval});
      }
  }
  function blocked(d,u){
    const group=bins.get(key(d,u));
    if(group)for(const o of group){
      const x=d-o.d,y=u-o.u;
      if(o.oval?sq(x/o.a)+sq(y/o.b)<1:Math.abs(x)<o.a&&Math.abs(y)<o.b)return true;
    }
    return false;
  }
  function solid(x,z){
    const d=-x,u=Z-z;
    if(d<=28)return Math.abs(u)>5;
    if(d<28.6&&Math.abs(u)>5)return true;
    if(u< -328.7||u>338.7)return true;
    if(d>507.2){
      if(d<=621&&Math.abs(u-85)<3.46)return false;
      if(d<=618||beach(d,u)>.962)return true;
    }
    return blocked(d,u);
  }
  function location(x,z){
    const d=-x,u=Z-z;
    if(d>618)return '西なぎさ';
    if(d>507)return 'なぎさ橋';
    if(d>460)return '海辺の遊歩道';
    if(u< -190&&d>160){
      if(d>240&&d<254&&u> -217&&u< -203)return '鳥類園・池の観察窓';
      return '鳥類園';
    }
    if(u< -52&&d>135&&d<370)return '水族園前';
    if(u>140&&d<238)return '大観覧車前';
    if(u>64&&d<265)return '芝生広場';
    if(d<86&&Math.abs(u)<45)return '駅前噴水広場';
    if(d>298&&d<330&&Math.abs(u)<39)return floor(x,z)>Y+8?'ガラス展望室':'展望レストハウス';
    if(d>240)return u>80?'汐風の広場':'展望広場';
    return Math.abs(u)<22?'中央園路':'上舞浜臨海公園';
  }

  const cube=new T.BoxGeometry(), ico=new T.IcosahedronGeometry(1,0), pole=new T.CylinderGeometry(1,1,1,8);
  const disc=new T.CylinderGeometry(1,1,1,48),plane=new T.PlaneGeometry();
  const stone=new T.MeshLambertMaterial({name:'園路・花崗岩',emissive:0x0c0f12});
  const leaf=new T.MeshLambertMaterial({name:'常緑樹・芝生',emissive:0x060c0b});
  const barkMaterial=new T.MeshLambertMaterial({name:'並木の樹皮',emissive:0x090603});
  const metal=new T.MeshStandardMaterial({name:'海風の当たる鋼材',metalness:.34,roughness:.47});
  const glass=new T.MeshStandardMaterial({name:'展望室の合わせガラス',transparent:true,opacity:.3,
    depthWrite:false,side:T.DoubleSide,roughness:.14,metalness:.25});
  glass.forceSinglePass=true;
  const lamp=new T.MeshBasicMaterial({name:'園灯・足元灯'});
  const water=new T.MeshStandardMaterial({name:'水盤・池',roughness:.2,metalness:.23});
  // Separate calm pond water from the fountain and open-bay waves. A tiled,
  // seamless normal field provides small surface slopes rather than moving
  // the physical water plane. Generated locally; no external assets.
  const pondWater=new T.MeshStandardMaterial({name:'鳥類園・静かな池',roughness:.32,metalness:.12});
  const pondRippleBytes=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const a=x*TAU/128,b=y*TAU/128;
    const p=3*a+5*b+.57*Math.sin(2*a-b),q=7*a-2*b+.41*Math.cos(a+3*b);
    const dx=.105*Math.cos(p)+.062*Math.cos(q),dy=.08*Math.cos(p)-.09*Math.cos(q);
    const n=Math.hypot(dx,dy,1),j=4*(x+y*128);
    pondRippleBytes[j]=Math.round(127.5*(1+dx/n));
    pondRippleBytes[j+1]=Math.round(127.5*(1+dy/n));
    pondRippleBytes[j+2]=Math.round(127.5*(1+1/n));pondRippleBytes[j+3]=255;
  }
  const pondRipples=new T.DataTexture(pondRippleBytes,128,128);
  pondRipples.wrapS=pondRipples.wrapT=T.RepeatWrapping;pondRipples.magFilter=T.LinearFilter;
  pondRipples.minFilter=T.LinearMipmapLinearFilter;pondRipples.generateMipmaps=true;
  pondRipples.repeat.set(18,14);pondRipples.needsUpdate=true;
  pondWater.normalMap=pondRipples;pondWater.normalScale.set(.72,.72);
  const grey=0xa8aaa6, dark=0x424d50, pine=0x285250, ivory=0xece7db;
  const batches=new Map(),parts=[],p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),
        M=new T.Matrix4(),tint=new T.Color(),up=new T.Vector3(0,1,0);
  function place(c,m=stone,g=cube){
    const id=g.id+':'+m.id;
    if(!batches.has(id))batches.set(id,{g,m,a:[],b:[]});
    const {a,b}=batches.get(id);
    M.compose(p,q,s).toArray(a,a.length);tint.set(c).toArray(b,b.length);
  }
  function box(d,y,u,w,h,l,c,m,g,angle=0){
    p.set(d,y,u);s.set(w,h,l);q.setFromAxisAngle(up,angle);place(c,m,g);
  }
  function line(a,b,width,color,material,shape=cube,depth=width){
    p.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    s.set(width,p.length(),depth);q.setFromUnitVectors(up,p.normalize());
    p.set((b[0]+a[0])/2,(b[1]+a[1])/2,(b[2]+a[2])/2);place(color,material,shape);
  }
  function finish(name,d,u,r){
    const group=new T.Group();group.name=name;
    for(const {g,m,a,b} of batches.values()){
      const mesh=new T.InstancedMesh(g,m,b.length/3);
      mesh.instanceMatrix.array.set(a);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b),3);
      mesh.computeBoundingSphere();group.add(mesh);
    }
    batches.clear();root.add(group);parts.push({group,d,u,r});return group;
  }
  function add(g,m,name,d=0,y=0,u=0,parent=root){
    const mesh=new T.Mesh(g,m);mesh.name=name;mesh.position.set(d,y,u);parent.add(mesh);return mesh;
  }
  function canvas(w,h){
    if(typeof document==='undefined')return null;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv.getContext('2d');
  }
  function texture(c){
    const tex=new T.CanvasTexture(c.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  // Ground paint is one continuous mesh over the shared physical height field.
  // Draw a metre-space plan once. Fine paving detail uses a tiled second UV.
  const ground=canvas(1536,2048),illumination=canvas(768,1024);
  illumination?.scale(768/480,1024/670);illumination?.translate(-28,330);
  function glow(d,u,r,warm='#ffba61'){
    if(!illumination)return;
    const g=illumination.createRadialGradient(d,u,.1,d,u,r);
    g.addColorStop(0,warm);g.addColorStop(.27,warm+'d3');g.addColorStop(.68,warm+'64');
    g.addColorStop(1,warm+'00');illumination.fillStyle=g;illumination.fillRect(d-r,u-r,r*2,r*2);
  }
  if(illumination){illumination.fillStyle='#000';illumination.fillRect(28,-330,480,670);}
  glow(60,0,22,'#72defa');glow(325,0,18,'#ffe09d');glow(300,-22,9);
  glow(113,202,23,'#ea957f');glow(206,-104,16,'#66b7c2');
  for(let i=-4;i<=4;i++)glow(325,i*8,10,'#fcdbaa');
  ground?.scale(1536/480,2048/670);ground?.translate(-28,330);
  function ellipse(d,u,a,b,color,angle=0){
    if(!ground)return;
    ground.beginPath();ground.ellipse(d,u,a,b,angle,0,TAU);ground.fillStyle=color;ground.fill();
  }
  function rect(d,u,a,b,color){
    if(ground){ground.fillStyle=color;ground.fillRect(d-a/2,u-b/2,a,b);}
  }
  const paths=[];
  function path(width,points,color='#c6bba4'){
    for(let j=1;j<points.length;j++)paths.push([points[j-1],points[j],width/2]);
    if(!ground)return;
    ground.lineCap='round';ground.lineJoin='round';
    ground.beginPath();ground.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ground.lineTo(...points[i]);
    for(const [w,c] of [[width+.86,'#aca990'],[width+.46,'#e6deca'],[width,color]]){
      ground.strokeStyle=c;ground.lineWidth=w;ground.stroke();
    }
  }
  function onPath(d,u,border=1){
    for(const [[x,y],[xx,yy],w] of paths){
      const a=xx-x,b=yy-y,t=clamp(((d-x)*a+(u-y)*b)/(a*a+b*b));
      if(sq(d-x-a*t)+sq(u-y-b*t)<sq(w+border))return true;
    }
    return false;
  }
  function shade(d,u,a,b,opacity=.4){
    if(!ground)return;
    ground.save();ground.translate(d,u);ground.scale(a,b);
    const g=ground.createRadialGradient(0,0,.1,0,0,1);
    g.addColorStop(0,'rgba(25,36,32,'+opacity+')');g.addColorStop(1,'rgba(25,36,32,0)');
    ground.fillStyle=g;ground.fillRect(-1,-1,2,2);ground.restore();
  }
  rect(268,5,480,670,'#789552');
  for(let i=0;i<8000;i++){
    const r=1+random()*15;
    ellipse(28+480*random(),670*random()-330,r,r*(.1+random()*.63),
      choose(['#435e3220','#d8d47023','#f7e58e15','#25593716','#d4c26518']),random()*PI);
  }
  // Lateral paths connect independent destinations and form walking loops.
  path(5,[[72,12],[88,46],[104,95],[124,136],[150,156],[193,164],[236,144],[280,109],[329,86],[397,85],[491,85]]);
  path(5.5,[[153,0],[161,75],[165,109],[154,156],[116,165],[112,201],[104,254],[152,283],[239,276],[305,242],[388,194],[461,121],[491,85]]);
  path(5,[[93,0],[100,-46],[126,-120],[148,-214],[188,-291],[286,-301],[387,-303],[437,-236],[490,-151]]);
  path(6,[[185,0],[183,-79],[195,-119],[208,-150],[241,-179],[307,-178],[350,-143],[364,-94],[347,-52],[323,0]]);
  path(5,[[188,-291],[201,-224],[232,-190],[294,-208],[314,-216],[359,-203],[437,-236]]);
  path(6,[[188,13],[227,48],[266,53],[288,51],[330,49],[374,36],[422,16],[462,0]]);
  path(6,[[209,-13],[243,-39],[293,-47],[330,-49],[374,-37],[422,-16],[462,0]]);
  path(11,[[72,0],[285,0]]);
  path(8,[[285,0],[325,0],[464,0],[491,0]]);
  path(8,[[491,-305],[491,85],[491,308]]);
  path(9,[[491,85],[508,85]]);
  path(6,[[287,0],[291,-22],[302,-22]]);
  for(const f of signs){
    rect(177,f*8.82,186,4.6,'#ccbca7');rect(177,f*5.61,186,.26,'#f0ebdd');
    for(let i=0;i<60;i++)rect(86+i*3.05,f*2.72,.12,5.4,'#a59d8e');
  }
  for(let i=0;i<=48;i++)rect(84+3.7*i,0,.22,.22,'#83735d');
  rect(52,0,48,64,'#bba896');
  for(const r of [29,27.5,24,23.3,20,19.5,16,15.25,12.4,11.7])ellipse(60,0,r,r,Number.isInteger(r)||r===12.4?'#797972':'#cabba9');
  rect(34,0,12,12,'#c0b3a4');
  ellipse(147,202,46,47,'#b4b097');
  ellipse(147,202,43,44,'#cfc1ac');
  ellipse(267,-104,60,58,'#dbd4bc');
  rect(324,0,17,83,'#d4cfc4');
  rect(310,-22,29,7,'#bec6c5');
  rect(502,5,12,670,'#a7a8a0');

  // Furniture: individual seat slats, cast ends, backs and a contact shadow.
  function bench(d,u,f=1,across=false){
    const base=hill(d,u),w=across?.65:1.92,l=across?1.92:.65;
    function part(a,h,b,x,y,z,c,m){
      if(across)box(d+b*f,base+h,u+a,z,y,x,c,m);
      else box(d+a,base+h,u+b*f,x,y,z,c,m);
    }
    for(let i=0;i<5;i++)part(0,.46,i*.11-.22,1.92,.061,.097,i%2?0xad7342:0x8e5a32);
    for(let i=0;i<3;i++)part(0,.61+i*.114,.287+i*.014,1.92,.095,.045,0x9e693c);
    for(const a of [-.69,.69]){
      part(a,.225,0,.106,.436,.385,dark,metal);part(a,.66,.254,.063,.528,.044,dark,metal);
      part(a,.35,0,.086,.11,.61,dark,metal);part(a,.045,0,.148,.09,.61,dark,metal);
    }
    obstacle(d,u,w,l);shade(d,u,w,l,.48);
  }
  function post(d,u,h=4.6){
    const y=hill(d,u);
    box(d,y+h/2,u,.075,h,.075,dark,metal,pole);
    box(d,y+.27,u,.144,.54,.144,dark,metal,pole);
    const direction=Math.abs(u)<18?-Math.sign(u):0;
    const v=u+direction*1.83;
    if(direction){
      line([d,y+h-.84,u],[d,y+h-.11,v],.044,dark,metal,pole);
      box(d,y+h-.1,(u+v)/2,.115,.135,1.97,dark,metal);
    }
    box(d,y+h-.33,v,.228,.39,.228,0xffde95,lamp,pole);
    for(const dy of [-.55,-.12])box(d,y+h+dy,v,.287,.073,.287,dark,metal,pole);
    box(d,y+h+.01,v,.119,.222,.119,dark,metal,pole);
    glow(d,v,9.88);
    
    obstacle(d,u,.21,.21);shade(d,u,.55,.55);
  }
  function board(d,u,top,sub,face=-1,w=2.6,y=1.64,h=.75){
    const H=hill(d,u);
    for(const i of signs)box(d,H+y*.5,u+i*w*.38,.07,y,.08,dark,metal);
    box(d,H+y,u,.121,h+.06,w+.06,pine);
    const c=canvas(768,224);
    if(c){
      c.fillStyle='#133e43';c.fillRect(0,0,768,224);c.fillStyle='#f4efe1';c.textAlign='center';
      c.font='600 89px "Yu Gothic",Meiryo,sans-serif';c.fillText(top,384,110,720);
      c.fillStyle='#bfe7dd';c.font='600 44px sans-serif';c.fillText(sub,384,185,720);
      const mat=new T.MeshBasicMaterial({name:top,map:texture(c),toneMapped:false});
      box(d+face*.063,H+y,u,w,h,1,0xffffff,mat,plane,face*PI/2);
    }
    obstacle(d,u,.14,w+.06);shade(d,u,.8,w*.68);
  }

  // Central fountain, stone joints, brass nozzles, individual moving jets.
  shade(60,0,13,13,.63);
  for(let i=0;i<96;i++){
    const angle=TAU*i/96;
    for(const r of [11.74,16.08,23.64,28.31]){
      const a=angle+TAU/192;
      box(60+r*Math.cos(a),.009,r*Math.sin(a),.097,.018,2*r*Math.tan(PI/96),
        i%6?0x9c9384:0xece8d5,stone,cube,-a);
    }
    if(i%2===0)line([60+9.4*Math.cos(angle),.01,9.4*Math.sin(angle)],
      [60+27.4*Math.cos(angle),.01,27.4*Math.sin(angle)],.031,0x9f8b79,stone);
  }
  box(60,.20,0,9.4,.4,9.4,0x746c65,stone,disc);
  box(60,.409,0,8.79,.075,8.79,0x377889,water,disc);
  obstacle(60,0,18.82,18.82,true);
  for(let i=0;i<64;i++){
    const a=TAU*i/64;
    box(60+9.13*Math.cos(a),.46,9.13*Math.sin(a),.73,.133,.882,
       choose([0xbdb7a8,0xa69f91,0xc9c3b7,0xbeb5a5]),stone,cube,-a);
  }
  const jets=[],jetBody=new T.CylinderGeometry(.5,1,1,7);
  for(const [count,radius,h] of [[1,0,5.2],[8,1.08,3.83],[16,3.45,2.44],[34,6.21,1.37]]){
    for(let i=0;i<count;i++){
      const a=TAU*i/count,d=60+radius*Math.cos(a),u=radius*Math.sin(a);
      box(d,.476,u,.099,.127,.099,0x8a7752,metal,pole);
      box(d,.453,u,.47,.012,.47,0x8ac7d3,water,pole);
      jets.push({d,u,h,a:a+radius,width:.073+h*.013});
    }
  }
  for(const f of signs){
    for(let i=0;i<4;i++)bench(42+i*12,18.7*f,f);
    for(let i=0;i<3;i++)post(36+i*25,22*f);
    for(let k=0;k<8;k++){
      const u=f*(7.45+k*1.88);box(30.5,.39,u,.111,.78,.111,grey,stone,pole);
      box(30.5,.695,u,.113,.086,.113,ivory,metal,pole);obstacle(30.5,u,.23,.23);
    }
  }
  board(39,-9.5,'上舞浜臨海公園','KAMI-MAIHAMA   SEASIDE PARK',-1,4.1,1.36,1.03);
  board(78,15.6,'↑ 展望広場　大観覧車 →','OBSERVATORY     ·     GIANT WHEEL',-1,3.6);
  board(78,-15.6,'← 水族園　 鳥類園','AQUARIUM     ·     BIRD SANCTUARY',-1,3.6);
  board(88,5.14,'↑ 上舞浜駅','KAMI-MAIHAMA STATION',1);
  const plaza=finish('駅前噴水広場',60,0,290);
  const jetMaterial=new T.MeshBasicMaterial({color:0xd8f3fe,transparent:true,opacity:.58,depthWrite:false});
  // Reserve the aquarium's two arcs of seven nozzles, populated below.
  const plume=new T.InstancedMesh(jetBody,jetMaterial,jets.length+14);
  const drops=new T.InstancedMesh(ico,jetMaterial,(jets.length+14)*5);
  plume.frustumCulled=drops.frustumCulled=false;
  plume.instanceMatrix.setUsage(T.DynamicDrawUsage);drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(plume,drops);
  function fountain(t){
    q.identity();
    jets.forEach(({d,u,h,a,width,y=.515},i)=>{
      const height=h*(.87+.092*Math.sin(1.82*t+a)+.047*Math.sin(3.61*t+i));
      p.set(d,y+height/2,u);s.set(width,height,width);plume.setMatrixAt(i,M.compose(p,q,s));
      for(let j=0;j<5;j++){
        const phase=(t*(.82+.038*(i%7))+i*.31+j*.203)%1;
        const angle=2.4*j+i*1.78,r=.024+phase*h*.135;
        p.set(d+Math.cos(angle)*r,y+height*(1-phase*phase),u+Math.sin(angle)*r);
        s.set(.038,.05+phase*.127,.038);drops.setMatrixAt(i*5+j,M.compose(p,q,s));
      }
    });
    plume.instanceMatrix.needsUpdate=drops.instanceMatrix.needsUpdate=true;
  }

  // Low branching coastal pines and tall avenue trees. Distinct, asymmetric
  // crown clusters keep a recognisable silhouette even after instancing.
  const crown=new T.IcosahedronGeometry(1,2);
  const verts=crown.attributes.position;
  for(let i=0;i<verts.count;i++){
    const a=verts.getX(i),b=verts.getY(i),c=verts.getZ(i);
    const r=1+.16*Math.cos(9*a+b)*Math.sin(10*c-a)+.075*Math.sin(14*b+c)+.045*Math.cos(19*a-9*c);
    verts.setXYZ(i,a*r,b*r,c*r);
  }
  // Retain spherical smooth normals for the irregular crown: the silhouette carries the detail.
  function tree(d,u,h,avenue=false){
    const y=hill(d,u),w=h*(avenue?.024:.019),t=h*(avenue?.55:.53);
    const bark=choose([0x504539,0x625647,0x615c50]),tilt=(random()-.5)*.103*h;
    // Local seeded detail cannot change the shared layout RNG, collisions,
    // subsequent plant locations or existing bird animation seeds.
    let grain=(Math.imul(Math.round(d*100),1597334677)^Math.imul(Math.round(u*100),3812015801))>>>0;
    const rDetail=()=>{grain=(Math.imul(grain,1664525)+1013904223)>>>0;return grain/4294967296;};
    const fork=[d+tilt*.34,y+t*.62,u+(avenue?(rDetail()-.5)*w:0)];
    if(avenue){
      line([d,y-.17,u],fork,w*1.19,bark,barkMaterial,pole);
      line(fork,[d+tilt,y+t,u],w*.76,bark,barkMaterial,pole);
      // Root collar, not a separate collision obstacle.
      box(d,y+.11,u,w*1.5,.31,w*1.45,bark,barkMaterial,pole,rDetail()*TAU);
    }else line([d,y-.17,u],[d+tilt,y+t,u],w,bark,stone,pole);
    obstacle(d,u,w*2.4,w*2.4,true);shade(d,u,h*.57,h*.51,.5);shade(d,u,h*.095,h*.09,.65);
    // Feathered canopy occlusion rather than hundreds of shadow casters.
    if(avenue){
      const z=u-Math.sign(u)*1.89;
      shade(d+.9,z,h*.48,h*.46,.51);
      for(let i=0;i<30;i++){
        const t=i*2.4+d/17,r=.12*h*Math.sqrt(i/3.5);
        ellipse(d+.81+r*Math.cos(t),z+r*Math.sin(t),h*.092,h*.075,'#18332021',t);
      }
    }
    const c=choose([0x375a36,0x557443,0x688544,0x3a643f,0x516e38,0x3d6c4d]);
    const n=avenue?6:4;
    for(let i=0;i<n;i++){
      const a=TAU*i/n+tilt*13,b=i/n,r=h*(.16+random()*.135)*(1-.8*b);
      const dx=tilt+r*Math.cos(a),du=r*Math.sin(a);
      const h1=y+h*(.51+b*.34);
      if(avenue){
        const mid=[d+dx*.57,y+t*.76,u+du*.57];
        line(fork,mid,w*.48,bark,barkMaterial,pole);
        line(mid,[d+dx,h1,u+du],w*.29,bark,barkMaterial,pole);
      }else if(i%2===0)line([d+tilt*.65,y+t*.66,u],[d+dx,h1,u+du],w*.49,bark,stone,pole);
      const l=h*(.201+random()*.086);
      tint.set(c).multiplyScalar(.75+b*.42+random()*.28);
      const depth=l*(.8+random()*.51);
      box(d+dx,h1,u+du,l,l*(avenue?.82:.71),depth,tint,leaf,avenue?crown:ico,a);
      if(avenue){
        // Irregular overlapping subcrowns break the repeated ball silhouette.
        // Their lower perimeter stays above the pedestrian's head.
        for(let j=0;j<3;j++){
          const phi=a+j*2.4+rDetail()*.83, sz=l*(.37+rDetail()*.23),
                rx=Math.cos(phi)*l*.63,rz=Math.sin(phi)*depth*.63,
                cy=h1+l*(.08+rDetail()*.26);
          tint.set(c).multiplyScalar(.76+b*.34+rDetail()*.40);
          box(d+dx+rx,cy,u+du+rz,sz,sz*(.59+rDetail()*.23),sz*(.73+rDetail()*.28),tint,leaf,crown,phi);
        }
      }
    }
  }
  function flowerBed(d,u,w,l,hue){
    const y=hill(d,u);
    box(d,y+.134,u,w,.268,l,0x978774);
    box(d,y+.273,u,w-.21,.049,l-.21,0x463c31);obstacle(d,u,w,l);
    for(let i=0;i<Math.round(w*l*2.3);i++){
      const x=d+(random()-.5)*(w-.38),z=u+(random()-.5)*(l-.38),h=.11+random()*.29;
      box(x,y+.283+h*.31,z,.221,h*.68,.24,choose([0x3c633e,0x61853d,0x487442]),leaf,ico,i);
      box(x,y+.28+h*.96,z,.117,.07,.104,choose(hue),stone,ico,i);
    }
    shade(d,u,w,l,.39);
  }
  const yellow=[0xffdb41,0xffef9f,0xffac24,0xfff4d4];
  const pink=[0xff987a,0xec5170,0xdc4d7d,0xffddd9];
  for(const f of signs){
    flowerBed(44,25*f,14,2.6,f>0?pink:yellow);flowerBed(62,25*f,13.5,2.6,f>0?yellow:pink);
    for(let i=0;i<4;i++)tree(40+i*11,31*f,9+random()*4,true);
  }
  finish('広場の花壇と木陰',56,0,210);
  for(const f of signs){
    for(let j=0;j<24;j++){
      const d=88+7.8*j;
      if(![8,12,14,16,18].includes(j)){
        tree(d,7.07*f,9.1+random()*3.1,true);
        const h=hill(d,7.07*f);
        box(d,h+.011,7.07*f,1.75,.023,1.69,0x625a4c);
        for(const t of signs){
          box(d+t*.91,h+.061,7.07*f,.13,.123,1.97,grey);
          box(d,h+.061,7.07*f+t*.92,1.72,.123,.13,grey);
        }
      }
      if(j%3===0)post(d+3.72,5.75*f);
      if(j%4===1)bench(d+3.48,6.9*f,f);
      if(![8,12,14,16,18].includes(j))tree(d+2.7,f*(13.3+random()*4),8+random()*4);
      for(let i=0;i<3;i++)if(!onPath(d+i*2.6,f*12.34,.22))
        box(d+i*2.6,hill(d+i*2.6,f*12.34)+.48,f*12.34,1.74,.69,.93,
          choose([0x497737,0x365a42,0x579040]),leaf,ico,i);
    }
  }
  board(157,4.9,'↑ 海　 大観覧車 →','WATERFRONT  /  GIANT WHEEL');
  board(189,-4.77,'← 水族園　↑ 展望室','AQUARIUM  /  OBSERVATORY');
  board(210,4.8,'↑ 駅・噴水広場','STATION  /  FOUNTAIN',1);
  finish('海へのプロムナード',182,0,340);

  // Service buildings, projecting eaves, boarded walls and glazed bays.
  function pavilion(d,u,w,l,h,wood=false){
    const y=hill(d,u);
    box(d,y+.15,u,w+.65,.3,l+.65,grey);
    box(d,y+h/2,u,w-.64,h-.1,l-.64,wood?0x85583b:0xbdb5a1);obstacle(d,u,w+.65,l+.65);
    for(const f of signs){
      box(d+f*(w/2-.26),y+h*.53,u,.142,h*.65,l-1,0x315768,water);
      for(let j=0;j<=l-1;j+=1.45)box(d+f*(w/2-.12),y+h*.495,u-l/2+.5+j,.19,h,.078,wood?0x57392a:ivory);
      for(let i=1;i<w;i+=1.2)box(d-w/2+i,y+h*.54,u+f*(l/2-.23),.09,h*.91,.109,wood?0x573b24:ivory);
      box(d+f*(w/2-.09),y+h*.807,u,.11,.121,l-.71,0xffda8c,lamp);
    }
    box(d,y+h,u,w+2.54,.32,l+2.68,wood?0x353c40:0x42666a,metal);
    box(d,y+h+.24,u,w+.53,.21,l+.55,wood?dark:0x8e9a99);
    shade(d,u,w*.94,l*.94,.62);
  }
  pavilion(104,33,15,24,4.75);pavilion(126,35,13,19,4.2,true);
  board(95,24,'公園案内所','INFORMATION');
  pavilion(78,-72,16,46,4.2);board(68,-55,'海辺の休憩所','SEASIDE CAFE');
  for(let j=0;j<5;j++){bench(64,-54-6.4*j,1,true);post(65,-57-6.4*j,3.44);}
  // Large western lawn: obstruct the wheel footprint, not its projection.
  ellipse(147,202,30,35,'#988c7f');
  for(const f of signs){
    for(const t of signs){
      const d=147-.284*f*24-.959*13*t,u=202-.959*f*24+.284*13*t;
      box(d,.34,u,4.25,.68,4.45,grey);
      obstacle(d,u,4.25,4.45);
    }
    for(let j=0;j<15;j++){
      const u=172+4.24*j;
      box(147+f*24,.58,u,.085,1.16,.085,dark,metal);
    }
    for(const h of [.19,.72,1.14]){
      box(147+f*24,h,202,.075,.071,60,dark,metal);box(147,h,202+f*30,48,.071,.075,dark,metal);
    }
  }
  obstacle(147,202,48.2,60.2);
  pavilion(147,202,12,21,3.23,true);
  board(122,202,'大 観 覧 車','GIANT WHEEL',-1,4.1);
  for(let i=0;i<4;i++){
    flowerBed(186,188+i*9,3.2,7.8,i%2?pink:yellow);bench(190,188+i*9,-1,true);post(109,179+i*13);
  }
  finish('大観覧車のりばとサービスセンター',131,98,355);

  // Clear sight through the two central bays. The public eastern gallery
  // is reached from the north by an outdoor stair with a continuous ramp
  // collider and full-length side guards. No teleporter or camera cut.
  const base=3.4,top=base+5.2;
  for(const f of signs){
    const u=f*20.55;
    box(325,base+.09,u,7,.18,33.9,0xd2cfc0);
    box(325,top-.13,u,7,.26,33.9,0xb8b7ad);
    box(325,base+10.94,u,7,.12,33.9,0xd3d5ce);
    box(325,base+5.48,37.5*f,7,10.96,.061,0xa2d9e4,glass);
    for(const u0 of [3.6,37.5])obstacle(325,f*u0,7,.13);
    box(325,base+5.48,3.6*f,7,10.96,.061,0xa2d9e4,glass);
    // One opening drives the mullions, railing, glass and collisions.
    const wings=[[-11.65,16.1],[-30.9,13.2]];
    for(const t of signs){
      const d=325+t*3.48,entry=f===-1&&t===-1;
      for(let i=0;i<=15;i++){
        const a=f*(3.6+2.26*i),door=entry&&Math.abs(a+22)<2.31;
        const h=door?5.2:11;
        box(d,base+h/2,a,.079,h,.066,0xe0e0d8,metal);
        if(i%3===0)box(d-.34*t,base+h/2,a,.146,h,.146,0x686e69,metal);
        if(door)box(d,base+9.86,a,.079,2.28,.066,0xe0e0d8,metal);
      }
      for(const h of [.08,1.15,3.2,5.2,6.3,8.71,10.93]){
        if(entry&&h===6.3){
          for(const [mid,l] of wings)box(d,base+h,mid,.096,.083,l,0xc7ced0,metal);
        }else box(d,base+h,u,.096,.083,33.9,0xc7ced0,metal);
      }
      box(d,base+2.6,u,.036,5.2,33.9,0x90cad3,glass);
      if(entry){
        for(const [mid,l] of wings){
          box(d,top+2.9,mid,.036,5.8,l,0x90cad3,glass);
          obstacle(321.5,mid,.14,l);
        }
        box(d,top+4.65,-22,.036,2.3,4.6,0x90cad3,glass);
        for(const c of [-24.3,-19.7])box(d,top+1.74,c,.111,3.48,.131,dark,metal);
      }else box(d,top+2.9,u,.036,5.8,33.9,0x90cad3,glass);
    }
    if(f>0)obstacle(325,u,7,33.9);
    else obstacle(328.5,u,.14,33.9);
    for(let i=0;i<8;i++)box(325,base+10.67,f*(5+i*4.31),.087,.057,2.81,0xfff1d4,lamp);
    shade(325,u,7.5,23,.56);
  }
  for(const h of [top-.13,base+10.93])box(325,h,0,7,.265,7.2,0xcacfc8);
  for(const f of signs)box(325+f*3.48,base+8.05,0,.044,5.65,7.2,0x96cbd0,glass);
  for(let i=0;i<31;i++){
    const x=301+20.5*(i+.5)/31,y=base+(i+1)*5.2/31;
    box(x,y-.12,-22,20.5/31,.24,4.58,0xc7c5ba);
    box(x-.3,y+.007,-22,.055,.014,4.56,0x969f9f);
  }
  for(const f of signs){
    const u=-22+f*2.25;
    for(const h of [-.29,.12,.69,1.1])line([301,base+h,u],[321.5,top+h,u],h<0?.32:.058,0x64767b,metal);
    for(let i=0;i<=16;i++){
      const x=301+20.5*i/16;
      box(x,base+.55+5.2*i/16,u,.056,1.11,.056,dark,metal);
      if(i%4===1)box(x,base+.66+2.6*i/16,u,.21,1.32+5.2*i/16,.24,grey);
    }
    obstacle(311.25,u,20.56,.13);
    box(325,top+.61,f===-1?-37.38:-3.72,6.96,1.21,.12,grey,metal);
  }
  board(296,-25,'↑ ガラス展望室','OBSERVATION GALLERY');
  board(311,5.73,'↑ 海辺　 なぎさ橋 →','WATERFRONT  /  BEACH',-1,3.7);
  board(341,6,'↑ 駅・噴水広場','STATION  /  FOUNTAIN',1);
  for(const i of [-3,-2,-1,1,2,3])bench(337,i*9.15,-1,true);
  finish('ガラス展望室と大階段',325,0,436);

  // Original eight-sided, faceted glass dome, opaque skeletal ribs, white
  // sail canopies and a shallow pool: this destination is exterior-only.
  const D=267,U=-104;
  const dome=(i,k)=>{
    const a=TAU*(i+.5)/8,r=21.6*Math.cos(k*PI/10);
    return [D+r*Math.cos(a),1.33+19.67*Math.sin(k*PI/10),U+r*Math.sin(a)];
  };
  const faces=[];
  for(let i=0;i<8;i++){
    for(let j=0;j<5;j++){
      const a=dome(i,j),b=dome(i+1,j),c=dome(i+1,j+1),e=dome(i,j+1);
      faces.push(...a,...e,...b);
      if(j<4)faces.push(...b,...e,...c);
      line(a,b,.125,ivory,metal);line(a,e,.22,ivory,metal);
      if(j<4)line(b,e,.095,0xe4e9e2,metal);
      for(let k=1;k<4;k++){
        const mid=(a,b)=>a.map((v,j)=>v+(b[j]-v)*k/4);
        line(mid(a,b),mid(e,c),.051,0x8eadb6,metal);
      }
    }
  }
  box(D,.41,U,53,.864,53,0x466574,stone,disc);
  box(D,.84,U,52.75,.12,52.75,0x3c8397,water,disc);
  box(D,1.076,U,23,.54,23,ivory,stone,disc);
  obstacle(D,U,106,106,true);
  for(let i=0;i<96;i++){
    const a=(i+.5)*TAU/96,d=D-52.9*Math.cos(a),u=U+52.9*Math.sin(a);
    box(d,.883,u,.48,.107,3.45,i%3?0xb8c3b8:ivory,stone,cube,a);
    box(d-.07*Math.cos(a),.524,u,.058,.45,3.397,i%3?0x4d94a0:0x589fac,stone,cube,a);
    if(i%2===0)box(d,.103,u,.28,.216,3.43,grey,stone,cube,a);
  }
  for(const f of signs){
    for(let i=0;i<7;i++){
      const a=(i+2)*.083;
      const d=D-49*Math.cos(a),u=U+49*f*Math.sin(a);
      box(d,1.16,u,.813,.51,.813,ivory,stone,disc);
      box(d,1.43,u,.65,.048,.65,0x367890,water,disc);
      box(d,1.454,u,.166,.077,.166,0xf6f2c4,lamp,pole);
      jets.push({d,u,h:1.35+i*.48,a:i*.31+f,width:.102,y:1.47});
    }
    for(let i=0;i<2;i++)flowerBed(205,U+f*(15.8+14.3*i),2.89,6.7,f>0?pink:yellow);
  }
  for(let i=0;i<20;i++){
    const t=i*.113,d=224+15*Math.cos(t),u=U-4+12*Math.sin(t);
    box(d,.91,u,.92,.009,.081,0xa0dfe5,water,pole,t);
  }
  for(const f of signs){
    const u=U+f*32;
    for(let i=0;i<6;i++){
      const x=245+i*8;
      line([x,.47,u],[x+5,9.4,u+f*6],.167,ivory,metal);
      line([x+5,9.4,u+f*6],[x+8,.6,u],.115,ivory,metal);
      for(let j=0;j<10;j++){
        const t=j/10;
        line([x+5*t,.99+t*8.41,u+f*t*6],[x+8-3*t,1.07+t*8.33,u+f*t*6],.96,ivory,stone,cube,.597);
      }
    }
  }
  board(209,-104,'上舞浜水族園','MARINE LIFE PARK',-1,4.6,1.6,1.21);
  for(const i of [-2,-1,1,2]){post(207,U+i*11);bench(211,U+i*7,1,true);}
  const aquarium=finish('水族園・ガラスドーム外観',D,U,379);
  const domeGeometry=new T.BufferGeometry();
  domeGeometry.setAttribute('position',new T.Float32BufferAttribute(faces,3));domeGeometry.computeVertexNormals();
  const domeMat=glass.clone();domeMat.opacity=.76;domeMat.color.set(0x6098b3);domeMat.name='八角形のガラスドーム';
  add(domeGeometry,domeMat,'高さ21mの八角形ドーム',0,0,0,aquarium);

  // A wetland loop and a quieter lotus pool. Reeds and viewing screens
  // frame low waterbirds; the protected shallows remain out of bounds.
  function pond(d,u,a,b,lotus=false){
    ellipse(d,u,a+3,b+3,'#938e5d');
    box(d,.001,u,a,.04,b,0x446f74,pondWater,disc);obstacle(d,u,2*a,2*b,true);
    for(let i=0;i<110;i++){
      const t=i*TAU/110,r=.971+random()*.055,x=d+r*a*Math.cos(t),z=u+r*b*Math.sin(t);
      for(let k=0;k<3;k++){
        const h=(.43+.89*random())*(lotus?.62:1);
        const tip=[x+random()*.77-.38,h,z+random()-.5];
        const stem=choose([0x907e41,0x626b29,0x71843e]);
        // Preserve seeded vegetation elsewhere; expose one narrow sightline.
        if(d!==244||z< -233||x<238||x>253)line([x,.012,z],tip,.059,stem,leaf);
      }
      if(lotus){
        box(d+.78*a*Math.cos(t),.04,u+.78*b*Math.sin(t),.51,.025,.38,0x3c763e,leaf,pole,t);
        if(i%4===0)box(d+.78*a*Math.cos(t),.125,u+.78*b*Math.sin(t),.146,.125,.156,0xfbdce0,stone,ico);
      }
    }
    // The old static bird-shaped props were visible even at night and did
    // not move. Only the animated, time-dependent flock should represent
    // birds. Advance the original seed to keep the established terrain and
    // collision layout completely unchanged.
    for(let i=0;i<12;i++){random();random();}
  }
  pond(244,-254,37,28);pond(348,-257,44,29);pond(234,207,32,24,true);
  for(const x of [247,346]){
    for(const f of signs){
      box(x+f*4.7,1.27,-217,.207,2.54,.206,0x533b2f);
      const wideWindow=x===247&&f>0;
      box(x,wideWindow?2.36:1.34+f*.67,-217,9.5,wideWindow?.24:.94,.14,0x835e43);
    }
    box(x,2.56,-216.3,10.4,.17,3.52,dark);
    for(let i=-4;i<=4;i++)box(x+i,1.3,-217,.088,2.4,.196,0x513a31);
    obstacle(x,-217,9.7,.24);
  }
  board(201,-213,'鳥類園','WETLAND TRAIL');
  board(242,-211,'池の観察窓','WATCHING WINDOW',-1,2.2,.62,1.23);
  path(3,[[213,-209],[228,-205],[244,-205],[247,-214]]);
  // A quiet, optional reward at the first viewing screen. Small geometry,
  // no copied assets, and no running animation outside the wetland vicinity.
  const birdGeometry=new T.SphereGeometry(1,8,5);
  const creamBird=new T.MeshLambertMaterial({color:0xf3ebd1});
  const greyBird=new T.MeshLambertMaterial({color:0x8f815e});
  const bills=new T.MeshLambertMaterial({color:0xbd8a4c});
  const wetlandBirds=[];
  // Thin, low-contrast V behind swimming birds; world metres, no sprite or HUD.
  const wakeMat=new T.MeshBasicMaterial({color:0xb7d4c7,transparent:true,opacity:.38,depthWrite:false});
  const wakeGeometry=new T.BufferGeometry();
  wakeGeometry.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, -.57,0,1.48, -.44,0,1.48,
    0,0,0, .44,0,1.48, .57,0,1.48
  ],3));wakeMat.side=T.DoubleSide;
  for(let i=0;i<9;i++){
    const bird=new T.Group();bird.name='観察窓・水鳥 '+i;bird.visible=false;root.add(bird);
    const body=add(birdGeometry,i<4?greyBird:creamBird,'胴',0,0,0,bird);
    body.scale.set(.236,.127,.391);
    const head=add(birdGeometry,creamBird,'頭',0,.156,-.251,bird);
    head.scale.set(.095,.111,.11);
    const bill=add(birdGeometry,bills,'くちばし',0,.137,-.382,bird);
    bill.scale.set(.051,.027,.09);
    const wings=[];
    for(const side of signs){
      const wing=new T.Group();wing.position.set(side*.11,.057,0);bird.add(wing);
      const tip=add(birdGeometry,creamBird,'翼',side*.36,0,.024,wing);
      tip.scale.set(.49,.033,.145);wings.push(wing);
    }
    const wake=add(wakeGeometry,wakeMat,'水面のひき波',0,0,0,root);
    wake.visible=false;wetlandBirds.push({bird,wings,wake});
  }
  function updateWetland(d,u,daylight,elapsed){
    const near=sq(d-247)+sq(u+217)<sq(105);
    const flight=daylight==='sunset', count=flight?7:daylight==='morning'?5:daylight==='noon'?2:0;
    for(let i=0;i<wetlandBirds.length;i++){
      const {bird,wings,wake}=wetlandBirds[i];bird.visible=near&&i<count;wake.visible=bird.visible&&!flight;
      if(!bird.visible)continue;
      const a=elapsed*(flight?.24:.052)+i*(flight?.17:1.116);
      const r=flight?25+i%3:6+(i%3)*4.5;
      const span=flight?15:6+i%2*3;
      if(daylight==='morning'&&i<3){
        // Near-side oval, kept within the pond and out of the reed bank.
        const b=elapsed*.066+.66+i*.41,r1=11.8+i*1.25,r2=3.7+i*.35;
        bird.position.set(246+Math.sin(b)*r1,.088+.014*Math.sin(elapsed*2+i),-237.15+Math.cos(b)*r2);
        bird.rotation.y=Math.atan2(-r1*Math.cos(b),r2*Math.sin(b));
      }else{
        bird.position.set(244+Math.cos(a)*r,flight?2.1+(i%3)*.32+.24*Math.sin(a*3):.09+.02*Math.sin(elapsed*2+i),-253+Math.sin(a)*span);
        bird.rotation.y=Math.atan2(r*Math.sin(a),-span*Math.cos(a));
      }
      if(wake.visible){
        wake.position.copy(bird.position);wake.position.y=.025;
        wake.rotation.y=bird.rotation.y;
        wake.scale.setScalar(.93+.14*Math.sin(i+elapsed*2.1));
      }
      for(let j=0;j<wings.length;j++){
        wings[j].visible=flight;
        wings[j].rotation.z=(j===0?-1:1)*(.16+.48*Math.sin(elapsed*9+i*.73));
      }
    }
  }
  finish('ふたつの池と観察窓・蓮池',297,-48,509);

  // Seawall promenade, cable-stayed pedestrian bridge and crescent of
  // sand at the western beach. Branch protected by the real route topology.
  for(let i=-329;i<=340;i+=3){
    const open=i>=79&&i<91;
    if(!open){
      box(507.63,.552,i,.09,1.116,.089,0x536974,metal);
      for(const h of [.097,.57,1.1])box(507.63,h,i+1.5,.07,.062,3.01,0x728181,metal);
    }
    const r=1+random()*1.5;
    if(!open)box(510+r*.6,-1.48,i,r,r*.58,2.14,choose([0x5e645f,0x65716f,0x7b7165]),stone,ico,i);
    if((i+329)%27===0){post(497,i,3.62);bench(499,i+2,-1,true);}
  }
  box(507.5,-1.27,5,1,2.55,670,0x737978);
  box(564,-.47,85,112.1,.94,7.9,0x76878e);
  for(const f of signs){
    const u=85+f*3.82;
    for(let i=0;i<=56;i++){
      const x=508+i*2;
      box(x,.619,u,.097,1.24,.097,dark,metal);
      if(i%7===0){
        box(x,.94,u,.103,.076,.104,0xffecba,lamp);
        box(x,-1.39,u-f*1.75,1.27,1.96,1.43,grey);
      }
    }
    for(const y of [.11,.31,.51,.71,.91,1.21])box(564,y,u,112,.062,.06,0x89989a,metal);
    for(const x of [540,588]){
      line([x,-1,u+f*.55],[x,17,85+f*1.3],.54,ivory,metal);
      for(const side of signs)for(let i=0;i<5;i++){
        line([x,16.6-i*.78,85+f*(1.38+i*.12)],[x+side*(23-3.6*i),.112,u+f*.45],.052,ivory,metal);
      }
    }
  }
  box(680,-1.56,85,74,.82,189,0x927b57,stone,disc);
  const sand=new T.MeshLambertMaterial({name:'西なぎさ・砂洲',color:0xd4bb92});
  const shoal=new T.RingGeometry(.00001,1,96,24);shoal.rotateX(-PI/2);
  const v=shoal.attributes.position;
  for(let i=0;i<v.count;i++){
    const d=680+v.getX(i)*74,u=85+v.getZ(i)*189;
    v.setXYZ(i,d,floor(-d,Z-u)-Y-.003,u);
  }
  shoal.computeVertexNormals();add(shoal,sand,'西なぎさ');
  for(let i=0;i<140;i++){
    const d=631+random()*102,u=85+(random()-.5)*340;
    if(beach(d,u)>.87||Math.abs(u-85)<7)continue;
    const h=floor(-d,Z-u)-Y;
    if(d<662)box(d,h+.21,u,1.71,.78,2.23,choose([0x638341,0x476035,0x887d3d]),leaf,ico,i);
    else box(d,h+.017,u,.196,.075,.11,0xbfaa84,stone,ico,i);
  }
  // Bands of driftwood, grasses, groynes, channel markers and sailing
  // silhouettes provide scale beyond the bridge, without flattening the sea.
  const foam=new T.MeshBasicMaterial({name:'薄い波頭',color:0xa5caca});
  for(let i=0;i<185;i++){
    const a=(i+random())*TAU/185,r=.997+random()*.035;
    const d=680+74*r*Math.cos(a),u=85+189*r*Math.sin(a);
    if(d<648)continue;
    box(d,-1.123,u,.21+random()*.64,.052,1.42+random()*5.7,ivory,foam,pole,
      -Math.atan2(Math.sin(a)/189,Math.cos(a)/74));
    const t=.77+random()*.17,dx=680+74*t*Math.cos(a),du=85+189*t*Math.sin(a);
    box(dx,floor(-dx,Z-du)-Y+.023,du,.071+random()*.15,.053,.149+random()*.53,
      choose([0x78644d,0xe5d5b8,0xdacbab,0xd1d3ca]),stone,ico,a+random());
  }
  for(const f of signs){
    for(let i=0;i<32;i++){
      const d=724+i*2.22,u=85+f*(114+i*.51+3.3*random());
      box(d,-1.091,u,2.16+random(),.73+random()*.48,2.26+random(),choose([0x57616c,0x686e71,0x6a6051]),stone,ico,i);
      if(i===30){
        box(d,.72,u,.73,3.6,.73,ivory,stone,pole);
        box(d,3.37,u,.72,1.79,.72,f===1?0xa03226:0x217665,stone,pole);
        box(d,4.5,u,.4,.48,.4,0xffecd2,lamp,pole);
      }
    }
    for(const u of [32,54]){
      const d=665+random()*12;
      line([d,-.41,85+f*u],[d+1.85,.84,85+f*(u+1)],.105,0x786344,stone,pole);
      box(d+1.6,.76,85+f*(u+1),1.97,.27,.473,0xbaa67e,stone,ico,.23);
    }
  }
  for(const [d,u,b] of [[819,57,1],[880,166,.81],[802,13,.56]]){
    box(d,-.49,u,2.82*b,1.03*b,6.2*b,0xf3edd9,stone,ico);
    box(d,-.975,u,2.7*b,.66*b,6.13*b,0x6d4740,stone,ico);
    box(d,7.5*b-1,u,.066,15.5*b,.066,grey,metal,pole);
    const sail=new T.BufferGeometry();
    sail.setAttribute('position',new T.Float32BufferAttribute([0,0,0, 0,14,0, .42,1,6.35,
      .17,.3,-.24, .17,11,-.24, .58,.4,-4.28],3));sail.computeVertexNormals();
    const canvasSail=new T.MeshLambertMaterial({color:0xfff7dc,side:T.DoubleSide});
    const mesh=add(sail,canvasSail,'沖の帆船',d,.32,u);mesh.scale.setScalar(b);
  }
  for(let i=0;i<11;i++){
    const u=44+random()*113,d=653+random()*17;
    if(Math.abs(u-85)<5)continue;
    box(d,floor(-d,Z-u)-Y+.02,u,.093,.052,.52+random(),0x8c775e,stone,ico,i);
  }
  board(501,79,'↑ 西なぎさ','WEST BEACH');
  board(483,6,'↑ 展望広場・駅','OBSERVATORY  /  STATION',1,3.41);
  finish('護岸・なぎさ橋と砂浜',572,41,602);

  // Park edges are planted. Reserve a view corridor, entrances, path
  // shoulders and building footprints instead of scattering through them.
  const grove=(d,u)=>{
    if(d>=478||onPath(d,u,2.6)||blocked(d,u))return false;
    if(Math.abs(u)<21&&d<284)return false;
    if(Math.abs(u+104)<14&&d>129&&d<222)return false;
    if(d<83&&Math.abs(u)<38)return false;
    if((d>231&&Math.abs(u)<67)||(d>290&&Math.abs(u)<105))return false;
    if(sq((d-147)/55)+sq((u-202)/57)<1.02||sq((d-D)/67)+sq((u-U)/66)<1.03)return false;
    return true;
  };
  for(let zone=0;zone<4;zone++){
    const d0=zone<2?32:256,u0=zone%2===0?-325:5;
    for(let i=0;i<166;i++){
      const d=d0+220*random(),u=u0+325*random();
      if(!grove(d,u))continue;
      tree(d,u,6+random()*10);
    }
    for(let i=0;i<90;i++){
      const d=i<45?d0+i*4.85:34+random()*4,u=i<45?u0+(zone%2?325:0):u0+random()*324;
      if(grove(d,u))tree(d,u,8+random()*8);
    }
    finish('海岸林 '+zone,d0+110,u0+162,463);
  }
  for(const f of signs){
    const u=f===1?339.2:-329.2;
    box(268,.53,u,479,1.06,.21,0x4b5648);
    box(28.1,.53,(u+f*5)/2,.212,1.06,Math.abs(u)-5,0x536359);
    for(let i=0;i<64;i++){
      box(32+7.44*i,1.16,u-f*1.12,5.42,2.09+random()*1.52,1.84,0x406640,leaf,ico,i);
      box(29.76,.93,f*(9+4.95*i),1.23,1.17+random(),3.74,0x457441,leaf,ico,i);
    }
  }
  finish('園界の生垣',210,0,643);

  // Wayfinding follows walkable terrain, not the straight compass bearing
  // across the fountain, the seawall or the glass gallery. Coordinates are
  // in the park's local metre grid; no teleports or collision changes.
  const guideNodes=[
    [28,0],[42,0],[42,13],[78,13],[78,0],[42,-13],[78,-13],
    [93,0],[153,0],[185,0],[287,0],[325,0],[491,0],[491,85],[680,85],
    [161,75],[165,109],[154,156],[116,165],[117,189],[117,202],
    [183,-79],[195,-119],[204,-104],[100,-46],[126,-120],[148,-214],[188,-291],
    [286,-301],[387,-303],[437,-236],[490,-151],[291,-22],[325,-22],[325,-5],[325,-36],
    [110,235],[104,254],[152,283],[239,276],[305,242],[388,194],[461,121],
    [193,164],[236,144],[280,109],[329,86],
    [201,-224],[232,-190],[294,-208],
    [208,-150],[241,-179],[307,-178],[350,-143],[347,-52],
    [491,-151],[491,-305],[491,210],[491,308],
    // Short escape lanes near the park-side boundary, cafe and gallery.
    [30,-84],[30,-14],[33,291],[33,333],[37,-259],
    [51,-69],[58,-70],[62,-87],[62,-86],[68,-70],
    [65,330],[299,-325],[314,-34],
  ];
  function walkSegment(a,b){
    const dx=b[0]-a[0],du=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,du)/.075));
    let last=floor(-a[0],Z-a[1]);
    for(let i=1;i<=n;i++){
      const d=a[0]+dx*i/n,u=a[1]+du*i/n,x=-d,z=Z-u,h=floor(x,z);
      if(solid(x,z)||Math.abs(h-last)>.10)return false;
      last=h;
    }
    return true;
  }
  let guideOptions;
  const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function parkGuide(x,z){
    // Cache the route every metre. Recompute the HUD bearing every frame.
    const p=[-x,Z-z];
    const [d,u]=p;
    // Keep the guidance aligned to the bridge before committing to the crossing.
    if(d>=507.2&&d<=630&&Math.abs(u-85)<3.4){
      if(Math.abs(u-85)>.55)return {x,z:Z-85};
      return {x:-492,z:Z-85};
    }
    if(d>618&&Math.abs(u-85)>2.0&&walkSegment(p,[631,85]))return {x:-631,z:Z-85};
    // Use the sides of the fountain as lanes. Diagonal shortcuts around
    // its circular rim can alternate when the HUD rounds a bearing to 45°.
    if(d>=41.5&&d<79&&Math.abs(u)>4&&Math.abs(u)<15){
      const side=Math.sign(u);
      if(d>43&&Math.abs(u)<12)return {x,z:Z-side*13.2};
      if(d>43)return {x:-42,z:Z-u};
      return {x,z:Z};
    }
    if(parkGuide.last&&metres(p,parkGuide.last)<.8&&
      (!parkGuide.target||metres(p,[-parkGuide.target.x,Z-parkGuide.target.z])>.25))return parkGuide.target;
    if(!guideOptions){
      const edges=[
        [0,1,2,3,4,7,8,9,10,11,12,13,14],[1,5,6,4],
        [8,15,16,17,18,19,20],[9,21,22,23],[7,24,25,26,27,28,29,30,31],
        [10,32,33,34],[33,35],[15,17],
        [19,36,37,38,39,40,41,42,13],[17,43,44,45,46,13],
        [27,47,48,49,30],[9,50,51,52,53,54,11],
        [12,55,56],[13,57,58],
        [25,59],[0,60],[18,61],[36,62],[26,63],
        [7,64],[4,65],[26,66,67],[2,68],[18,69],
        [28,70],[9,71],
      ];
      const adj=guideNodes.map(()=>[]);
      for(const line of edges) for(let j=1;j<line.length;j++){
        const a=line[j-1],b=line[j];
        if(walkSegment(guideNodes[a],guideNodes[b])){adj[a].push(b);adj[b].push(a);}
      }
      const cost=guideNodes.map(()=>Infinity),parent=guideNodes.map(()=>-1),todo=new Set(guideNodes.keys());
      cost[0]=0;
      while(todo.size){
        let a=-1;
        for(const j of todo)if(a<0||cost[a]>cost[j])a=j;
        if(!Number.isFinite(cost[a]))break;
        todo.delete(a);
        for(const j of adj[a]){
          const c=cost[a]+metres(guideNodes[a],guideNodes[j]);
          if(c<cost[j]){cost[j]=c;parent[j]=a;}
        }
      }
      guideOptions=guideNodes.map((node,i)=>({node,i,cost:cost[i],parent:parent[i]})).filter(o=>Number.isFinite(o.cost));
    }
    let chosen=null;
    if(p[0]<34&&Math.abs(p[1])<4.5)chosen=[26.5,0];
    else{
      // Candidate scoring accounts for the remaining route; a visible but
      // farther node need not be an unnecessary detour.
      // Finish the selected leg before opening a new route search. A nearby
      // node changing sides at a narrow gap otherwise makes the arrow oscillate.
      const reached=guideOptions.find(o=>o.parent>=0&&metres(p,o.node)<=.25);
      if(reached&&walkSegment(p,guideNodes[reached.parent]))chosen=guideNodes[reached.parent];
      const previous=parkGuide.target&&[-parkGuide.target.x,Z-parkGuide.target.z];
      if(!chosen&&previous&&parkGuide.last&&metres(p,parkGuide.last)<2&&metres(p,previous)>.25&&walkSegment(p,previous))chosen=previous;
      const candidates=guideOptions.map(o=>({...o,len:metres(p,o.node)}))
        .filter(o=>o.len>.25&&o.len<235).sort((a,b)=>a.cost+a.len-b.cost-b.len);
      for(const o of chosen?[]:candidates){
        if(walkSegment(p,o.node)){chosen=o.node;break;}
      }
    }
    parkGuide.last=p;
    return parkGuide.target=chosen?{x:-chosen[0],z:Z-chosen[1]}:null;
  }


  // Convert the plan to the actual walking surface. +d is +local X and
  // +u is +local Z. Plane UV.y decreases toward the right-hand side.
  const turf=new T.PlaneGeometry(480,670,96,134);turf.rotateX(-PI/2);
  const vertices=turf.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const d=vertices.getX(i)+268,u=vertices.getZ(i)+5;
    vertices.setXYZ(i,d,hill(d,u),u);
  }
  turf.computeVertexNormals();
  const turfMat=new T.MeshLambertMaterial({name:'上舞浜・芝生と舗装',color:ground?0xffffff:0x7e9851,
    map:ground?texture(ground):null,emissive:illumination?0xffedd3:0x121718,
    emissiveMap:illumination?texture(illumination):null,emissiveIntensity:0});
  // Keep metre-size paving joints, wear and grass blades independent of
  // the resolution of the park plan. Hardware mip filtering suppresses
  // shimmer at grazing angles. One shared, tiled noise texture.
  const grit=new Uint8Array(128*128*4);
  for(let i=0;i<grit.length;i++)grit[i]=Math.floor(random()*256);
  const noise=new T.DataTexture(grit,128,128);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;
  noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=noise.needsUpdate=true;
  function detail(material,key,fragment){
    material.customProgramCacheKey=()=>key;
    material.onBeforeCompile=shader=>{
      shader.uniforms.parkField={value:noise};
      shader.vertexShader='varying vec3 localPark;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPark = position;');
      shader.fragmentShader='uniform sampler2D parkField; varying vec3 localPark;\n'+
        shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+fragment);
    };
  }
  detail(turfMat,'park-turf-2',`
    vec2 point = localPark.xz;
    vec4 grains = texture2D(parkField,point*.47)-.5;
    vec4 grass = texture2D(parkField,point*vec2(.27,.092))-.5;
    float paving = smoothstep(-.023,.004,diffuseColor.r-diffuseColor.g);
    vec2 grid = point/vec2(.335,.57);
    vec2 aa = max(vec2(.002),fwidth(grid));
    grid.y += .5*mod(floor(grid.x),2.);
    vec2 edge = .5-abs(fract(grid)-.5);
    vec2 joint = 1.-smoothstep(vec2(.002),vec2(.014)+aa,edge);
    float seam = dot(joint*min(vec2(1.),.023/aa),vec2(1.));
    vec2 variation = texture2D(parkField,(floor(grid)+.5)/128.,-2.).rg-.5;
    float fade = 1.-smoothstep(.24,.95,max(aa.x,aa.y));
    vec3 stoneFinish = vec3(1.-.36*seam+.093*variation.x*fade+.17*grains.g)+
      vec3(.028,.012,-.009)*variation.y;
    vec3 lawn = vec3(1.+.33*grains.r+.41*grass.r+.18*grass.b)+vec3(.11,.02,-.05)*grass.g;
    diffuseColor.rgb *= mix(lawn,stoneFinish,paving);
  `);
  detail(barkMaterial,'park-bark-1',`
    vec2 trunk = vec2(atan(localPark.z,localPark.x)*3.0,localPark.y);
    vec4 grain = texture2D(parkField,trunk*vec2(.66,.20))-.5;
    float furrow = .5+.5*sin(trunk.x*15. + grain.g*3.4);
    diffuseColor.rgb *= vec3(.79+.28*furrow+.36*grain.r+.17*grain.b);
  `);
  detail(leaf,'park-crown-3',`
    vec2 uPlant = vec2(localPark.x+localPark.y*.81,localPark.z-localPark.y*.76);
    vec4 twig = texture2D(parkField,uPlant*.42)-.5;
    vec4 leaves = texture2D(parkField,uPlant*.91)-.5;
    float aoPlant = .87+.22*localPark.y;
    diffuseColor.rgb *= (aoPlant+.39*twig.r+.32*leaves.g+.18*twig.b)*vec3(1.+.19*leaves.r,1.,1.);
  `);
  detail(sand,'park-sand-2',`
    vec2 pSand = localPark.xz;
    vec4 beachGrain=texture2D(parkField,pSand*.52)-.5;
    vec4 flecks=texture2D(parkField,pSand*.047)-.5;
    float wet=smoothstep(.77,.99,length((pSand-vec2(680.,85.))/vec2(74.,189.))+.02*flecks.x);
    float ridges=.025*sin(pSand.x*22.+2.4*sin(pSand.y*2.1)+3.1*flecks.g);
    diffuseColor.rgb *= vec3(1.-.43*wet+.24*beachGrain.r+.131*flecks.b+ridges);
  `);
  add(turf,turfMat,'連続地形');
  const sun=scene.children.find(o=>o.isDirectionalLight);
  const sea=new T.MeshStandardMaterial({name:'東京湾・さざ波',color:0x3d778c,roughness:.24,metalness:.35});
  const surface=new T.PlaneGeometry(1320,1910);surface.rotateX(-PI/2);
  add(surface,sea,'東京湾',1168,-1.17,0);
  // A shared, periodically scrolling wave field, no additional scene
  // capture and no external assets. Fresnel reflections use the game's sky.
  const ripples=new Uint8Array(128*128*4);
  for(let i=0;i<ripples.length;i+=4){
    const x=(i/4)%128,z=Math.floor(i/512),a=x*TAU/128,b=z*TAU/128;
    const r=Math.sin(9*a+3*b+.72*Math.sin(7*b))+Math.sin(18*a-5*b+.55*Math.sin(11*a+b));
    ripples[i]=129+r*23+random()*12;ripples[i+1]=127+Math.cos(11*a+8*b)*11+random()*10;
    ripples[i+2]=245;ripples[i+3]=255;
  }
  const pattern=new T.DataTexture(ripples,128,128);
  pattern.wrapS=pattern.wrapT=T.RepeatWrapping;pattern.magFilter=T.LinearFilter;pattern.minFilter=T.LinearMipmapLinearFilter;
  pattern.generateMipmaps=pattern.needsUpdate=true;pattern.repeat.set(64,53);sea.normalMap=pattern;
  let waterTime=0,lastWaterTime=null;
  function update({x,z,daylight,elapsed=0,waterSpeed=1}){
    for(const part of parts)part.group.visible=sq(-x-part.d)+sq(Z-z-part.u)<sq(part.r);
    plume.visible=drops.visible=plaza.visible||aquarium.visible;
    if(plume.visible)fountain(elapsed);
    updateWetland(-x,Z-z,daylight,elapsed);
    const night=daylight==='night'||(daylight==null&&(sun?.intensity??5)<1);
    lamp.color.setScalar(night?3.72:.61);jetMaterial.opacity=night?.62:.61;
    foam.color.setScalar(night?.125:.58+.11*Math.sin(elapsed*1.68));
    turfMat.emissiveIntensity=night?.57:daylight==='sunset'?.029:0;
    jetMaterial.color.set(night?0x77cef5:0xd8f3fe);
    // Integrate elapsed time at the selected rate so a live rate change
    // never snaps the visible water to a different wave phase.
    if(lastWaterTime!==null)waterTime+=Math.max(0,elapsed-lastWaterTime)*waterSpeed;
    lastWaterTime=elapsed;
    pattern.offset.set((.016*waterTime)%1,(.012*waterTime)%1);
    if(sq(-x-297)+sq(Z-z+48)<sq(509))pondRipples.offset.set((.006*waterTime)%1,(.0037*waterTime)%1);
  }
  return {root,solid,floor,location,parkGuide,update};
}
