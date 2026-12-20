// Artistic day parts, not ephemeris data. Sky and water radiance is linear;
// light tints and the final atmospheric haze use sRGB hex values. Changing a
// time does not allocate a new sky, shadow, HDR atlas or WebGL program.
const PERIODS = {
  sunset: {
    name:'夕方', source:'西日', direction:[.83,.286,-.48], direct:[0xffbd78,6.1],
    hemi:[0xddeaff,0xffecdd,.53,1.87], fog:[0xe6cfb8,.0054], exposure:1.035,
    ibl:.55, probes:1, offset:[0,0], sky:{
      horizon:[1.16,.94,.80], halo:[2.36,1.13,.42], low:[.42,.68,1.06], high:[.079,.227,.56],
      haze:[1.44,.59,.11], darkCloud:[.41,.45,.56], litCloud:[.91,.64,.56],
      edge:[1.45,1.2,.95], rim:[2.75,1.47,.63], wisps:[.43,.36,.32],
      aureole:[1.,.53,.15], disc:[21.,16.,9.], ground:[.218,.204,.187]
    },
    water:{ deep:[.039,.123,.158], high:[.224,.356,.55], low:[.85,.696,.57],
      halo:[.63,.29,.07], glint:[1.,.65,.24], under:[.083,.135,.143] }
  },
  morning: {
    name:'朝', source:'朝日', direction:[-.88,.325,.36], direct:[0xffdfb7,5.4],
    hemi:[0xd2ecff,0xfce7d0,.74,1.95], fog:[0xd0e0e9,.0060], exposure:1.065,
    ibl:.51, probes:.93, offset:[11.4,-12.8], sky:{
      horizon:[.99,1.18,1.34], halo:[2.27,1.57,1.06], low:[.45,.77,1.15], high:[.099,.326,.657],
      haze:[.94,.68,.44], darkCloud:[.52,.64,.83], litCloud:[1.06,.87,.82],
      edge:[1.36,1.39,1.53], rim:[2.88,2.12,1.5], wisps:[.36,.42,.48],
      aureole:[1.,.76,.50], disc:[22.,19.,15.], ground:[.183,.22,.237]
    },
    water:{ deep:[.038,.152,.192], high:[.28,.47,.64], low:[.91,.89,.86],
      halo:[.47,.34,.26], glint:[1.,.82,.57], under:[.065,.144,.17] }
  },
  noon: {
    name:'昼', source:'日中の陽光', direction:[.24,.925,.29], direct:[0xfff5e6,4.35],
    hemi:[0xe2f3ff,0xfff3e3,.91,2.32], fog:[0xc3daeb,.00465], exposure:.975,
    ibl:.60, probes:1.07, offset:[-21.8,33.4], sky:{
      horizon:[1.12,1.50,1.79], halo:[1.71,1.89,2.24], low:[.283,.707,1.37], high:[.041,.21,.70],
      haze:[.67,.81,.95], darkCloud:[.45,.63,.84], litCloud:[.68,.83,1.1],
      edge:[2.15,2.18,2.2], rim:[3.8,3.72,3.55], wisps:[.47,.52,.60],
      aureole:[.99,.96,.85], disc:[27.,26.,24.], ground:[.243,.258,.256]
    },
    water:{ deep:[.023,.159,.225], high:[.17,.43,.74], low:[.7,1.,1.18],
      halo:[.36,.42,.49], glint:[1.,.96,.9], under:[.041,.10,.135] }
  },
  night: {
    name:'夜', source:'月明かり', direction:[-.866,.274,-.412], direct:[0x92bcff,.59],
    hemi:[0xabcfff,0x9ba6cd,.19,.27], fog:[0x304358,.00425], exposure:1.105,
    ibl:.041, probes:.19, offset:[-4.5,17.3], sky:{
      horizon:[.043,.059,.09], halo:[.071,.088,.112], low:[.009,.024,.066], high:[.0012,.004,.018],
      haze:[.013,.021,.04], darkCloud:[.007,.009,.022], litCloud:[.028,.041,.073],
      edge:[.024,.047,.081], rim:[.086,.125,.182], wisps:[.006,.008,.011],
      aureole:[.025,.041,.068], disc:[3.8,4.4,5.1], ground:[.008,.01,.019]
    },
    water:{ deep:[.002,.008,.019], high:[.009,.025,.06], low:[.047,.065,.115],
      halo:[.013,.025,.061], glint:[.17,.26,.44], under:[.002,.006,.012] }
  }
};

