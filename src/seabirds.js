// Seagulls in world metres. Only the birds around the passenger are submitted;
// the elapsed journey time parametrises the same flight from every coach.
const TAU = Math.PI * 2;
const intervals = [[555, 1101], [2970, 3816]];
const sight = 154;
function scatter(seed, river) {
  // Generate once on boarding. A jump in the preview clock, a pause or a new
  // viewpoint must not cause a new flock or restart any wing beat.
  let state = (seed ^ Math.imul(0x6adc23c1, river+1)) >>> 0;
  const r = () => {
    state=(state+0x6d2b79f5)>>>0;
    let n=Math.imul(state^(state>>>15),state|1);
    n^=n+Math.imul(n^(n>>>7),n|61);
    return ((n^(n>>>14))>>>0)/4294967296;
  };
  const [start,end]=intervals[river], birds=[];
  for(const side of [-1,1]){
    const groups=(river?9:6)+Math.floor(3*r());
    for(let g=0;g<groups;g++){
      const d=start+36+(end-start-72)*(g+(r()-.5)*.34)/(groups-1);
      const base=23+7*r(), y= .15+3.35*r();
      const turn=r()<.5?1:-1, speed=turn*(.68+.34*r());
      const path=TAU*r(), dx=5+2*r(), dz=9+3*r();
      const count=2+Math.floor(r()*3);
      for(let j=0;j<count;j++){
        birds.push({
          x:side*(base+2*j), z:-d+(j-1.5)*4.8, y:y+1.6*r()-.8,
          dx,dz,speed, path:path+.22*j, size:.92+.22*r(),
          lift:.58+1.25*r(), bob:TAU*r(), glide:TAU*r(),
          rate:.83+.54*r(), rest:.13+.58*r(), beat:TAU*r(), hz:TAU*(2.35+.85*r())
        });
      }
    }
  }
  return birds;
}

// One shared indexed mesh. Local +Z is the bill, +X the right wing.
// A dark primary edge and a cool underbelly keep the white plumage legible
// through tinted window glass against the bright sky and reflected sun.
function gull(T){
  const vertices=[], faces=[], color=new T.Color();
  function point(x,y,z,hex,tint=1,arm=0){
    color.setHex(hex).multiplyScalar(tint);
    return vertices.push({x,y,z,arm,r:color.r,g:color.g,b:color.b})-1;
  }
  const quad=(a,b,c,d)=>faces.push(a,b,c,a,c,d);
  const white=0xfffdf5, pearl=0xe2edf6, silver=0xa3b7ce, black=0x263344;
  // Tail fan, breast, neck, forehead and bill.
  let last;
  for(const [z,radius,height,center,paint] of [
    [-.32,.112,.008,.038,white],[-.185,.05,.036,.012,pearl],
    [-.066,.085,.082,0,white],[.056,.079,.084,.007,white],
    [.135,.052,.055,.039,pearl],[.181,.061,.062,.061,white],
    [.223,.044,.046,.063,white],[.236,.023,.019,.057,0xffb533],
    [.314,.002,.003,.044,0xda7836]
  ]){
    const first=vertices.length;
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      point(radius*Math.cos(a),center+height*Math.sin(a),z,paint,.91+.29*Math.sin(a));
      const next=(i+1)%8;
      if(last!==undefined)quad(last+i,last+next,first+next,first+i);
    }
    last=first;
  }
  for(const s of [-1,1]){
    const eye=point(s*.061,.069,.182,black);
    point(s*.060,.08,.195,black);point(s*.059,.067,.204,black);point(s*.061,.059,.191,black);
    quad(eye,eye+1,eye+2,eye+3);
    // A cambered, swept planform with long black-tipped outer primaries.
    let prev;
    for(const [x,y,front,back,lead,trail] of [
      [.036,.038,.106,-.13,pearl,white],[.18,.094,.126,-.12,silver,white],
      [.37,.122,.155,-.052,pearl,white],[.53,.089,.088,-.073,pearl,pearl],
      [.643,.025,.012,-.111,silver,black],[.737,-.03,-.081,-.155,black,black],
      [.797,-.06,-.167,-.178,black,white]
    ]){
      const a=point(s*x,y,front,lead,1.35,s);
      point(s*x,y+(front-back)*.18,.67*front+.33*back,lead,1.12,s);
      point(s*x,y-.022,back,trail,.92,s);
      if(prev!==undefined){
        quad(prev,prev+1,a+1,a);quad(prev+1,prev+2,a+2,a+1);
      }
      prev=a;
    }
  }
  return {vertices,faces};
}

