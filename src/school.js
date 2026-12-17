/**
 * Fictional view towards the south exit. Original meshwork, no scene images.
 * Reference for visible colours, the clock tower and adjacent silhouettes:
 * https://www.sunrise-world.net/titles/pickup_208.php (WORLD, first image)
 * https://www.zegapain.net/story/ (#01, open-air pool and starting blocks).
 * Dimensions, secondary elevations, grounds and placement are interpretive.
 */
export function buildSchool(T,scene) {
  const root=new T.Group();
  root.name='舞浜南高校 / 駅側からの想像図';
  root.position.set(-109,-11.68,-96);
  root.rotation.y=Math.PI/2; // local +Z faces the station; +X is Tokyo.
  root.userData.reference='https://www.sunrise-world.net/titles/pickup_208.php';
  root.userData.estimated='校地内の配置・縮尺、背面および側面、駅との位置関係';
  const matte=new T.MeshLambertMaterial({name:'校舎・植栽'});
  const glass=new T.MeshStandardMaterial({name:'校舎 / ガラス',metalness:.25,roughness:.33});
  const glowing=new T.MeshBasicMaterial({name:'時計盤・常夜灯'});
  const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,32);
  const cap=new T.ConeGeometry(1,1,4).rotateY(Math.PI/4);
  const crown=new T.IcosahedronGeometry(1,0);
  // Break the symmetry of the tree silhouettes without a billboard texture.
  const leaves=crown.getAttribute('position');
  for(let i=0;i<leaves.count;i++){
    const x=leaves.getX(i),y=leaves.getY(i),z=leaves.getZ(i);
    const r=1+.11*Math.sin(18*x+23*y+5*z);
    leaves.setXYZ(i,x*r,y*r,z*r);
  }
  crown.computeVertexNormals();
  const ob=new T.Object3D(),color=new T.Color(),batches=new Map();
  function add(shape,x,y,z,w,h,d,c,mat=matte,ax=0,ay=0,az=0) {
    const key=shape.id+':'+mat.id;
    if(!batches.has(key))batches.set(key,{shape,mat,m:[],colors:[]});
    const b=batches.get(key);
    ob.position.set(x,y,z);ob.rotation.set(ax,ay,az);ob.scale.set(w,h,d);
    ob.updateMatrix();ob.matrix.toArray(b.m,b.m.length);
    color.set(c).toArray(b.colors,b.colors.length);
  }
  const box=(...args)=>add(cube,...args);
  const ivory=0xeceadd, sill=0xb9c2c2, brick=0xa44d36, rust=0x803622;
  const slate=0x24323e, trim=0x485962, pane=0x396b86;
  const both=[-1,1];

  // Four bands of classrooms. Recessed blue glazing behind projecting white
  // spandrels and returns gives the facade depth when viewed from a train.
  function wing(x,z,n,levels) {
    const w=n*3.3,h=levels*3.95;
    box(x,h/2,z,w,h,13,ivory);
    box(x,h+.25,z,w+.9,.5,13.9,sill);
    box(x,h+.56,z,w+.72,.15,13.72,ivory);
    for(let f=0;f<levels;f++){
      const y=f*3.95+2.14;
      for(const s of both){
        box(x,y,z+s*6.53,w-1,2.44,.13,pane,glass);
        box(x+s*(w/2+.035),y,z,.12,2.44,10.8,pane,glass);
        for(const j of [-4,-2,0,2,4])box(x+s*(w/2+.10),y,z+j,.18,2.5,.11,ivory);
        box(x,y-1.28,z+s*6.7,w,.2,.56,sill);
      }
      box(x,y+.68,z+6.64,w-.7,.13,.1,sill);
      box(x,y+1.26,z+6.69,w+.3,.16,.7,ivory);
      for(let i=0;i<n;i++){
        const u=x-w/2+(i+.5)*3.3;
        if((i*5+f*3+n)%13===0)box(u,y,z+6.61,2.88,2.15,.045,0xa8946b,glowing);
        else if((i+f*5)%7===0)box(u,y,z+6.61,2.88,2.17,.045,0x6d90a3,glass);
        box(u,y,z+6.69,.105,2.5,.11,sill);
      }
    }
    for(let i=0;i<=n;i++){
      const u=x-w/2+i*3.3;
      box(u,h/2,z+6.64,i%4?.19:.46,h,.45,ivory);
    }
    for(const s of both)box(x+s*(w/2-.96),h/2,z+6.7,1.16,h,.6,brick);
    box(x+w*.26,h+1.36,z-2,6.4,1.95,5.3,sill);
    box(x+w*.26,h+2.41,z-2,6.85,.23,5.7,ivory);
    for(let i=0;i<n;i+=2)box(x-w/2+i*3.3,h+1.07,z+6.49,.094,.96,.094,trim);
    box(x+w/2,h+1.07,z+6.49,.094,.96,.094,trim);
    box(x,h+1.55,z+6.49,w,.10,.1,trim);
  }
  wing(25,-8.2,15,4);
  wing(-23.4,-10.5,14,3);
  // The round left pavilion and smaller pinnacles frame the clock tower.
  add(drum,-34,6.12,-2.3,10.75,12.24,10.75,brick);
  for(let i=0;i<3;i++){
    const y=2.32+i*4;
    add(drum,-34,y,-2.3,10.88,2.33,10.88,pane,glass);
    add(drum,-34,y+1.61,-2.3,11.29,.90,11.29,ivory);
  }
  for(let j=-9;j<=9;j++){
    const a=j*Math.PI/17;
    box(-34+10.94*Math.sin(a),6.1,-2.3+10.94*Math.cos(a),.22,12.2,.22,sill,matte,0,a);
  }
  add(drum,-34,12.53,-2.3,11.35,.35,11.35,trim);
  function steeple(x,z,width,level,roof,pin) {
    box(x,level/2,z,width,level,width,brick);
    for(const s of both)box(x+s*width*.436,level/2,z+width*.49,width*.112,level,width*.14,rust);
    box(x,level-.45,z,width*1.09,.36,width*1.09,ivory);
    box(x,level-.04,z,width*1.15,.36,width*1.15,slate);
    add(cap,x,level+roof/2,z,width*.805,roof,width*.805,slate);
    add(cap,x,level+roof*.1,z,width*.881,roof*.23,width*.881,slate);
    box(x,level+roof+pin*.4,z,.16,pin*1.2,.16,trim);
    add(drum,x,level+roof-.18,z,.23,.48,.23,0xb7985d);
    if(width<5){
      for(const s of both)for(let i=0;i<3;i++){
        const y=level-2.6-3.86*i;
        box(x+s*.62,y,z+width*.51,.49,2.62,.21,rust);
        box(x+s*.62,y,z+width*.54,.29,2.36,.17,slate);
        box(x+s*.62,y-1.27,z+width*.56,.63,.12,.29,sill);
      }
    }
  }
  steeple(-24.8,-3.1,3.15,16,4.55,1.35);
  steeple(-12.4,-3.6,3.5,18.25,5.5,1.9);
  steeple(0,0,5.9,26.85,8.95,3.6);
  for(const y of [19.5,20.1,25.83])box(0,y,0,6.06,.18,6.06,rust);
  for(const s of both){
    box(s*1.3,11.13,3,.66,15.36,.14,rust);
    box(s*1.3,11.17,3.09,.36,14.95,.09,pane,glass);
    for(let j=0;j<4;j++)box(s*1.3,5.56+j*3.45,3.15,.54,.18,.1,ivory);
    for(let j=-1;j<=1;j++)box(3.01*s,13.66,j*1.21,.22,19.8,.42,rust);
  }
  // The dial, ticks and hands are geometry. No sign or raster billboards.
  const cy=23.08;
  add(drum,0,cy,3.04,2.16,.28,2.16,slate,matte,Math.PI/2);
  add(drum,0,cy,3.225,1.92,.145,1.92,0xfff9e2,glowing,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(1.56*Math.sin(a),cy+1.56*Math.cos(a),3.365,.14,i%3?.30:.48,.096,slate,matte,0,0,-a);
  }
  for(const [a,r] of [[-1.064,1.04],[.95,1.49]])
    box(.5*r*Math.sin(a),cy+.5*r*Math.cos(a),3.43,.2,r+.12,.12,slate,matte,0,0,-a);
  box(0,cy,3.53,.32,.32,.13,slate);
  // Portico, plaza, front path and school gate.
  box(0,.042,11,119,.084,111,0x759547);
  box(0,.14,7,26,.18,14,0xccbba1);
  box(0,.13,37,10,.16,58,0xcabea6);
  box(0,1.97,3.26,5.52,3.63,.46,pane,glass);
  box(0,4.11,5.2,10.7,.6,5.35,ivory);
  box(0,1.58,3.63,.085,2.86,.22,sill);
  for(const s of both){
    for(const x of [2.6,4.72])box(x*s,2.01,7.3,.44,3.98,.44,sill);
    box(s*5.04,.18,39,.25,.23,51,sill);
    for(let k=0;k<3;k++){
      box(s*(7+k*.05),.62,20+14*k,2.3,1.1,9.9,0x427333);
      box(s*(7+k*.05),1.19,20+14*k,2.37,.13,9.9,0x64903f);
    }
    for(let j=1;j<=2;j++)box(s*1.17*j,1.86,3.62,.13,3.53,.19,sill);
    box(6.2*s,1.48,64,1.78,2.96,1.78,brick);
    box(6.2*s,3.03,64,2.06,.22,2.06,ivory);
    box(33*s,.68,64,52,1.36,.6,sill);
  }
  // Open-air school pool, lane floats, T marks and starting platforms.
  box(26,.24,35,32,.4,22,ivory);
  box(26,.52,35,25,.21,15,0x0aa7c9,glass);
  for(const s of both){
    box(26,.62,35+s*7.82,25.1,.31,.44,sill);
    for(let j=0;j<=8;j++)box(10.24+3.94*j,1.36,35+s*10.98,.08,2.13,.08,trim);
    box(26,2.39,35+s*10.98,31.72,.08,.08,trim);
  }
  for(let i=0;i<=6;i++){
    const z=27.5+2.5*i;
    box(26,.68,z,25,.13,.13,i%2?0xffe5a2:0xfffdfa);
    if(i===6)continue;
    box(26,.635,z+1.25,22,.018,.19,0x14688e);
    for(const s of both){
      box(26+s*11,.64,z+1.25,.18,.025,1.17,0x14688e);
      box(26+s*12.96,.83,z+1.25,.56,.82,.57,sill);
      box(26+s*12.96,1.29,z+1.25,.84,.18,.87,0x145b9f);
    }
  }
  // Layered crowns and uneven gaps preserve the view of the clock and water.
  let seed=831;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function tree(x,z,h) {
    const r=h*.33;
    box(x,h*.32,z,.42,h*.64,.42,0x654734,matte,0,0,(rand()-.5)*.14);
    add(drum,x,.095,z,r,.012,r*.91,0x536f34);
    const phase=rand()*6.28;
    for(let j=0;j<13;j++){
      const a=phase+j*2.4,off=r*(j<7?.73:j<12?.54:.11);
      const shade=[0x214829,0x34682b,0x528132,0x719d40,0x91ad43];
      const rad=r*(.54+rand()*.38);
      add(crown,x+off*Math.sin(a),h*((j<7?.48:j<12?.66:.8)+rand()*.09),z+off*Math.cos(a),
        rad,rad*(.83+rand()*.51),rad,shade[Math.floor(rand()*2)+(j<7?0:j<12?2:3)],
        matte,rand(),rand()*6);
    }
  }
  for(let i=0;i<14;i++){
    const x=-54+i*8;
    if(Math.abs(x)>7)tree(x,13+rand()*4,7+rand()*5);
    if(x< -7||x>39)tree(x,57+rand()*5,6+rand()*4);
    if(i<8)for(const s of both)tree(53*s,-23+i*9,7+rand()*5);
  }
  for(const {shape,mat,m,colors} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,m.length/16);
    mesh.name='舞浜南 / '+mat.name;
    mesh.instanceMatrix.array.set(m);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
    mesh.computeBoundingSphere();root.add(mesh);
  }
  scene.add(root);
  return {root};
}
