// One mesh per moving part. Metres, Y up; the student looks along -Z.
// Standing crown 1.620 m, eye line 1.484 m. No external models or textures.
export function buildAvatar(T, scene) {
  const root = new T.Group();
  root.name = '通学中の女子高校生';
  root.visible = false;
  scene.add(root);

  const V = T.Vector3, pi = Math.PI, tau = 2*pi;
  const fabric = new T.MeshStandardMaterial({vertexColors:true, roughness:.82});
  const navy=0x25334e, blue=0x34496d, trim=0x41272a, leather=0x774131;
  const cognac=0x9c5341, stitch=0xd4ad84, brass=0xe1b56c;
  const ivory=0xfff5dd, skin=0xffcfac, hair=0x30232a, brown=0x483136, gloss=0x68453d;
  const wine=0x79223e, red=0xbd3456, rose=0xe8586b, tights=0x242333;

  // Cross sections of sewn panels: [height, width/2, depth/2, z, x, tint].
  // A low exponent gives a rounded rectangle (e.g. shoes and rucksack).
  function part(parent, name, draw) {
    const pos=[], rgb=[], indices=[], c=new T.Color();
    function vertex(x,y,z) { pos.push(x,y,z); rgb.push(c.r,c.g,c.b); }
    function loft(color, rows, n=16, exponent=1) {
      const start=pos.length/3;
      const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),exponent);
      rows.forEach(([y,w,h,z=0,x=0,tint=color],j)=>{
        c.setHex(tint);
        for (let i=0;i<n;i++) {
          const a=i*tau/n;
          vertex(x+w*curve(Math.cos(a)),y,z+h*curve(Math.sin(a)));
          if (j) {
            const u=start+(j-1)*n+i, v=start+(j-1)*n+(i+1)%n;
            indices.push(u,u+n,v+n,u,v+n,v);
          }
        }
      });
      const top=start+n*(rows.length-1);
      for (let i=1;i<n-1;i++) indices.push(start,start+i,start+i+1,top,top+i+1,top+i);
    }
    function oval(color,x,y,z,w,h,d,n=10) {
      const rows=[];
      for (let j=0;j<=6;j++) {
        const a=(j/6-.5)*3.04;
        rows.push([y+Math.sin(a)*h,Math.cos(a)*w,Math.cos(a)*d,z,x]);
      }
      loft(color, rows, n);
    }
    function cord(color,r,points) {
      const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
      const tube=new T.TubeGeometry(path,points.length*2,r,6,false);
      const start=pos.length/3, p=tube.attributes.position;
      c.setHex(color);
      for (let i=0;i<p.count;i++) vertex(p.getX(i),p.getY(i),p.getZ(i));
      for (const i of tube.index.array) indices.push(start+i);
      tube.dispose();
    }
    draw(loft,oval,cord);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,fabric);
    mesh.name=name;
    // Station sunlight is cached between train movements, so only receive it.
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  // Winter uniform: a square sailor collar above a leather school bag.
  const body=part(root,'冬制服・セーラー襟と通学鞄',(loft,oval,cord)=>{
    loft(navy,[[.008,.154,.121,0,0,trim],[.016,.156,.122,0,0,blue],
      [.029,.155,.12],[.125,.134,.097],[.205,.129,.093],
      [.311,.145,.102,-.005],[.401,.161,.094],[.445,.16,.079,.001,0,blue],
      [.468,.105,.068,0,0,blue],[.479,.066,.057]],20,.82);
    loft(skin,[[.444,.05,.052],[.568,.044,.049,-.01]]);
    // Embroidered square back; an ivory double band continues over the shoulders.
    loft(blue,[[.296,.144,.012,.089],[.313,.149,.014,.09],
      [.415,.16,.021,.075],[.453,.151,.047,.04],[.465,.125,.051,.027]],20,.48);
    for(const [y,w] of [[.313,.135],[.332,.12]]){
      cord(ivory,.004,[[-w,y,.104],[-.112,y,.104],[0,y,.105],[.112,y,.104],[w,y,.104]]);
    }
    loft(ivory,[[.333,.025,.006,-.109],[.383,.048,.013,-.099],[.425,.059,.019,-.082],[.458,.065,.027,-.061],
      [.469,.063,.049,-.018],[.483,.052,.052,0]],16,.78);
    for(const s of [-1,1]){
      loft(blue,[[.272,.011,.008,-.102,s*.007],[.333,.041,.016,-.102,s*.051],
        [.413,.06,.021,-.076,s*.091],[.45,.052,.047,-.026,s*.103],
        [.465,.05,.054,.002,s*.09],[.477,.029,.049,.008,s*.079]],14,.66);
      for(const edge of [.0,.016])cord(ivory,.0035,[
        [s*(.008+edge),.297,-.111],[s*(.079+edge),.37,-.111],
        [s*(.117+edge),.424,-.087],[s*(.134+edge),.455,-.02],
        [s*(.13+edge),.453,.048],[s*(.119+edge),.402,.098],[s*(.12+edge),.348,.104],[s*(.12+edge),edge?.313:.332,.104]]);
      loft(wine,[[.202,.016,.005,-.108,s*.042,red],[.226,.024,.009,-.114,s*.038],
        [.292,.023,.012,-.119,s*.019],[.347,.014,.011,-.125,s*.01]],8,.58);
      loft(red,[[.303,.005,.009,-.129,s*.057,wine],[.31,.021,.017,-.128,s*.047],
        [.339,.036,.021,-.129,s*.035],[.364,.016,.014,-.122,s*.056,rose]],10,.62);
      cord(wine,.003,[[s*.012,.336,-.15],[s*.04,.332,-.149],[s*.061,.332,-.144]]);
      // Shoulder harness with contrasting edges and a brass adjusting slide.
      cord(trim,.018,[[s*.128,.055,.112],[s*.137,.146,.0],[s*.117,.241,-.071],
        [s*.115,.377,-.106],[s*.117,.456,-.058],[s*.115,.463,.034],[s*.107,.417,.098],[s*.1,.303,.14]]);
      cord(leather,.012,[[s*.139,.152,0],[s*.122,.24,-.073],[s*.12,.376,-.116],
        [s*.121,.462,-.061],[s*.117,.472,.035],[s*.106,.414,.108],[s*.1,.306,.149]]);
      loft(brass,[[.216,.019,.017,-.067,s*.126],[.232,.019,.017,-.075,s*.124]],8,.42);
      cord(blue,.003,[[s*.051,.055,-.111],[s*.109,.085,-.079]]);
    }
    oval(wine,0,.333,-.136,.019,.021,.019);
    oval(brass,0,.335,-.155,.009,.009,.003);
    // Structured leather day bag, its gussets, piping, straps and buckles.
    cord(trim,.008,[[-.049,.305,.139],[-.036,.354,.131],[.036,.354,.131],[.049,.305,.139]]);
    loft(trim,[[.029,.112,.053,.154],[.041,.132,.065,.154],
      [.293,.132,.066,.153],[.314,.107,.049,.151]],20,.41);
    loft(leather,[[.043,.127,.038,.186,0,trim],[.056,.129,.043,.185],
      [.211,.13,.043,.186],[.255,.126,.039,.186]],20,.43);
    loft(cognac,[[.148,.101,.011,.229,0,trim],[.158,.123,.014,.231,0,leather],
      [.183,.135,.021,.226],[.274,.135,.051,.19],[.308,.132,.065,.164],
      [.32,.111,.055,.159,0,leather]],24,.47);
    cord(stitch,.0018,[[-.119,.253,.23],[-.12,.187,.237],[-.107,.171,.239],
      [0,.166,.246],[.107,.171,.239],[.12,.187,.237],[.119,.253,.23]]);
    for(const s of [-1,1]){
      loft(trim,[[.079,.009,.005,.23,s*.08],[.091,.015,.007,.232,s*.08],
        [.145,.015,.008,.233,s*.08],[.177,.015,.007,.245,s*.08],
        [.268,.015,.007,.24,s*.08],[.304,.015,.009,.222,s*.08],
        [.324,.015,.011,.167,s*.08]],10,.47);
      loft(brass,[[.12,.019,.008,.235,s*.08],[.149,.019,.009,.237,s*.08]],8,.44);
      loft(trim,[[.125,.011,.005,.241,s*.08],[.144,.011,.005,.244,s*.08]],8,.44);
      oval(brass,s*.08,.096,.241,.004,.004,.003,6);
    }
    loft(brass,[[.212,.029,.005,.245],[.233,.029,.005,.245]],8,.37);
    loft(trim,[[.216,.024,.004,.248],[.229,.024,.004,.248]],8,.37);
    for(const x of [-.012,0,.012])oval(stitch,x,.222,.253,.003,.003,.001,6);
  });
  const charm=part(body,'星形のバッグチャーム',(loft,oval,cord)=>{
    cord(brass,.002,[[0,0,0],[.01,-.03,.012],[.005,-.055,.012]]);
    oval(0x58bfbf,.006,-.049,.013,.008,.008,.007,8);
    loft(brass,[[-.102,.001,.003,.013,.006],[-.083,.011,.005,.013,.006],
      [-.077,.023,.005,.013,.006],[-.072,.01,.005,.013,.006],[-.056,.001,.003,.013,.006]],8);
    oval(ivory,.006,-.077,.018,.005,.005,.002,8);
  });
  charm.position.set(.122,.236,.221);

  const head=part(body,'横分け・ハーフアップ',(loft,oval,cord)=>{
    loft(skin,[[.002,.022,.033,-.056],[.017,.049,.064,-.036],
      [.045,.071,.082,-.023],[.075,.083,.092,-.016],[.109,.086,.098,-.009],
      [.158,.087,.098,-.006],[.198,.072,.079],[.223,.04,.05]],24);
    for(const s of [-1,1]){
      oval(skin,s*.083,.09,.001,.014,.023,.017);
      oval(ivory,s*.034,.104,-.099,.018,.012,.006);
      oval(0x3b252a,s*.034,.104,-.102,.011,.012,.004);
      oval(0x83523a,s*.034,.099,-.106,.007,.006,.002,8);
      oval(0x20141f,s*.034,.106,-.106,.006,.007,.002,8);
      oval(0xfffbec,s*.034-.003,.111,-.108,.003,.003,.002,8);
      cord(hair,.0025,[[s*.018,.112,-.106],[s*.035,.117,-.105],[s*.05,.114,-.098],[s*.056,.117,-.093]]);
      cord(hair,.002,[[s*.017,.13,-.106],[s*.036,.134,-.098],[s*.053,.131,-.088]]);
    }
    oval(0xeeb395,0,.078,-.107,.005,.008,.004);
    cord(0xa55850,.0016,[[-.016,.05,-.104],[0,.047,-.106],[.016,.05,-.104]]);
    // Layered bob, side locks and a swept fringe. The nape clears the collar.
    loft(hair,[[.002,.055,.031,.057],[.019,.082,.054,.052],[.076,.097,.071,.037],
      [.124,.101,.088,.023],[.152,.102,.106,.007],[.173,.099,.114,-.001],
      [.196,.09,.107,-.001,0,brown],[.22,.069,.081,-.002,-.002,brown],
      [.235,.041,.05,-.003,-.006],[.24,.015,.023,-.004,-.009]],28);
    for(const s of [-1,1]){
      loft(hair,[[-.035,.002,.005,.015,s*.072],[-.013,.016,.034,.022,s*.077],
        [.051,.023,.056,.013,s*.082],[.103,.022,.063,-.002,s*.082],
        [.16,.018,.058,-.012,s*.079],[.2,.008,.031,-.019,s*.069]],14);
      loft(hair,[[.007,.002,.003,-.07,s*.07],[.044,.009,.017,-.063,s*.077],
        [.126,.017,.031,-.062,s*.076],[.164,.025,.036,-.052,s*.069],
        [.201,.016,.023,-.044,s*.057,gloss]],12);
      cord(brown,.002,[[s*.076,.007,.044],[s*.094,.059,.055],[s*.1,.122,.015],
        [s*.086,.19,-.015],[s*.054,.219,-.044]]);
      for(let i=0;i<3;i++){
        const u=.26+.24*i;
        cord(i===1?gloss:brown,.0017,[[s*.055*u,.016,.099-.018*u],
          [s*.088*u,.081,.11-.031*u*u],[s*.085*u,.153,.114-.04*u*u],
          [s*.058*u,.218,.08-.023*u],[s*.027*u,.235,.043-.014*u]]);
      }
    }
    for(const [from,to,bottom,width] of [[-.03,-.074,.101,.02],[-.021,-.041,.128,.027],
      [-.026,.005,.124,.026],[-.02,.043,.126,.03],[-.01,.075,.108,.024]]){
      const h=x=>-.111+.032*(x/.08)**2;
      const mid=to*.7+from*.3;
      loft(hair,[[bottom,.001,.002,h(to),to],[bottom+.014,width*.69,.008,h(to),to],
        [.166,width,.014,h(mid),mid,brown],[.198,width,.012,-.099,from*.55+to*.45,brown],
        [.23,.01,.009,-.049,from]],10);
    }
    for(let i=0;i<2;i++)cord(brass,.0025,[[.079,.141+i*.01,-.081],[.095,.134+i*.01,-.049]]);
    // Tied ribbon silhouette is visible straight from the chase camera.
    for(const s of [-1,1]){
      loft(red,[[.049,.008,.005,.119,s*.054,wine],[.071,.018,.009,.122,s*.041],
        [.11,.013,.008,.119,s*.015]],8,.48);
      loft(red,[[.088,.007,.006,.119,s*.051,wine],[.096,.021,.01,.121,s*.041],
        [.117,.029,.013,.121,s*.033],[.14,.015,.012,.116,s*.05,rose],
        [.144,.005,.006,.114,s*.056]],10,.61);
      cord(wine,.0025,[[s*.01,.114,.131],[s*.036,.116,.135],[s*.051,.122,.134]]);
    }
    oval(wine,0,.114,.125,.018,.018,.017);
  });
  head.position.set(0,.513,-.011);
  const tail=part(head,'結び髪', (loft,oval,cord)=>{
    loft(hair,[[-.231,.009,.008,.048,-.014],[-.211,.029,.014,.055,-.012],
      [-.158,.046,.021,.049,-.005],[-.087,.046,.028,.033],
      [-.046,.033,.022,.022],[0,.012,.011,0]],16);
    for(const s of [-1,1]){
      loft(brown,[[-.207,.002,.004,.056,s*.03-.01],[-.155,.015,.01,.059,s*.027],
        [-.078,.014,.01,.047,s*.023],[-.03,.011,.01,.031,s*.013],
        [-.008,.008,.008,.012,s*.008]],10);
    }
    cord(gloss,.002,[[0,-.031,.04],[.01,-.08,.06],[.004,-.15,.07],[-.011,-.211,.068]]);
  });
  tail.position.set(0,.105,.12);

  const limbs=[-1,1].map(s=>{
    const arm=part(body,'制服・上袖',loft=>{
      loft(navy,[[-.296,.038,.044],[-.268,.047,.054],[-.226,.044,.049],
        [-.202,.049,.053],[-.065,.052,.061],[-.011,.054,.071],
        [.021,.047,.058,0,0,blue],[.039,.022,.037,0,-s*.012,blue]],12);
    });
    arm.position.set(s*.15,.399,0);
    const sleeve=part(arm,'二本線の袖口・手',(loft,oval)=>{
      loft(navy,[[-.231,.032,.034,0,0,blue],[-.225,.033,.035,0,0,blue],
        [-.223,.034,.036,0,0,ivory],[-.216,.035,.037,0,0,ivory],
        [-.214,.035,.037,0,0,blue],[-.205,.036,.038,0,0,blue],
        [-.203,.036,.038,0,0,ivory],[-.196,.037,.039,0,0,ivory],
        [-.194,.037,.04,0,0,blue],[-.18,.039,.041],[-.171,.045,.045],
        [-.055,.047,.051],[-.042,.045,.046],[.01,.046,.051]],12);
      loft(skin,[[-.368,.013,.023,-.007,-s*.008],[-.339,.023,.032,0,-s*.001],
        [-.278,.026,.039,-.004],[-.252,.021,.026],[-.218,.025,.027]],12);
      oval(skin,-s*.013,-.289,-.036,.011,.031,.015);
    });
    sleeve.position.y=-.264;
    // The opaque lining conceals the upper legs. Keep their IK anchors
    // without drawing hidden inner meshes through the fabric.
    const hip=new V();
    const calf=part(root,'厚手のタイツ・下',loft=>{
      loft(tights,[[-.392,.032,.034],[-.337,.032,.036],[-.295,.034,.038],
        [-.207,.044,.046,.005],[-.15,.05,.054,.01],[-.107,.052,.055,.009],
        [-.064,.048,.052,.002],[-.029,.047,.05],[.006,.05,.052],[.029,.037,.039]],16);
    });
    const shoe=part(root,'ペニーローファー',(loft,oval,cord)=>{
      loft(0x22191d,[[-.076,.041,.11,-.041],[-.072,.049,.121,-.044],
        [-.062,.05,.123,-.045],[-.058,.05,.123,-.045,0,leather]],18,.62);
      loft(trim,[[-.058,.05,.123,-.045],[-.037,.048,.119,-.043],
        [-.022,.046,.106,-.032],[-.009,.044,.079,-.009],
        [.014,.042,.055,.012],[.022,.039,.047,.014,0,leather]],16,.64);
      cord(leather,.003,[[-.04,-.032,-.083],[-.032,-.026,-.128],[0,-.029,-.144],
        [.032,-.026,-.128],[.04,-.032,-.083]]);
      cord(leather,.007,[[-.042,-.028,-.059],[0,-.005,-.075],[.042,-.028,-.059]]);
    });
    return {s,arm,sleeve,hip,calf,shoe};
  });

  // Knife pleats are real folds, including at the silhouette. The cloth follows
  // both knees independently instead of sawing through a rigid cone on a run.
  const pleats=18;
  const fold=[[0,.955,0x263149],[.06,.905,0x19243a],[.135,1,0x435678],
    [.32,1,0x4c5d7c],[.81,.99,0x485b79],[.89,.985,0x344563]];
  // [drop from hip, radius X, radius Z, stripe colour, stripe strength]
  const bands=[[-.081,.132,.097],[-.018,.148,.109],[.038,.157,.117],
    [.14,.17,.125],[.26,.19,.132],[.35,.201,.138],
    [.367,.204,.14],[.37,.204,.14,wine,.75],[.385,.207,.141,wine,.75],
    [.387,.207,.141],[.399,.209,.142],[.4,.209,.142,ivory,.65],
    [.405,.21,.142,ivory,.65],[.406,.21,.142],[.426,.213,.144],
    [.423,.202,.135,0x182235,1]];
  const count=pleats*fold.length;
  const cloth=new T.BufferGeometry(), clothColor=[], clothIndex=[], cuts=[];
  const tint=new T.Color(), stripe=new T.Color();
  for(let j=0;j<bands.length;j++)for(let i=0;i<count;i++){
    const [f,depth,hue]=fold[i%fold.length];
    const a=(Math.floor(i/fold.length)+f+.4)*tau/pleats;
    const [drop,rx,rz,ink,amount]=bands[j];
    const fall=Math.max(0,drop/.426);
    const x=Math.cos(a), z=Math.sin(a), u=depth+(1-depth)*.68*(1-fall);
    cuts.push([x*rx*u,z*rz*u,drop,fall,Math.max(-1,Math.min(1,x*1.85)),Math.sin(3*a)]);
    tint.setHex(hue);
    if(ink)tint.lerp(stripe.setHex(ink),amount*(i%fold.length===1?.33:1));
    clothColor.push(tint.r,tint.g,tint.b);
    if(j){
      const k=(j-1)*count, v=k+i, w=k+(i+1)%count;
      clothIndex.push(v,w+count,v+count,v,w,w+count);
    }
  }
  const end=(bands.length-1)*count;
  // Opaque lining closes the hem from below at every stride.
  for(let i=0;i<count;i++)clothIndex.push(cuts.length,end+i,end+(i+1)%count);
  clothColor.push(.007,.012,.021);
  const clothPos=new T.BufferAttribute(new Float32Array(clothColor.length),3);
  clothPos.setUsage(T.DynamicDrawUsage);
  cloth.setAttribute('position',clothPos);
  cloth.setAttribute('color',new T.Float32BufferAttribute(clothColor,3));
  cloth.setIndex(clothIndex);
  cloth.boundingSphere=new T.Sphere(new V(0,-.17,0),.62);
  const skirt=new T.Mesh(cloth,fabric);
  skirt.name='膝丈プリーツ・裏地付き';
  skirt.receiveShadow=true;
  root.add(skirt);
  function dress(hipX,hipY,sway){
    const l=limbs[0].calf.position, r=limbs[1].calf.position;
    const dl=hipY-l.y,dr=hipY-r.y;
    const rise=Math.max(0,upper-(dl+dr)*.5);
    skirt.position.set(hipX,hipY,0);
    for(let i=0;i<cuts.length;i++){
      const [x,d,drop,f,s,w]=cuts[i], fall=f*f;
      const y=drop-fall*(rise+.29*s*(dl-dr)+.006*w*sway);
      // Each knee can be at a different elevation. Follow its actual
      // distance below the hips and give the folds room to open on strides.
      const left=l.z*Math.max(0,Math.min(1,y/dl));
      const right=r.z*Math.max(0,Math.min(1,y/dr));
      const split=(right-left)*.5;
      clothPos.setXYZ(i,
        x+(.004*sway+.5*(l.x+r.x)-hipX)*fall, -y,
        d*(1+5.25*Math.abs(split))+(left+right)*.5+.47*s*split);
    }
    clothPos.setXYZ(cuts.length,0,-.402+rise,(l.z+r.z)*.5);
    clothPos.needsUpdate=true;
    cloth.computeVertexNormals();
  }

  // Soft contact shading, including inside the carriage. No extra shadow pass.
  const vertices=[],rgba=[],idx=[];
  const rings=[[0,.42],[.32,.33],[.65,.13],[1,0]];
  rings.forEach(([r,a],j)=>{
    for(let i=0;i<24;i++) {
      const t=i*tau/24;
      vertices.push(.316*r*Math.cos(t),.006,.268*r*Math.sin(t));
      rgba.push(.005,.009,.015,a);
      if (j) {
        const u=(j-1)*24+i,v=(j-1)*24+(i+1)%24;
        idx.push(u,v+24,u+24,u,v,v+24);
      }
    }
  });
  const shade=new T.BufferGeometry();
  shade.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shade.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  shade.setIndex(idx);
  const shadow=new T.Mesh(shade,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  root.add(shadow);

  // Analytic two-link leg IK: linear ground contact, curved return above it.
  // The sole stays level through stance. Rotation is compensated at heel/toe.
  const down=new V(0,-1,0), axis=new V(), bend=new V(), knee=new V(), delta=new V();
  const upper=.394, lower=.402;
  let phase=.25, gain=0, speed=0, forward=1, side=0, elapsed=0;
  let lastX=0,lastZ=0;
  function update({x,y,z,yaw,moving,dt,visible,sprinting=false,lift=0,localX=x,localZ=z}) {
    const step=Math.min(.1,Math.max(0,dt||0));
    // Stride in the ground/carriage frame; train travel and turns do not
    // count as steps. The world-coordinate defaults support the original API.
    const dx=localX-lastX, dz=localZ-lastZ, dist=Math.hypot(dx,dz);
    lastX=localX; lastZ=localZ;
    const walking=!!moving&&root.visible&&step>0;
    root.position.set(x,y+lift,z);
    root.rotation.y=yaw;
    root.visible=!!visible;
    if (!visible) { gain=speed=0; phase=.25; return; }
    // A short tuck in flight blends out before the soles meet the floor.
    // Keep the contact shadow on that floor even when the train is moving.
    const air=T.MathUtils.smoothstep(lift,0,.25);
    shadow.position.y=-lift;
    shadow.material.opacity=1-.55*air;
    elapsed+=step;
    const k=1-Math.exp(-step*16);
    if(walking) {
      const actual=dist/step;
      // Train travel in world space mustn't turn into an ultra-fast stride.
      const measured=actual>.05&&actual<6.5;
      const velocity=measured?actual:(sprinting?4.4:2.15);
      speed+=k*(velocity-speed);
      const f=measured?-(dx*Math.sin(yaw)+dz*Math.cos(yaw))/dist:1;
      const l=measured?(dx*Math.cos(yaw)-dz*Math.sin(yaw))/dist:0;
      forward+=k*(f-forward); side+=k*(l-side);
    }
    gain+=k*((walking?1:0)-gain);
    if(gain<.002) { gain=speed=0; phase=.25; }
    const run=T.MathUtils.smoothstep(speed,2.3,4.4);
    // At the game's 2.15 m/s normal pace there is always a planted shoe.
    // Only the 4.4 m/s sprint has a brief airborne phase.
    const hz=Math.min(2.2,Math.max(.74+speed*.24,.51*speed/.68));
    const stance=Math.min(.54,.68*hz/Math.max(.1,speed));
    const stride=gain*speed*stance/(2*hz);
    if (walking) phase=(phase+step*hz)%1;
    const swing=Math.cos(tau*(phase+.25-stance*.5))*gain;
    const sway=Math.sin(tau*(phase+.25-stance*.5))*gain;
    let hipY=.867-.059*swing*swing*forward*forward+.003*Math.sin(elapsed*2.2);
    const hipX=.012*sway;
    for(const {s,shoe} of limbs) {
      const p=(phase+(s>0?.5:0))%1;
      const lift=Math.max(0,(p-stance)/(1-stance));
      const travel=p<stance ? 2*p/stance-1 : Math.cos(pi*lift);
      const arc=Math.sin(pi*lift)**2*gain;
      const pitch=-.35*Math.sin(tau*lift)*arc*forward;
      const ankle=.076+(.077+.119*run)*arc+.070*air+Math.abs(Math.sin(pitch))*(pitch<0?.168:.077);
      shoe.rotation.set(pitch,-s*.07,0,'YXZ');
      shoe.position.set(s*.073-.045*side*travel*gain,ankle,stride*travel*forward+.085*air);
      const lateral=shoe.position.x-s*.067-hipX;
      hipY=Math.min(hipY,ankle+Math.sqrt((upper+lower-.002)**2-lateral*lateral-shoe.position.z**2));
    }
    body.position.set(hipX,hipY,0);
    body.rotation.set(-(.044+.092*run)*gain-.07*air,.081*swing*forward,.018*sway);
    head.rotation.set(-body.rotation.x*.7,-.065*swing*forward,-body.rotation.z*.7);
    tail.rotation.set(-.14*gain-.08*run-.06*swing+.015*Math.sin(elapsed*2),0,
      .13*sway+.022*Math.sin(elapsed*1.8));
    charm.rotation.z=.33*sway+.08*swing+.03*Math.sin(elapsed*2.3);
    for(const {s,arm,sleeve,hip,calf,shoe} of limbs) {
      arm.rotation.set(-.102+s*swing*forward*(.32+.17*run)-.28*air,0,s*(.047+.12*air));
      sleeve.rotation.x=.216+gain*(.118+.42*run)-s*swing*forward*.08+.48*air;
      hip.set(hipX+s*.067,hipY,0);
      axis.subVectors(shoe.position,hip);
      const d=axis.length(), along=(upper*upper-lower*lower+d*d)/(2*d);
      axis.multiplyScalar(1/d);
      bend.set(0,0,-1).addScaledVector(axis,axis.z).normalize();
      knee.copy(hip).addScaledVector(axis,along)
        .addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
      calf.position.copy(knee);
      calf.quaternion.setFromUnitVectors(down,delta.subVectors(shoe.position,knee).normalize());
    }
    dress(hipX,hipY,sway);
  }
  return {root,update};
}