// Both skies use the same radiance function: the one seen from the camera and
// the reference capture for the reflection probes. No external images.
function makeSky(T, sunDirection, night) {
  // Two independent, periodic value-noise fields. Hardware interpolation keeps
  // the close-up cloud detail smooth; the mip chain filters the distant wisps.
  const size = 256;
  const data = new Uint8Array(size * size * 2);
  let seed = 0x357bea17;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const noise = new T.DataTexture(data, size, size, T.RGFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;

  const palette = {};
  for (const [key, color] of Object.entries(PERIODS.sunset.sky))
    palette[key] = { value:new T.Vector3(...color) };
  const material = new T.ShaderMaterial({
    name: 'Maihama / sky',
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    allowOverride: false,
    uniforms: { sunDir: { value: sunDirection }, field: { value: noise },
      night, cloudOffset:{value:new T.Vector2()}, cloudShift:{value:0}, skyGain:{value:1}, skyTint:{value:new T.Color(0xffffff)}, cloudGain:{value:1}, discGain:{value:1}, horizonTint:{value:new T.Color(0xffffff)},zenithTint:{value:new T.Color(0xffffff)}, ...palette },
    vertexShader: /* glsl */ `
      varying vec3 ray;
      void main() {
        ray = position;
        // Infinite distance. Only rotate with the eye, never translate.
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 ray;
      uniform vec3 sunDir;
      uniform sampler2D field;
      uniform vec2 cloudOffset;
      uniform float night, cloudShift, skyGain, cloudGain, discGain;
      uniform vec3 skyTint, horizonTint, zenithTint;
      uniform vec3 horizon, halo, low, high, haze, darkCloud, litCloud;
      uniform vec3 edge, rim, wisps, aureole, disc, ground;

      vec2 cell(vec2 p) {
        vec2 f = fract(p);
        f = f * f * (3. - 2. * f);
        return texture2D(field, (floor(p) + f + .5) / 256.).rg;
      }

      vec2 cloud(vec2 p) {
        const mat2 turn = mat2(1.74, 1.06, -1.06, 1.74);
        vec2 n = cell(p) * .514;
        p = turn * p;
        n += cell(p) * .258;
        p = turn * p;
        n += cell(p) * .130;
        p = turn * p;
        n += cell(p) * .065;
        return n + cell(turn * p) * .033;
      }

      void main() {
        vec3 d = normalize(ray);
        float h = max(0., d.y);
        float dist = length(d - sunDir);
        float toward = clamp(dot(d, sunDir), 0., 1.);
        float axial = toward * toward * toward;

        // Linear HDR radiance; the display path tone-maps it exactly once.
        vec3 clearSky = mix(low, high, 1. - exp(-2.9 * h));
        vec3 c = mix(mix(horizon, halo, axial)*horizonTint, clearSky*zenithTint, 1. - exp(-6.2 * h));
        c += haze * exp(-3.85 * dist);
        if (night > .5) {
          // Stereographic coordinates avoid a seam when looking straight up.
          // A small number of stable points can be seen above the urban haze.
          vec2 uv = d.xz * 105. / (1. + h);
          vec2 r = texture2D(field, (floor(uv)+.5)/256., -5.).rg;
          float point = length(fract(uv) - vec2(.5));
          float w = clamp(length(fwidth(uv))*.56, .035, .37);
          float star = smoothstep(.981, .998, r.g) * (1. - smoothstep(.0, .042+w, point));
          c += vec3(.53,.63,.8) * star * (.3+.7*r.r) * smoothstep(.115,.44,h) * min(1.,.095/w);
        }

        // Perspective projection onto a high cloud deck. A second density
        // sample toward the sun lights the upwind edges of the cloud banks.
        vec2 p = d.xz / (h + .105) * vec2(2.8, 4.4) + vec2(24.72, 61.42) + cloudOffset;
        vec2 density = cloud(p);
        vec2 ahead = cloud(p + sunDir.xz * .19);
        float lit = clamp(.54 + 3.25 * (density.r - ahead.r), 0., 1.);
        float cover = smoothstep(.51-cloudShift*.28, .713-cloudShift*.28, density.r + .20 * (density.g - .5));
        cover *= smoothstep(.016, .14, h) * (.96 - .51 * exp(-7. * dist));
        vec3 shade = mix(darkCloud, litCloud, axial);
        c = mix(c, mix(shade, mix(edge, rim, axial), lit)*cloudGain, cover);
        c += wisps * cloudGain * smoothstep(.63, .82, density.g)
          * smoothstep(.06, .4, h) * (1. - cover);

        // Broad atmospheric glow and a small bright disc, aligned with the
        // shadow-casting light. Direct sunlight is evaluated separately.
        c += aureole * (1. - cover * .62)
          * (2.6 * exp(-15. * dist) + 4.6 * exp(-54. * dist));
        c += disc * discGain * (1. - smoothstep(.004 + night*.004, .0075 + night*.004, dist));
        c = mix(ground, c, exp(29. * min(d.y, 0.)));
        gl_FragColor = vec4(c * skyTint * skyGain, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const sky = new T.Mesh(new T.BoxGeometry(2, 2, 2), material);
  sky.name = '夕方の空';
  sky.frustumCulled = false;
  // Draw after opaque surfaces so the expensive fragments can be discarded.
  sky.renderOrder = 10000;
  sky.raycast = () => {};
  return sky;
}

function shadeUnderRoof(scene) {
  const touched = new Set();
  function apply(mat) {
    if (!mat?.isMeshStandardMaterial || touched.has(mat)) return;
    touched.add(mat);
    const previous = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + ':maihamaRoof';
    mat.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', /* glsl */ `
        #include <aomap_fragment>
        // Sky fraction hidden by the roof, approximated as an infinite strip
        // in cross-section, fading out at both ends of the platform.
        vec3 pRoof = cameraPosition - vViewPosition * mat3(viewMatrix);
        float nyRoof = (geometryNormal * mat3(viewMatrix)).y;
        float axRoof = abs(pRoof.x);
        float dyRoof = 4.02 + .1014 * min(axRoof, 5.7) - pRoof.y;
        vec2 spanRoof = vec2(5.7 - axRoof, 5.7 + axRoof);
        vec2 angleRoof = spanRoof * inversesqrt(spanRoof * spanRoof + max(.09, dyRoof * dyRoof));
        float coverRoof = max(0., .5 * (angleRoof.x + angleRoof.y))
          * smoothstep(-.10, .10, dyRoof) * (1. - smoothstep(141., 147., abs(pRoof.z)));
        float lossRoof = coverRoof * (.27 + .145 * nyRoof);
        lossRoof += .13 * (1. - abs(nyRoof)) * (1. - smoothstep(.04, .44, abs(pRoof.y)))
          * (1. - smoothstep(4.8, 6., axRoof));
        lossRoof += .25 * smoothstep(.2, 2.8, -pRoof.y) * (1. - smoothstep(1.75, 2., axRoof));
        float aoRoof = clamp(1. - lossRoof, .44, 1.);
        reflectedLight.indirectDiffuse *= aoRoof;
        reflectedLight.indirectSpecular *= mix(1., aoRoof, .7 * roughnessFactor);
      `);
    };
    mat.needsUpdate = true;
  }
  scene.traverse(o => {
    if (o.isMesh) Array.isArray(o.material) ? o.material.forEach(apply) : apply(o.material);
  });
}


function reflectedGlass(material, clear, transmission, reflection) {
  // Transparent alpha blending also dims the reflected radiance. Compensate
  // for that, reduce the opaque paint-like diffuse term, and strengthen the
  // Fresnel effect at grazing angles without a separate transmission pass.
  material.onBeforeCompile = shader => {
    shader.uniforms.clearTrainGlass = clear;
    shader.uniforms.studioTransmission = transmission;
    shader.uniforms.studioReflection = reflection;
    shader.fragmentShader = 'uniform float clearTrainGlass, studioTransmission, studioReflection;\n' + shader.fragmentShader.replace('#include <aomap_fragment>', /* glsl */ `
      #include <aomap_fragment>
      float edgeGlass = 1. - clamp(dot(geometryNormal, geometryViewDir), 0., 1.);
      float grazingGlass = edgeGlass * edgeGlass * edgeGlass;
      reflectedLight.directDiffuse *= .22;
      reflectedLight.indirectDiffuse *= .32;
      reflectedLight.indirectSpecular *= mix(2.6, .80, grazingGlass);
      diffuseColor.a = mix(diffuseColor.a, .98, grazingGlass);
      reflectedLight.directSpecular *= studioReflection;
      reflectedLight.indirectSpecular *= studioReflection;
      if (clearTrainGlass > .5) {
        reflectedLight.directSpecular = vec3(0.);
        reflectedLight.indirectSpecular = vec3(0.);
        diffuseColor.a = .055;
      }
      diffuseColor.a = clamp(diffuseColor.a-studioTransmission, .003, .999);
    `);
  };
}

export function buildLighting(THREE, scene, renderer) {
  const T = THREE;
  const direction = new T.Vector3(.83, .286, -.48).normalize();
  const night = {value:0};
  const sky = makeSky(T, direction, night);
  let period = PERIODS.sunset, baseExposure = period.exposure, settings=null, clock=0, currentPeriod=null;
  const sun = new T.DirectionalLight(0xffbd78, 6.1);
  const bounce = new T.HemisphereLight(0xddeaff, 0xffecdd, .53);
  sun.name = '西日';
  bounce.name = '空と床の拡散光補助';
  scene.add(sun, sun.target, bounce);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  scene.fog = new T.FogExp2(0xe6cfb8, .0054);
  shadeUnderRoof(scene);

  // Align the long dimension of the shadow map to the projected track axis.
  // This gives finer detail across a narrow, 292 m platform than a square map.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  const shadow = sun.shadow;
  const sc = shadow.camera;
  sc.up.set(-direction.y, direction.x, 0).normalize();
  Object.assign(sc, { left: -60, right: 60, top: 10.5, bottom: -10.5, near: 1, far: 198 });
  sc.updateProjectionMatrix();
  shadow.autoUpdate = false;
  shadow.intensity = .97;
  shadow.bias = -.000055;
  let step = 0, center = NaN, low = null;

  function moveShadow(z) {
    const next = Math.round(Math.max(-124, Math.min(124, z)) / step) * step;
    if (next === center) return;
    center = next;
    sun.target.position.set(0, 1.8, center);
    sun.position.copy(sun.target.position).addScaledVector(direction, 94);
    shadow.needsUpdate = true;
  }

  function setQuality(reduced, rotate = false) {
    if (low === !!reduced && !rotate) return;
    low = !!reduced;
    const w = Math.min(renderer.capabilities.maxTextureSize, low ? 1536 : 3072);
    shadow.mapSize.set(w, low ? 384 : 768);
    shadow.radius = (low ? .82 : 1.12)*(settings?.softness??1);
    shadow.normalBias = (low ? .034 : .021)*(settings?.shadowBias??1);
    // Move the shadow camera in whole texels, approximately every five metres.
    // Direction and light-space vertical coordinate are invariant along Z.
    sc.up.set(-direction.y, direction.x, 0).normalize();
    const texel = (sc.right - sc.left) / (w * Math.max(.035,Math.hypot(direction.x, direction.y)));
    step = Math.max(1, Math.round(5 / texel)) * texel;
    const previous = Number.isFinite(center) ? center : 0;
    center = NaN;
    moveShadow(previous);
  }
  setQuality(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);

  // The half-float capture is in scene-linear colour. Keep the display sky at
  // full resolution and generate only the roughness-filtered illuminant here.
  let skyMap = null;
  const probes = [];
  const hasHDR = renderer.extensions.has('EXT_color_buffer_float') ||
                 renderer.extensions.has('EXT_color_buffer_half_float');
  if (hasHDR) {
    const generator = new T.PMREMGenerator(renderer);
    const dome = new T.Scene();
    dome.add(sky);
    skyMap = generator.fromScene(dome, 0, .1, 10);
    generator.dispose();
    scene.environment = skyMap.texture;
    scene.environmentIntensity = .55;
  } else {
    // Low-end WebGL 2 still gets the visible sky, daylight and moving shadows.
    bounce.intensity = 1.87;
  }
  scene.add(sky);

  // Live cube captures are used for windows only. The station probe is
  // retained for steel, so bodywork and reflections have independent costs.
  const localProbes = [];
  const clearGlass = {value:0}, transmission={value:0}, reflection={value:1};
  const lampGain={value:1}, waterGain={value:1}, waterReflection={value:1}, waterGlint={value:1}, waterTint={value:new T.Color(0xffffff)};
  const tint=new T.Color();
  function refreshStudio(){
    if(!settings)return;
    const v=settings, u=sky.material.uniforms;
    u.cloudShift.value=v.cloud;u.skyGain.value=v.sky;u.skyTint.value.set(v.skyColor);
    u.horizonTint.value.set(v.horizonTint);u.zenithTint.value.set(v.zenithTint);u.cloudGain.value=v.cloudLight;u.discGain.value=v.sunDisc;
    sun.intensity=period.direct[1]*v.sun;
    sun.color.setHex(period.direct[0]).multiply(tint.set(v.sunTint));
    bounce.color.setHex(period.hemi[0]).multiply(tint.set(v.skyTint));
    bounce.groundColor.setHex(period.hemi[1]).multiply(tint.set(v.groundTint));
    bounce.intensity=period.hemi[hasHDR?2:3]*v.bounce;
    scene.fog.density=period.fog[1]*v.fog;
    scene.fog.color.setHex(period.fog[0]).multiply(tint.set(v.fogTint));
    scene.environmentIntensity=period.ibl*v.ibl;
    shadow.intensity=v.shadow;shadow.normalBias=(low?.034:.021)*v.shadowBias;shadow.radius=(low?.82:1.12)*v.softness;
    lampGain.value=v.lamps;waterGain.value=v.waterRough;waterReflection.value=v.waterReflection;waterGlint.value=v.waterGlint;waterTint.value.set(v.waterTint);
    transmission.value=v.glass;reflection.value=v.reflection;
    for(const {material,intensity} of localProbes)material.envMapIntensity=intensity*period.probes*v.ibl;
  }
  function setStudio(v,id){
    const directionChanged=!settings||v.azimuth!==settings.azimuth||v.elevation!==settings.elevation;
    settings=v;
    if(currentPeriod!==id||directionChanged)setTimeOfDay(id);
    else refreshStudio();
  }
  const canCapture=hasHDR && typeof renderer.getRenderTarget==='function';
  let captureNow=-Infinity, activeProbe=null;
  const probePosition=new T.Vector3();
  function liveTarget(size){
    return new T.WebGLCubeRenderTarget(size,{
      type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter
    });
  }
  const water = {};
  for (const [k,v] of Object.entries(PERIODS.sunset.water))
    water['water_'+k] = {value:new T.Vector3(...v)};
  const wired = new WeakSet();
  function prepareMaterial(mat) {
    if (!mat || wired.has(mat)) return;
    wired.add(mat);
    if(mat.isShaderMaterial && /旧江戸川|荒川河口/.test(mat.name)){
      Object.assign(mat.uniforms,{studioWaterGain:waterGain,studioWaterReflection:waterReflection,studioWaterGlint:waterGlint,studioWaterTint:waterTint});
      mat.fragmentShader='uniform float studioWaterGain,studioWaterReflection,studioWaterGlint;\nuniform vec3 studioWaterTint;\n'+
        mat.fragmentShader
          .replace(/(vec2 slope=[^;]+);/,'$1*studioWaterGain;')
          .replace(/(vec3 col=mix\([^;]+,)(\.[0-9]+\+\.[0-9]+\*(?:edge|fresnel))\);/,'$1clamp(($2)*studioWaterReflection,0.,1.));')
          .replace(/(col\+=)([^;]+);/,'$1($2)*studioWaterGlint;')
          .replace('vec4(col,1.)','vec4(col*studioWaterTint,1.)');
      if(mat.name.includes('荒川河口')){mat.needsUpdate=true;return;}
      // The route is built after the station. Keep the original animated wave
      // field, bridge mask and Fresnel amount; supply this sky's light vector.
      Object.assign(mat.uniforms, water, {water_sun:{value:direction}});
      mat.fragmentShader = `uniform vec3 water_sun, water_deep, water_high, water_low,
        water_halo, water_glint, water_under;\n` + mat.fragmentShader
        .replace('normalize(vec3(.83,.286,-.48))','water_sun')
        .replace('vec3(.039,.123,.158)','water_deep')
        .replace('vec3(.224,.356,.55)','water_high')
        .replace('vec3(.85,.696,.57)','water_low')
        .replace('vec3(.63,.29,.07)','water_halo')
        .replace('vec3(1.,.65,.24)','water_glint')
        .replace('vec3(.083,.135,.143)','water_under');
      mat.needsUpdate = true;
      return;
    }
    if (!mat.isMeshStandardMaterial && !mat.isMeshLambertMaterial) return;
    const cabin = mat.name === 'train:interior';
    const route = mat.name === '沿線 / 街区・堤防';
    const facade = mat.name === '金属 / satin' || route;
    const train = mat.name.startsWith('train:');
    if (mat.transparent) return;
    const previous = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + ':platform-light:' + [cabin,train,route,facade].join();
    mat.onBeforeCompile = function(shader, renderer) {
      previous.call(this, shader, renderer);
      shader.uniforms.platformNight = night;
      shader.uniforms.studioLamps=lampGain;
      shader.fragmentShader = 'uniform float platformNight, studioLamps;\n' + shader.fragmentShader.replace(
        '#include <aomap_fragment>', /* glsl */ `
        #include <aomap_fragment>
        ${mat.name==='灯具'||mat.name==='照明付案内板'||mat.name.startsWith('train:lamp')?'totalEmissiveRadiance *= studioLamps;':''}
        if (platformNight > .5) {
          vec3 posL = cameraPosition - vViewPosition * mat3(viewMatrix);
          vec3 normL = normal * mat3(viewMatrix);
          float axL = abs(posL.x);
          ${cabin ? `
          // The ceiling strips travel with the car rather than fading out on
          // the bridge. Keep the upholstery, straps and notices distinguishable.
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.61,.59,.53) *
            (.80 + .13*normL.y + .12*smoothstep(.0,1.95,posL.y)) * studioLamps;
          ` : route ? `
          totalEmissiveRadiance *= .13;
          // Lit rim and cabins of the distant observation wheel.
          if (abs(posL.x+141.) < 21. && abs(posL.z+928.) < 22.) {
            vec2 wheel = vec2(dot(posL.xz+vec2(141.,928.),vec2(.68,-.733)),posL.y-16.2);
            float litRim = smoothstep(22.8,24.7,length(wheel));
            totalEmissiveRadiance += mix(vec3(.12,.51,1.),vec3(1.,.27,.23),
              .5+.5*sin(4.*atan(wheel.y,wheel.x))) * litRim * 2.2;
          }
          ` : `
          // Soft illumination from the existing two continuous lamp rows at
          // ±4.16 m. No hundreds of point lights or camera-following spot.
          float zone = (1.-smoothstep(143.,148.,abs(posL.z)))
            * (1.-smoothstep(6.4,9.6,axL)) * (1.-smoothstep(4.09,4.43,posL.y));
          vec2 lamp = vec2(4.16-axL,4.006-posL.y);
          float dotLamp = dot(vec2(sign(posL.x)*normL.x,normL.y), lamp) *
            inversesqrt(dot(lamp,lamp)+.4);
          float falloff = 1. / (1.+.119*lamp.x*lamp.x+.066*lamp.y*lamp.y);
          float beam = zone * (.093 + falloff * (.26+.88*max(dotLamp,0.)));
          ${train ? `
            // A subdued glow just inside the door reveals and carriage ends.
            beam += .22 * (1.-smoothstep(1.34,1.49,abs(axL-7.15)))
              * smoothstep(-.2,.27,posL.y) * (1.-smoothstep(2.27,2.58,posL.y));
          ` : ''}
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.98,1.,.925) * beam * studioLamps;
          `}
          ${facade ? `
          // Break distant ribbon windows into uneven occupied and dark rooms.
          if (axL > 26. && abs(normL.y)<.5 && posL.y > -10.) {
            vec3 glassA = ${route ? 'vec3(.0865,.1144,.117)' : 'vec3(.0976,.1274,.1329)'};
            vec3 glassB = ${route ? 'vec3(.1046,.1441,.162)' : 'vec3(.1221,.1559,.15)'};
            if (min(distance(diffuseColor.rgb,glassA),distance(diffuseColor.rgb,glassB))<.004) {
              float along = abs(normL.x)>.65 ? posL.z : posL.x;
              vec3 room = floor(posL/vec3(2.85,2.96,2.85));
              float kind = fract(sin(dot(room,vec3(15.184,7.19,23.537)))*939.97);
              totalEmissiveRadiance += step(.46,kind) * step(.11,fract(along/2.85)) *
                mix(vec3(.89,.60,.27),vec3(.4,.65,.85),step(.84,kind)) * (.23+.92*kind);
            }
          }
          ` : ''}
        }
        `);
    };
    mat.needsUpdate = true;
  }
  function prepareMesh(o) {
    if (o.isMesh) Array.isArray(o.material) ? o.material.forEach(prepareMaterial) : prepareMaterial(o.material);
  }
  scene.traverse(prepareMesh);

  function setTimeOfDay(id) {
    if (!Object.hasOwn(PERIODS,id)) return false;
    const changed=currentPeriod!==id;
    currentPeriod=id;period = PERIODS[id];
    night.value = id === 'night' ? 1 : 0;
    const u = sky.material.uniforms;
    for (const [k,v] of Object.entries(period.sky)) u[k].value.set(...v);
    for (const [k,v] of Object.entries(period.water)) water['water_'+k].value.set(...v);
    u.cloudOffset.value.set(...period.offset);
    sky.name = period.name+'の空';
    sun.name = period.source;
    direction.set(...period.direction).normalize();
    if(settings&&(settings.azimuth||settings.elevation)){
      const az=Math.atan2(direction.x,direction.z)+settings.azimuth*Math.PI/180;
      const el=T.MathUtils.clamp(Math.asin(direction.y)+settings.elevation*Math.PI/180,.035,1.55);
      direction.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    }
    sun.color.setHex(period.direct[0]);
    sun.intensity = period.direct[1];
    bounce.color.setHex(period.hemi[0]);
    bounce.groundColor.setHex(period.hemi[1]);
    bounce.intensity = period.hemi[hasHDR ? 2 : 3];
    scene.fog.color.setHex(period.fog[0]);
    scene.fog.density = period.fog[1];
    scene.environmentIntensity = period.ibl;
    scene.environmentRotation.y = Math.atan2(direction.x,direction.z) - Math.atan2(.83,-.48);
    for (const {material,intensity} of localProbes)
      material.envMapIntensity = intensity * period.probes;
    renderer.toneMappingExposure = baseExposure = period.exposure;
    setQuality(low, true);
    if(changed)scene.traverse(prepareMesh);
    refreshStudio();
    return true;
  }

  // Call once, after adding the real static station and before adding trains.
  // Each side gets its own reflected roof, beams, platform, sky and ground.
  // Freeze the sun map during the six face renders; all geometry is static.
  function bakePlatform() {
    if (!skyMap || probes.length) return;
    const generator = new T.PMREMGenerator(renderer);
    moveShadow(8);
    shadow.needsUpdate = true;
    try {
      for (const x of [-5.76, 5.76]) {
        const position = new T.Vector3(x, 1.56, 8.05);
        probes.push(generator.fromScene(scene, 0, .09, 85, { position }));
      }
    } finally {
      generator.dispose();
      shadow.needsUpdate = true;
    }
  }

  const trainRoots = [];
  function bindTrain(group) {
    if (!group || trainRoots.some(t => t.group === group)) return;
    const train={group,z:NaN,open:NaN,nearby:false,glass:[],passive:[],target:null,eye:null,
      captureZ:NaN,captureAt:-Infinity,capturePeriod:null,captureSize:0};
    trainRoots.push(train);
    const index = group.position.x > 0 ? 1 : 0;
    const probe = probes[index];
    const remap = new Map();
    function localMaterial(mat) {
      if(mat?.isMeshBasicMaterial && /train:(cabGlass|windshield)$/.test(mat.name)){
        if(!remap.has(mat)){
          const local=mat.clone();
          train.passive.push({material:local,opacity:local.opacity});remap.set(mat,local);
        }
        return remap.get(mat);
      }
      if (!mat?.isMeshStandardMaterial || mat.envMap) return mat;
      const glazing = /glass|windshield/i.test(mat.name);
      if (!(glazing || (probe && (mat.metalness >= .34 || mat.roughness <= .25 ||
          /steel/.test(mat.name))))) return mat;
      if (!remap.has(mat)) {
        const local = mat.clone();
        if (!glazing) local.envMap = probe.texture;
        local.envMapIntensity = glazing ? (mat.name.includes('windshield') ? 1.12 : 1.70) : .82;
        localProbes.push({material:local,intensity:local.envMapIntensity});
        local.envMapIntensity *= period.probes;
        if (glazing) {reflectedGlass(local,clearGlass,transmission,reflection);train.glass.push(local);}
        remap.set(mat, local);
      }
      return remap.get(mat);
    }
    group.traverse(obj => {
      if (obj.isMesh) obj.material = Array.isArray(obj.material)
        ? obj.material.map(localMaterial) : localMaterial(obj.material);
    });
    group.traverse(prepareMesh);
  }

  function setClearTrainGlass(clear){
    const changed=clearGlass.value!==Number(clear);
    clearGlass.value=clear?1:0;
    for(const train of trainRoots)for(const {material,opacity} of train.passive)
      material.opacity=T.MathUtils.clamp((clear?.025:opacity)-(settings?.glass??0),.002,.98);
    if(!clear&&changed)for(const train of trainRoots)train.captureAt=-Infinity;
  }

  function updateTrainReflections(camera, now, tunnelMix=0){
    if(!canCapture || clearGlass.value || reflection.value===0) return;
    // Refresh immediately on entry to or exit from the tunnel.
    const size=low?32:64,zone=tunnelMix>.38;
    function captureState(train){
      const p=train.group.position,half=(train.group.userData.cars||8)*10-1.4;
      const distance=Math.hypot(camera.position.x-p.x,Math.max(0,Math.abs(camera.position.z-p.z)-half));
      const z=T.MathUtils.clamp(camera.position.z,p.z-half,p.z+half);
      const refresh=!train.target||train.captureSize!==size||train.capturePeriod!==period||
        train.captureTunnel!==zone;
      const elapsed=now-train.captureAt;
      return {train,distance,z,refresh,elapsed};
    }
    const jobs=trainRoots.filter(t=>t.group.visible&&t.glass.length).map(captureState)
      .filter(j=>j.distance<=48);
    const nearest=jobs.reduce((a,j)=>!a||j.distance<a.distance?j:a,null);
    if(now-captureNow<(low?330:175)&&!(nearest?.refresh&&
      (nearest.train.captureTunnel!==zone||!activeProbe)))return;
    const job=jobs.filter(j=>{
      if(j!==nearest && (low||j.distance>24))return false;
      return j.refresh || j.elapsed>=850 || Math.abs(j.z-j.train.captureZ)>=(low?6:3);
    }).sort((a,b)=>Number(b.refresh)-Number(a.refresh)||b.elapsed-a.elapsed||a.distance-b.distance)[0];
    if(!job)return;
    const {train,z}=job,{group}=train;
    if(train.captureSize!==size){
      train.target?.dispose();
      train.target=liveTarget(size);
      train.eye=new T.CubeCamera(.20,low?95:145,train.target);
      train.captureSize=size;
    }
    probePosition.set(group.position.x,1.62,z);
    train.eye.position.copy(probePosition);
    // Hide own geometry so the camera sees the surroundings, not the cabin,
    // and so no visible window can sample the render target being updated.
    const visibility=group.visible,shadowEnabled=renderer.shadowMap.enabled;
    group.visible=false;renderer.shadowMap.enabled=false;
    try {train.eye.update(renderer,scene);}
    finally {group.visible=visibility;renderer.shadowMap.enabled=shadowEnabled;}
    for(const mat of train.glass)if(mat.envMap!==train.target.texture){
      mat.envMap=train.target.texture;mat.needsUpdate=true;
    }
    activeProbe=train;captureNow=train.captureAt=now;
    train.captureZ=z;train.capturePeriod=period;train.captureTunnel=zone;
  }

  const gaze = new T.Vector3();
  function update(camera, moving = true, dt=0) {
    const u=sky.material.uniforms;
    if(settings?.wind && moving)clock=(clock+dt*settings.wind*.0192)%256;
    if(!settings?.wind)clock=0;
    u.cloudOffset.value.set(period.offset[0]+clock,period.offset[1]);

    camera.getWorldDirection(gaze);
    moveShadow(camera.position.z + gaze.z * 21);
    // Refresh only while a train intersects (or just left) the shadow box.
    // This also covers door movements and jumps while the timetable is paused.
    for (const train of trainRoots) {
      const { group } = train;
      const extent = 10 * (group.userData.cars || 10) + 80;
      const nearby = group.visible && Math.abs(group.position.z - center) <= extent;
      if (nearby !== train.nearby || (nearby &&
          (group.position.z !== train.z || group.userData.open !== train.open))) {
        shadow.needsUpdate = true;
        train.z = group.position.z;
        train.open = group.userData.open;
        train.nearby = nearby;
      }
    }
    if (moving && trainRoots.length === 0) shadow.needsUpdate = true;

    // Restrained view-dependent metering, not a framebuffer readback. Looking
    // into the sun or above the eaves reduces exposure by less than 1/4 stop.
    const backlight = Math.pow(Math.max(0, gaze.dot(direction)), 6);
    const upward = T.MathUtils.smoothstep(gaze.y, -.05, .72);
    renderer.toneMappingExposure = baseExposure = Math.max(.04,period.exposure*(settings?.exposure??1) -
      (settings?.meter??1) * (night.value ? .2 : 1) * (.085 * backlight + .065 * upward));
  }

  function dispose() {
    if (scene.environment === skyMap?.texture) scene.environment = null;
    scene.remove(sky, sun, sun.target, bounce);
    sky.geometry.dispose();
    sky.material.uniforms.field.value.dispose();
    sky.material.dispose();
    sun.dispose();
    skyMap?.dispose();
    for (const probe of probes) probe.dispose();
    for (const train of trainRoots) train.target?.dispose();
  }

  return { update, setTimeOfDay, get baseExposure(){return baseExposure;},
    setStudio, setQuality, bakePlatform, bindTrain, setClearTrainGlass, updateTrainReflections, dispose };
}