export function buildSeabirds(T,scene){
  const {vertices,faces}=gull(T);
  const capacity=2*11*4, stride=vertices.length;
  const geometry=new T.BufferGeometry(), index=[], colors=[];
  for(let i=0;i<capacity;i++){
    for(const id of faces)index.push(i*stride+id);
    for(const v of vertices)colors.push(v.r,v.g,v.b);
  }
  const points=new T.BufferAttribute(new Float32Array(capacity*stride*3),3);
  points.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',points);
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(index);
  geometry.setDrawRange(0,0);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const root=new T.Mesh(geometry,material);
  root.name='川風に乗る白い海鳥';
  root.frustumCulled=false; // compacted and culled by world Z below
  root.visible=false;
  scene.add(root);
  let previousSeed, flocks;
  function update({ride,elapsed:t=0,seed=0,camZ=ride?.z??0,daylight='sunset'}){
    const d=-camZ, river=d>2000?1:0, [a,b]=intervals[river];
    root.visible=false;
    if(!ride||ride.originZ>0||ride.phase==='dark'||ride.phase==='return'||
       (river&&ride.service!=='express')||d<a-sight||d>b+sight)return;
    if(previousSeed!==seed){
      previousSeed=seed;flocks=[scatter(seed,0),scatter(seed,1)];
    }
    // Night is lit by cool, weak reflected light rather than luminous whites.
    material.color.setHex(daylight==='night'?0x56627b:daylight==='sunset'?0xffead5:0xffffff);
    let n=0;
    for(const v of flocks[river]){
      const a=v.path+t*v.speed, ca=Math.cos(a), sa=Math.sin(a);
      const z=v.z+v.dz*sa, range=Math.abs(z-camZ);
      if(range>=sight)continue;
      const x=v.x+v.dx*ca;
      const f=Math.min(1,(sight-range)/62);
      const size=v.size*f*f*(3-2*f);
      const vx=-v.dx*sa*v.speed, vz=v.dz*ca*v.speed;
      const inv=1/Math.hypot(vx,vz), fx=vx*inv, fz=vz*inv;
      const bank=.36*Math.sign(v.speed)+.13*Math.sin(a*2+v.bob);
      const c=Math.cos(bank),s=Math.sin(bank);
      const beat=t*v.hz+v.beat;
      const strength=Math.max(0,Math.min(1,(Math.sin(t*v.rate+v.glide)+v.rest-.36)*2.5));
      const inner=.56*strength*Math.sin(beat);
      const outer=.84*strength*Math.sin(beat-.57);
      const ci=Math.cos(inner),si=Math.sin(inner),co=Math.cos(outer),so=Math.sin(outer);
      const y=v.y+v.lift*Math.sin(.87*a+v.bob)-.042*strength*Math.sin(beat-.7);
      for(const p of vertices){
        let u=p.x,h=p.y;
        if(p.arm){
          const length=Math.abs(u)-.036, first=Math.min(.334,length), tip=length-first;
          u=p.arm*(.036+first*ci+tip*co);
          h+=first*si+tip*so;
        }
        const lateral=(u*c-h*s)*size, forward=p.z*size;
        points.setXYZ(n++,x+lateral*fz+forward*fx,y+(u*s+h*c)*size,z-lateral*fx+forward*fz);
      }
    }
    root.visible=n>0;
    if(!n)return;
    geometry.setDrawRange(0,n/stride*faces.length);
    points.clearUpdateRanges();points.addUpdateRange(0,n*3);
    points.needsUpdate=true;
  }
  return {root,update};
}

