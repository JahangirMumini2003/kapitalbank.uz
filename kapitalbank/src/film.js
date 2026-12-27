import * as THREE from 'three';
const TX = Object.fromEntries(['atm','c_gold','c_gray','c_inf','c_white','home','idle','loan','pay','sup','tr'].map(n => [n, `assets/tex/${n}.webp`]));
const K = .4133;                                   // наклон полос знака: tan 22.45°
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (6 * t - 15) + 10);
const seg = (u, a, b) => ease(clamp((u - a) / (b - a)));
function mix(a, b, t) {
  if (typeof a === 'number') return lerp(a, b, t);
  if (a.isColor) return a.clone().lerp(b, t);
  return a.map((v, i) => mix(v, b[i], t));
}
function tr(u, keys) {                            // дорожка: [[u, значение], ...]
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i];
    return mix(x, y, ease((u - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}

export function createFilm(canvas, opt = {}) {
  const lite = !!opt.lite;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), world = new THREE.Group();
  scene.add(world);
  scene.fog = new THREE.Fog(0, 10, 40);
  const cam = new THREE.PerspectiveCamera(28, 1, .3, 160);

  // --- студийный свет: тёмная комната с софтбоксами
  {
    const s = new THREE.Scene(); s.background = C('#0b0b0c');
    const box = (w, h, p, i, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    box(9, 3, [0, 9, 2], 9); box(2.2, 11, [-9, 2, 3], 7); box(1.2, 11, [8, 3, 5], 10); box(7, 2, [3, 5, 9], 3); box(14, 1, [0, 1, -10], 4); box(20, 20, [0, -9, 0], .05);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, .015).texture; pm.dispose();
  }
  const ENV = scene.environment;
  const key = new THREE.DirectionalLight('#fff', 2);
  key.position.set(4.5, 9, 6); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 30 });
  const rim = new THREE.DirectionalLight('#FFD400', 0); rim.position.set(-3, 5, -9);
  const fill = new THREE.HemisphereLight('#ffffff', '#8a8a86', .3);
  world.add(key, key.target, rim, fill);
  const clip = [new THREE.Plane(V(0, 1, 0), .001)];

  // --- геометрия
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const body = (w, h, r, d, b) => { const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 20 }); g.translate(0, 0, -d / 2 + b); return g; };
  const face = (w, h, r) => { const g = new THREE.ShapeGeometry(rr(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
  const loader = new THREE.TextureLoader(), waits = [];
  const tex = n => { let ok; waits.push(new Promise(r => ok = r)); const t = loader.load(TX[n], () => ok(), undefined, () => ok()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  // --- телефон
  const phone = new THREE.Group(), PW = 1.52, PH = 3.18; world.add(phone);
  const shell = new THREE.Mesh(body(PW, PH, .24, .17, .035), new THREE.MeshPhysicalMaterial({ color: '#4a4a4c', metalness: 1, roughness: .24, envMap: ENV, envMapIntensity: 1.1, clippingPlanes: clip })); shell.castShadow = true; phone.add(shell);
  const glassB = new THREE.Mesh(face(PW - .05, PH - .05, .215), new THREE.MeshBasicMaterial({ color: '#000', clippingPlanes: clip })); glassB.position.z = .0885; phone.add(glassB);
  const scr = {}; ['home', 'idle', 'pay', 'sup', 'atm', 'tr', 'loan'].forEach((n, i) => { const m = new THREE.Mesh(face(PW - .1, PH - .1, .19), new THREE.MeshBasicMaterial({ map: tex(n), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -4 * (i + 1), clippingPlanes: clip })); m.position.z = .0915 + i * .0012; m.renderOrder = i + 1; scr[n] = m; phone.add(m); });
  const gl = new THREE.Mesh(face(PW - .05, PH - .05, .215), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .06, metalness: 0, envMap: ENV, envMapIntensity: .07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: clip })); gl.position.z = .102; gl.renderOrder = 9; phone.add(gl);
  const back = new THREE.Mesh(face(PW - .06, PH - .06, .21), new THREE.MeshPhysicalMaterial({ color: '#0c0c0d', roughness: .4, clearcoat: 1, clearcoatRoughness: .2, envMap: ENV, envMapIntensity: .4, clippingPlanes: clip })); back.rotation.y = Math.PI; back.position.z = -.0885; phone.add(back);
  for (const y of [1.18, .62]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .06, 48), new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: .1, metalness: .2, envMap: ENV, envMapIntensity: .5, clippingPlanes: clip })); l.rotation.x = Math.PI / 2; l.position.set(.42, y, -.1); phone.add(l); }

  // --- знак банка: точные контуры из логотипа
  const ST = [[[16.5966, 0], [7.50352, 22], [12.8334, 22], [21.927, 0]], [[9.16662, 0], [.0729, 22], [5.4022, 22], [14.4953, 0]], [[7.06408, 0], [0, 0], [0, 17.0915]], [[14.9347, 22], [22, 22], [22, 4.90791]]];
  const S = .5, mp = ([x, y]) => new THREE.Vector2((x - 11) * S, (22 - y) * S);
  const poly = (pts, H = false) => { const s = H ? new THREE.Path() : new THREE.Shape(); pts.map(mp).forEach((q, i) => i ? s.lineTo(q.x, q.y) : s.moveTo(q.x, q.y)); s.closePath(); return s; };
  // знак на спинке телефона
  const bm = new THREE.Group(); ST.forEach(p => { const m = new THREE.Mesh(new THREE.ShapeGeometry(poly(p)), new THREE.MeshPhysicalMaterial({ color: '#FFD400', metalness: .7, roughness: .3, clippingPlanes: clip })); bm.add(m); }); bm.scale.setScalar(.045); bm.rotation.y = Math.PI; bm.position.set(0, -.45, -.0935); phone.add(bm);

  // --- портал: каменная стена, прорези по контуру знака, за ними свет
  const portal = new THREE.Group(); portal.position.z = -7; world.add(portal);
  const wall = new THREE.Shape(); wall.moveTo(-40, 0); wall.lineTo(40, 0); wall.lineTo(40, 26); wall.lineTo(-40, 26); wall.closePath();
  // прорези чуть приподняты над полом
  const LIFT = .02; ST.forEach(p => { const h = new THREE.Path(); p.map(mp).forEach((q, i) => i ? h.lineTo(q.x, q.y + LIFT) : h.moveTo(q.x, q.y + LIFT)); h.closePath(); wall.holes.push(h); });
  const TH = 1.5;
  const front = new THREE.Mesh(new THREE.ShapeGeometry(wall), new THREE.MeshStandardMaterial({ color: '#292826', roughness: .7, metalness: .0, clippingPlanes: clip })); front.receiveShadow = true; portal.add(front);
  const jambMat = new THREE.ShaderMaterial({ side: 2, toneMapped: false, clipping: true, clippingPlanes: clip, uniforms: { uI: { value: 1 } }, vertexShader: 'varying float vz; varying vec3 vp;\n#include <clipping_planes_pars_vertex>\nvoid main(){ vz=position.z; vp=position; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: 'uniform float uI; varying float vz; varying vec3 vp;\n#include <clipping_planes_pars_fragment>\nvoid main(){\n#include <clipping_planes_fragment>\n float k=clamp(1.+vz/' + TH.toFixed(1) + ',0.,1.); vec3 c=mix(vec3(.85,.42,.0),vec3(.10,.05,.0),pow(k,.55)); c*=1.+.35*(1.-smoothstep(0.,5.,vp.y)); gl_FragColor=vec4(c*uI,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  ST.forEach(p => { const pts = p.map(mp), pos = [], ix = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], o = pos.length / 3; pos.push(a.x, a.y + LIFT, 0, b.x, b.y + LIFT, 0, b.x, b.y + LIFT, -TH, a.x, a.y + LIFT, -TH); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); portal.add(new THREE.Mesh(g, jambMat)); });
  const lampMat = new THREE.ShaderMaterial({ toneMapped: false, clipping: true, clippingPlanes: clip, uniforms: { uI: { value: 1 }, uW: { value: 0 } }, vertexShader: 'varying vec3 vp;\n#include <clipping_planes_pars_vertex>\nvoid main(){ vp=position; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: 'uniform float uI,uW; varying vec3 vp;\n#include <clipping_planes_pars_fragment>\nvoid main(){\n#include <clipping_planes_fragment>\n float r=length(vec2(vp.x*.8,vp.y+2.5)); float h=exp(-r*r*.045); vec3 c=mix(vec3(.60,.29,.0),vec3(1.0,.62,.0),smoothstep(0.,.7,h)); c=mix(c,vec3(1.,.84,.22),pow(h,4.)*.8); c=mix(c,vec3(1.,.658,.0),uW); gl_FragColor=vec4(c*uI,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), lampMat); lamp.position.set(0, 9, -TH - .4); portal.add(lamp);
  // лучи
  const rayMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { uI: { value: 1 } }, vertexShader: 'varying float vz; varying vec3 vp; void main(){ vz=position.z; vp=position; vec3 q=position; q.x*=1.+vz*.035; q.y*=1.-vz*.02; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', fragmentShader: 'uniform float uI; varying float vz; varying vec3 vp; void main(){ float a=exp(-vz*.42)*(1.-smoothstep(5.,11.,vp.y)*.6); gl_FragColor=vec4(vec3(1.,.66,.05)*a*uI,1.);}' });
  ST.forEach(p => { const pts = p.map(mp), pos = [], ix = []; const D = 9, n = 10; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let j = 0; j < n; j++) { const z0 = D * j / n, z1 = D * (j + 1) / n, o = pos.length / 3; pos.push(a.x, a.y, z0, b.x, b.y, z0, b.x, b.y, z1, a.x, a.y, z1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, rayMat); m.renderOrder = 20; portal.add(m); });

  // --- карты
  const CW = 2.56, CH = 1.615, cards = ['inf', 'gold', 'white', 'gray'].map((n, i) => {
    const g = new THREE.Group(), edge = ['#0d0d0e', '#E5BB00', '#cfcfca', '#5f6062'][i];
    const b = new THREE.Mesh(body(CW, CH, .11, .036, .008), new THREE.MeshPhysicalMaterial({ color: edge, metalness: .55, roughness: .35, clippingPlanes: clip })); b.castShadow = true; b.receiveShadow = true;
    const cm = tex('c_' + n), f = new THREE.Mesh(face(CW - .014, CH - .014, .104), new THREE.MeshPhysicalMaterial({ map: cm, emissiveMap: cm, metalness: i === 0 ? .5 : .12, roughness: i === 0 ? .36 : .42, clearcoat: .7, clearcoatRoughness: .22, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, emissive: '#fff', emissiveIntensity: i === 1 ? .34 : .12, clippingPlanes: clip })); f.position.z = .0212; f.receiveShadow = true;
    const k = new THREE.Mesh(face(CW - .014, CH - .014, .104), new THREE.MeshPhysicalMaterial({ color: edge, roughness: .4, clearcoat: .6, clippingPlanes: clip })); k.rotation.y = Math.PI; k.position.z = -.0212;
    g.add(b, f, k); world.add(g); return g;
  });

  // --- 12 плит: весь остальной фильм построен из них
  const N = 12, SG = 3, base = [], idx = [];
  { const q = [-1, -1, -1, -1, 1, 1, 1, 1], n = 8, ang = [0, 1, 2, 3].map(i => i / 3 * Math.PI / 2); void q; void n;
    // куб со скруглёнными рёбрами: 6 граней по 8x8 точек
    const L = [...ang.map(a => [-1, -Math.cos(a)]), ...ang.map(a => [1, Math.sin(a)])];
    const ax = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1]];
    for (const [a, b, c, s] of ax) { const o = base.length; for (const [sv, nv] of L) for (const [su, nu] of L) { const sg = [0, 0, 0], nn = [0, 0, 0]; sg[a] = su; sg[b] = sv; sg[c] = s; nn[a] = nu; nn[b] = nv; const l = Math.hypot(nu, nv); const m = Math.min(1, l); if (l > 1) { nn[a] /= l; nn[b] /= l; } nn[c] = s * Math.sqrt(Math.max(0, 1 - m * m)); base.push({ sg, nn }); }
      const W = L.length; const flip = (a === 0 && b === 1 ? s > 0 : a === 2 ? s < 0 : s < 0);
      for (let i = 0; i < W - 1; i++) for (let j = 0; j < W - 1; j++) { const p = o + i * W + j; flip ? idx.push(p, p + 1, p + W + 1, p, p + W + 1, p + W) : idx.push(p, p + W + 1, p + 1, p, p + W, p + W + 1); } } }
  const slabs = Array.from({ length: N }, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.length * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(base.length * 3), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e4); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ clippingPlanes: clip, roughness: .5 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; world.add(m); return m; });
  function shape(m, s) {
    const on = s.h > .012 && s.w > .012; m.visible = on; if (!on) return;
    const P = m.geometry.attributes.position.array, Q = m.geometry.attributes.normal.array, hx = s.w / 2, hy = s.h / 2, hz = s.d / 2, r = Math.min(.028, hx * .5, hy * .5, hz * .5), c = Math.cos(s.ry), n = Math.sin(s.ry);
    for (let i = 0, j = 0; i < base.length; i++, j += 3) {
      const { sg, nn } = base[i]; let x = sg[0] * (hx - r) + nn[0] * r, y = sg[1] * (hy - r) + nn[1] * r + hy, z = sg[2] * (hz - r) + nn[2] * r;
      const t = 1 - s.tp * y / s.h; x *= t; z *= t; y += s.sy * x;
      const X = x * c + z * n, Z = -x * n + z * c; P[j] = s.x + X + s.kx * y; P[j + 1] = s.y + y; P[j + 2] = s.z + Z;
      let nx = nn[0] - s.sy * nn[1], ny = nn[1], nz = nn[2]; const NX = nx * c + nz * n, NZ = -nx * n + nz * c; ny -= s.kx * NX; const l = Math.hypot(NX, ny, NZ) || 1; Q[j] = NX / l; Q[j + 1] = ny / l; Q[j + 2] = NZ / l;
    }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
    m.material.color.copy(s.c); m.material.metalness = s.m; m.material.roughness = s.r; m.material.emissive.set('#FFCF00'); m.material.emissiveIntensity = s.e;
  }

  // --- пол с мягким отражением
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 0 : 2 });
  const fu = { tR: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uK: { value: .5 }, uB: { value: 1 } };
  const floorMat = new THREE.MeshStandardMaterial({ color: '#000', roughness: .9, envMapIntensity: .25 });
  floorMat.onBeforeCompile = s => { Object.assign(s.uniforms, fu);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR; uniform vec2 uRes; uniform float uK,uB;').replace('#include <opaque_fragment>', `
      vec2 q=gl_FragCoord.xy/uRes; vec3 rf=vec3(0.); float ws=0.; float rn=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;
      for(int i=0;i<${lite ? 8 : 14};i++){ float a=float(i)*2.39996+rn, d=sqrt((float(i)+.5)/${lite ? '8.' : '14.'}); vec2 o=vec2(cos(a)*.35,sin(a))*d*uB*.022; o.x*=uRes.y/uRes.x; rf+=min(texture2D(tR,clamp(q+o,.001,.999)).rgb,vec3(1.2)); ws+=1.; }
      rf/=ws; float fr=mix(.35,1.,pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.)); outgoingLight=mix(outgoingLight,rf,uK*fr);
      #include <opaque_fragment>`); };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(120, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ================= сценарий =================
  const DK = '#0A0A0B', ST1 = '#DADBD8', GR = C('#403f3d'), YL = C('#FFD200'), WH = C('#f2f2ee'), GD = C('#FFC53A');
  const mood = u => { const g = (k) => tr(u, k); return {
    bg: g([[1.7, C(DK)], [1.84, C('#FFD400')], [1.865, C('#FFD400')], [1.98, C(ST1)], [3.68, C(ST1)], [3.95, C(DK)], [6.7, C(DK)], [7, C('#D3D4D1')], [9.8, C('#D3D4D1')], [9.9, C(DK)]]),
    key: g([[0, .9], [1.7, 1.3], [1.95, 2.5], [3.7, 2.5], [3.95, .8], [5, 1.7], [6, 1.6], [6.7, 1.6], [7, 2.6], [9.8, 2.6], [9.9, .9]]),
    env: g([[0, .5], [1.7, .6], [1.95, .85], [3.7, .85], [3.95, .3], [5, .42], [6.7, .4], [7, .8], [9.8, .8], [9.9, .5]]),
    rim: g([[0, 5], [1.75, 4], [1.95, 0], [3.7, 0], [3.95, 3.2], [4.9, .8], [6.7, 1.5], [7, 0], [9.8, 0], [9.9, 5]]),
    fill: g([[1.7, .06], [1.95, .9], [3.7, .9], [3.95, .08], [6.7, .1], [7, .9], [9.8, .9], [9.9, .05]]),
    ref: g([[0, .5], [1.7, .5], [1.95, .3], [3.7, .3], [3.95, .6], [6.7, .55], [7, .3], [9.8, .3], [9.9, .5]]),
    fog: g([[0, [16, 44]], [1.7, [16, 44]], [2, [9, 34]], [3.7, [9, 34]], [4, [12, 40]], [6, [6, 26]], [7, [8.5, 19]], [8.7, [8.5, 19]], [9, [9, 32]], [9.8, [9, 32]], [9.9, [40, 130]]]),
  }; };
  // камера: позиция, цель, сдвиг кадра (desktop: вправо; mobile: вниз), множитель дистанции для узкого экрана
  const CAMK = [
    [0, [[-1.5, .85, 9.6], [.15, 2.15, 0], 1]], [.7, [[.5, 1.25, 8.4], [.1, 1.95, 0], 1]],
    [1, [[1.9, 1.85, 8.1], [0, 1.82, 0], 1]], [1.66, [[-.8, 1.8, 7.7], [0, 1.82, 0], 1]],
    [1.8, [[-.5, 1.9, -1.2], [-.1, 2, -8], .0]], [1.86, [[-.1, 2, -6.6], [-.1, 2, -9], 0]],
    [1.861, [[-2.6, 2.6, 13], [0, 1.6, 0], 0]], [2.02, [[-2.1, 2.3, 9.2], [0, 1.55, 0], 1]], [2.7, [[2.2, 1.95, 8.8], [0, 1.6, 0], 1]],
    [3, [[-3.4, 2.4, 9.4], [.55, 1.65, 0], 1]], [3.7, [[-.6, 1.5, 9.4], [.65, 1.75, 0], 1]],
    [4, [[-.5, 1.1, 9.8], [.8, 2.0, 0], 1]], [4.7, [[1.4, 1.5, 9], [.8, 2.0, 0], 1]],
    [5, [[-3.6, 2.5, 10.6], [.4, 1.35, 0], .9]], [5.7, [[-1.2, 1.7, 9.6], [.5, 1.4, 0], .9]],
    [5.95, [[3.4, 2.7, 8.5], [.3, 1.1, -3], 1]], [6.7, [[1.9, 1.9, 6.6], [-.3, 1.15, -4], 1]],
    [7, [[-1.6, 1.8, 8.6], [0, 1.78, 0], 1]], [7.7, [[1.2, 1.75, 8.2], [0, 1.78, 0], 1]],
    [8, [[.8, 1.6, 8.8], [0, 1.95, 0], 1]], [8.7, [[-.6, 1.9, 8.5], [0, 1.95, 0], 1]],
    [9, [[-3.8, 2.9, 8.8], [0, 1.2, 0], 1]], [9.7, [[2.4, 2.6, 9.2], [0, 1.2, 0], 1]],
    [9.85, [[.6, 1.0, 7.6], [.2, 1.9, 0], .2]], [10, [[.4, 1.1, 8.4], [.1, 2.1, 0], .5]], [10.7, [[0, 2.9, 25], [0, 4.4, -6], 1]], [11, [[0, 3, 26], [0, 4.4, -6], 1]]];
  const PHK = [ // позиция, поворот, масштаб
    [0, [[0, 1.72, 0], [0, -.34, 0], 1]], [.7, [[0, 1.72, 0], [0, .16, 0], 1]], [1, [[0, 1.75, 0], [0, .3, 0], 1]], [1.66, [[0, 1.75, 0], [0, -.12, 0], 1]], [1.78, [[3.4, 1.75, .5], [0, -1.2, 0], 1]], [1.861, [[0, -3, 0], [0, 0, 0], 1]],
    [6.7, [[0, -3, 0], [0, 2.6, 0], 1]], [7, [[0, 1.78, 0], [0, .42, 0], 1.02]], [7.7, [[0, 1.78, 0], [0, -.3, 0], 1.02]], [8, [[0, 1.9, .2], [-.05, -2.2, .1], 1.05]], [8.7, [[0, 1.9, .2], [.05, -3.75, -.09], 1.05]], [8.95, [[0, 6.2, 0], [0, -5, 0], 1]], [9.8, [[0, 6.2, 0], [0, 0, 0], 1]], [9.81, [[0, 1.72, 0], [0, -.2, 0], 1]], [10, [[0, 1.72, 0], [0, -.2, 0], 1]], [10.7, [[0, 1.72, 0], [0, 0, 0], 1]]];
  const off = [[0, -4, 0], [0, 0, 0], 1];
  const inPhone = { p: [0, 1.75 + .64, .125], s: 1.262 / CW }; // место карты на экране
  function cardState(i, u) {
    if (u < 1.9) {
      if (i !== 1) return i === 0 && u < 1 ? tr(u, [[0, [[1.75, 1.35, -.9], [.1, -.5, .38], .74]], [.7, [[1.6, 1.8, -.7], [.1, -.75, .3], .74]], [1, [[4.2, 3.4, 1], [.4, -1.6, .1], .74]]]) : off;
      return tr(u, [[.72, [[3.6, 3.1, 3.4], [-.5, -1.5, .7], .9]], [1.02, [[1.35, 2.7, 2.2], [-.25, -.75, .35], .8]], [1.24, [[.28, 2.62, .85], [0, .1, .04], .62]], [1.36, [inPhone.p, [0, .15, 0], inPhone.s]], [1.361, off]]);
    }
    if (u < 9.05) {
      const road = [[5.72, off], [5.73, [[-3, 1.4, 5], [-.2, .9, .2], .7]], [6, [[mob ? .05 : .45, mob ? 1.7 : 1.4, .9], [-.62, .12, .34], .72]], [6.7, [[mob ? .1 : .35, mob ? 2.3 : 1.95, -6.5], [-.75, .1, .28], .85]], [6.85, [[4, 5.6, -8], [-.2, -1, .3], .85]], [6.86, off]];
      const a = [1, 2, 0, 3].indexOf(i), o = a - 1.5; // порядок веера
      const fan0 = [[o * .32, 1.62 + o * .03, -o * .5], [0, -.62, 0], .9], fan1 = [[o * 1.06, 1.62, -o * .42 + (a % 2 ? .1 : 0)], [0, -.95, 0], .98];
      const w = 3 - a; if (mob) return tr(u, [[1.861, [[0, 1.9 - w * .05, w * .06 - .1], [-.12, -.5, 0], .9]], [2.05, [[0, 2.45 - w * .36, w * .24 - .4], [-.2, -.36, .02], .98]], [2.66, [[0, 3.12 - w * .72, w * .36 - .5], [-.24, .3, -.02], .98]], [2.98, [[(w - 1.5) * .3, 6.6 + w * .7, 1], [-.9, 1.2, .3], .9]], [2.99, off], ...(i === 0 ? road : [])]);
      const st = [[o * .1, 1.5, -o * .05], [-.1, -.3 - o * .02, 0], .85];
      return tr(u, [[1.861, st], [2.05, fan0], [2.68, fan1], [2.98, [[-7 + a * .3, 2.4 + a * .7, 2], [.6, -2.4, .6], .9]], [2.99, off], ...(i === 0 ? road : [])]);
    }
    if (i === 1 && u < 9.8) return u < 9.55 ? off : tr(u, [[9.55, [[0, .4, 0], [0, 0, 0], .72]], [9.68, [[0, 1.72, 0], [0, 0, 0], .72]]]);
    if (i === 0 && u >= 9.8) return tr(u, [[9.81, [[1.75, 1.35, -.9], [.1, -.5, .38], .74]], [10.7, [[2.0, 1.3, -.7], [0, -.35, .3], .74]]]);
    return off;
  }
  const z0 = { x: 0, y: 0, z: 0, w: .4, h: 0, d: .4, kx: 0, sy: 0, ry: 0, tp: 0, c: GR, m: .15, r: .42, e: 0 };
  const forms = {
    dep: (i, l) => { const g = .22 + .78 * seg(l, -.05 + i * .02, .55 + i * .035); return { ...z0, x: (i - 5.5) * (mob ? .285 : .43) - (mob ? .62 : .7), w: mob ? .215 : .33, d: .62, h: (.22 + i * i * .0155 + i * .13) * g, kx: K, c: i === 11 ? YL : GR, m: i === 11 ? 0 : .2, r: .36, e: 0 }; },
    louv: (i, l) => ({ ...z0, x: (i - 5.5) * 1.17 - 1.2, w: 1.15, d: .13, h: 6.4, kx: K, ry: 1.3 * clamp((i - (mob ? 2 : 4)) / 2) * seg(l, .02 + Math.abs(i - 7) * .05, .5 + Math.abs(i - 7) * .06), c: GR, r: .34, m: .35 }),
    rep: (i, l) => { const n = lerp(1.2, 9.6, clamp(l * 1.15)), on = seg(n, i, i + .8); return { ...z0, x: (i - 5.5) * (mob ? .3 : .43) + (mob ? -.62 : .25), w: mob ? .2 : .28, d: .4, h: mob ? 3 : 2.5, kx: K, c: mix(C('#33322f'), YL, on), e: .3 * on, r: .4, m: .1 }; },
    road: (i, l) => { const p = clamp(l) * 13 - 1.2, g = Math.exp(-Math.pow((i - p) / 1.1, 2)); return { ...z0, x: Math.sin(i * .22) * .9 - .3, y: .22 + i * .035, z: 2.4 - i * 1.45, w: 3.3, h: .16, d: 1.05, ry: -Math.sin(i * .2) * .12, c: mix(C('#403f3c'), YL, g * .95), e: .35 * g, r: .32, m: .3 }; },
    cols: (i) => ({ ...z0, x: (i - 5.5) * 1.75 - 3, z: -5.2 - (i % 2) * .0, w: 1.05, d: .7, h: 9, kx: K, c: WH, r: .7, m: 0 }),
    house: (i) => { const a = i < 6 ? 1 : -1, t = i < 6 ? i : 11 - i, w = .29; return { ...z0, x: (i - 5.5) * .305, y: -.4, w, d: 2.3, h: 1.5 + (t + .5) * w * .78, sy: .78 * a, c: i === 4 || i === 7 ? YL : WH, r: .55, m: 0 }; },
    cell: (i) => { const x = i % 4, y = i / 4 | 0, o = i === 6; return { ...z0, x: (x - 1.5) * .92, y: .02 + y * .8, z: o ? .75 : 0, w: .88, h: .765, d: 1.5, c: o ? YL : GR, r: .34, m: o ? 0 : .5 }; },
    ramp: (i) => ({ ...z0, x: (i - 5.5) * .335 - .35, y: -.3, w: .33, d: 2.1, h: .42 + (i + .5) * .13, sy: .13 / .335, c: i === 11 ? YL : WH, r: .55, m: 0 }),
    gold: (i) => { const r = i < 5 ? 0 : i < 9 ? 1 : 2, n = 5 - r, k = i - [0, 5, 9][r]; return { ...z0, x: (k - (n - 1) / 2) * .78, y: .01 + r * .42, w: .72, h: .4, d: 1.75, tp: .2, c: GD, m: .85, r: .3 }; },
    inst: (i) => ({ ...z0, x: 0, z: (i < 6 ? -1 : 1) * (.09 + (i % 6) * .11 + .05), w: 2.5, h: 1.15, d: .1, c: i === 5 || i === 6 ? YL : GR, r: .34, m: .3 }),
  };
  const mixS = (a, b, t) => { const o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };
  const low = s => ({ ...s, h: .005, y: Math.min(s.y, 0) });
  function slab(i, u) {
    const st = i * .012; const go = (A, B, a, b) => { const t = seg(u, a + st, b + st - .1); return t <= 0 ? A : t >= 1 ? B : mixS(A, B, t); };
    if (u < 2.7 || u >= 9.82) return z0;
    if (u < 2.98) return go(low(forms.dep(i, 0)), forms.dep(i, 0), 2.7, 2.98);
    if (u < 3.7) return forms.dep(i, (u - 3) / .7);
    if (u < 4) return go(forms.dep(i, 1), forms.louv(i, 0), 3.7, 4);
    if (u < 4.7) return forms.louv(i, (u - 4) / .7);
    if (u < 5) return go(forms.louv(i, 1), forms.rep(i, 0), 4.7, 5);
    if (u < 5.72) return forms.rep(i, (u - 5) / .7);
    if (u < 6) return go(forms.rep(i, 1), forms.road(i, 0), 5.72, 5.95);
    if (u < 6.7) return forms.road(i, (u - 6) / .7);
    if (u < 7) return go(forms.road(i, 1), forms.cols(i), 6.72, 7);
    if (u < 8.68) return forms.cols(i);
    const F = ['house', 'cell', 'ramp', 'gold', 'inst'];
    if (u < 9) return go(forms.cols(i), forms.house(i), 8.68, 9);
    const q = clamp((u - 9) / .7) * 5, n = Math.min(4, q | 0), f = q - n, A = forms[F[n]](i), B = forms[F[Math.min(4, n + 1)]](i);
    return f < .62 || n === 4 ? A : mixS(A, B, ease(clamp((f - .62 - i * .006) / .31)));
  }

  let W = 1, H = 1, mob = false, shot = null, pw = 1, ql = 1;
  const ptr = [0, 0], ps = [0, 0]; let last = 0;
  let key0 = '';
  function size() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; mob = W / H < .9 || (W < 900 && H > W * .75);
    const pr = Math.min(devicePixelRatio || 1, mob ? (lite ? 1.75 : 2) : 1.75, Math.sqrt((lite ? 1.5e6 : 3.4e6) / (W * H))) * ql, k = [W, H, pr].join();
    if (k === key0) return; key0 = k; // адресная строка телефона меняет окно, но не сцену
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    rt.setSize(Math.round(W * pr / 2), Math.round(H * pr / 2)); fu.uRes.value.set(Math.round(W * pr), Math.round(H * pr));
  }
  function draw(u, t) {
    const m = mood(u), idle = opt.still ? 0 : 1;
    ps[0] += (ptr[0] - ps[0]) * .06; ps[1] += (ptr[1] - ps[1]) * .06;
    scene.background = m.bg; scene.fog.color.copy(m.bg); [scene.fog.near, scene.fog.far] = m.fog; if (mob && u < 9.8) { scene.fog.near *= 1.9; scene.fog.far *= 1.75; }
    key.intensity = m.key; rim.intensity = m.rim; fill.intensity = m.fill; scene.environmentIntensity = m.env; fu.uK.value = m.ref;
    floorMat.color.copy(m.bg).multiplyScalar(u > 1.8 && u < 3.8 || u > 6.8 && u < 9.85 ? .92 : 1);
    // портал
    const pv = u < 1.861 || u > 9.81; portal.visible = pv; const lamp4 = u > 3.9 && u < 4.955; 
    if (lamp4) { portal.visible = true; portal.position.set(0, 0, -4.6); const o = tr(u, [[3.9, 0], [4.1, 1], [4.72, 1], [4.95, 0]]); lampMat.uniforms.uI.value = o; } else { portal.position.set(u > 5 ? (mob ? 0 : tr(u, [[10, 3.4], [10.66, 0]])) : mob ? 1.6 : 3.1 + clamp(1.62 - W / H, 0, .5) * 4 * (1 - seg(u, 1.1, 1.7)), 0, -7); lampMat.uniforms.uI.value = 1; }
    front.visible = !lamp4; portal.children.forEach(c => { if (c !== lamp && c !== front) c.visible = !lamp4; });
    const inn = tr(u, [[0, 0], [.18, 1]]); void inn;
    lampMat.uniforms.uW.value = tr(u, [[1.7, 0], [1.84, 1], [1.861, 1], [1.87, 0]]); jambMat.uniforms.uI.value = 1; rayMat.uniforms.uI.value = tr(u, [[0, .09], [1.6, .07], [1.78, 0], [9.8, .07], [10.7, .09]]) * pw; if (pv) { lampMat.uniforms.uI.value = pw; jambMat.uniforms.uI.value = pw; rim.intensity *= pw; }
    // телефон
    let [p, r, s] = tr(u, PHK); const bob = Math.sin(t * .8) * .018 * idle; phone.position.set(p[0], p[1] + bob, p[2]); phone.rotation.set(r[0], r[1] + Math.sin(t * .5) * .03 * idle + ps[0] * .07, r[2]); phone.scale.setScalar(s); phone.visible = p[1] > -2 && p[1] < 5.8;
    const w = { home: 1 }; w.idle = seg(u, 1.06, 1.14) * (u < 1.9 ? 1 : 0); w.pay = seg(u, 1.335, 1.36) * (u < 1.9 ? 1 : 0); const l = (u - 7) / .7, b = u > 6.6 && u < 8.6; [['sup', -9, .22], ['atm', .25, .47], ['tr', .5, .72], ['loan', .75, 9]].forEach(([n, a, z], i) => { w[n] = b ? (i ? seg(l, a - .03, a + .02) : 1) : 0; });
    for (const n in scr) { scr[n].material.opacity = w[n]; scr[n].visible = w[n] > .01; }
    // карты
    cards.forEach((g, i) => { const [p, r, s] = cardState(i, u); g.visible = p[1] > -2; g.position.set(p[0], p[1] + Math.sin(t * .7 + i) * .015 * idle * (u > 1.2 && u < 1.9 ? 0 : 1), p[2]); g.rotation.set(r[0], r[1] + (u > 1.3 && u < 1.4 ? phone.rotation.y - r[1] : 0), r[2]); g.scale.setScalar(s); });
    if (u > 1.24 && u < 1.361) { const g = cards[1], k = seg(u, 1.24, 1.34), v = V(0, .64, .125).applyEuler(phone.rotation).add(phone.position); g.position.lerp(v, k); g.rotation.y = lerp(g.rotation.y, phone.rotation.y, k); }
    slabs.forEach((o, i) => shape(o, slab(i, u)));
    // камера
    const [cp, ct, sh] = shot ? shot : tr(u, CAMK), T = V(...ct), P = V(...cp).sub(T);
    if (mob) P.multiplyScalar(tr(u, [[0, 1.36], [.7, 1.5], [1, 1.56], [1.66, 1.62], [1.8, 1], [1.861, 1.3], [2, 1.62], [2.7, 1.72], [3, 1.62], [3.7, 1.68], [4, 1.2], [4.7, 1.3], [5, 1.4], [5.7, 1.56], [6, 1.55], [6.7, 1.5], [7, 1.55], [7.7, 1.62], [8, 1.5], [8.7, 1.55], [9, 1.95], [9.7, 1.76], [9.85, 1.3], [10, 1.42], [10.7, 2.05]]) * Math.max(1, (.462 / (W / H)) ** .7) * (W > 560 ? .92 : 1));
    P.add(T); P.x += ps[0] * .22 * sh; P.y = Math.max(.25, P.y - ps[1] * .12 * sh); cam.position.copy(P); cam.lookAt(T);
    cam.aspect = W / H; const fx = shot ? 0 : (mob ? 0 : tr(u, [[0, .235], [1.7, .24], [2, .2], [4.7, .2], [5, .23], [6, .22], [7, .2], [9, .225]]) * sh), fy = shot ? 0 : (mob ? -tr(u, [[0, .155], [1, .14], [2, .13], [3, .15], [5, .16], [6, .16], [7, .13], [8, .13], [9, .06], [9.7, .06], [9.8, .15], [10.7, .16]]) * sh : 0); cam.setViewOffset(W, H, -W * fx, H * fy, W, H);
    cam.updateMatrixWorld();
    // отражение: тот же мир, перевёрнутый
    const bg = scene.background; floor.visible = false; world.scale.y = -1; clip[0].set(V(0, -1, 0), .001); world.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = false; const cs = key.castShadow; key.castShadow = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
    renderer.toneMapping = tm; key.castShadow = cs; world.scale.y = 1; clip[0].set(V(0, 1, 0), .001); floor.visible = true; world.updateMatrixWorld(true); scene.background = bg;
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
  }
  size();
  return { size, draw, ready: Promise.all(waits), pointer: (x, y) => { ptr[0] = x; ptr[1] = y; }, shot: s => { shot = s; }, power: v => { pw = v; }, quality: v => { ql = v; size(); }, get q() { return ql; }, seg, last };
}
