import * as THREE from 'three';

/* -------------------------------------------------------------------------
   凭海 · 复式海景阳台大床房
   根据真实房间照片重建的可漫游场景。
   坐标：x 向右，z 向入口（海在 -z），y 向上。
------------------------------------------------------------------------- */

const ROOM = {
  minX: -2.4,
  maxX: 2.4,
  minZ: -4.3,
  maxZ: 4.3,
  floor2: 2.78,
  ceiling: 5.2,
};

const STAIR = {
  x0: 1.4,
  x1: 2.4,
  z0: 0.2,
  z1: 3.7,
  steps: 16,
  rise: 2.78,
};

const EYE = 1.62;
const PLAYER_R = 0.27;

const isTouch =
  window.matchMedia('(pointer: coarse)').matches ||
  navigator.maxTouchPoints > 0;

document.body.classList.toggle('is-touch', isTouch);
if (isTouch) {
  const enterKeys = document.getElementById('enter-keys');
  if (enterKeys) enterKeys.textContent = '左下摇杆移动 · 右侧拖动环视';
  const helpNote = document.querySelector('.help-note');
  if (helpNote) helpNote.textContent = '手机 / 平板已启用触屏操作：左下角摇杆移动，在画面右侧拖动环视。';
}

/* ---------------------------------------------------------------- renderer */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdce7ea, 100, 850);

const camera = new THREE.PerspectiveCamera(
  62,
  window.innerWidth / window.innerHeight,
  0.05,
  1600
);
camera.rotation.order = 'YXZ';

const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ------------------------------------------------------------------ utils */

function makeTexture(size, paint, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = maxAniso;
  return t;
}

function addBox(w, h, d, material, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rz) mesh.rotation.z = opts.rz;
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  scene.add(mesh);
  return mesh;
}

function addPlane(w, d, material, x, y, z, rx = -Math.PI / 2) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  mesh.rotation.x = rx;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addCylinder(rTop, rBottom, h, material, x, y, z, seg = 28) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBottom, h, seg),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

/* ----------------------------------------------------------------- textures */

const floorTex = makeTexture(
  512,
  (g, s) => {
    g.fillStyle = '#b8936a';
    g.fillRect(0, 0, s, s);
    const cols = 7;
    for (let col = 0; col < cols; col++) {
      const x = (col * s) / cols;
      g.fillStyle = col % 2 ? 'rgba(158, 122, 82, .30)' : 'rgba(202, 172, 132, .24)';
      g.fillRect(x, 0, s / cols, s);
      g.strokeStyle = 'rgba(116, 84, 52, .34)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, s);
      g.stroke();
      for (let i = 0; i < 26; i++) {
        const gx = x + Math.random() * (s / cols);
        g.strokeStyle = `rgba(139, 101, 62, ${0.03 + Math.random() * 0.05})`;
        g.lineWidth = 0.5 + Math.random() * 1.4;
        g.beginPath();
        g.moveTo(gx, 0);
        g.bezierCurveTo(
          gx + Math.sin(i * 1.7) * 5,
          s * 0.33,
          gx + Math.cos(i * 2.3) * 4,
          s * 0.66,
          gx + Math.sin(i) * 2,
          s
        );
        g.stroke();
      }
    }
    for (let i = 0; i < 5; i++) {
      const y = Math.random() * s;
      g.strokeStyle = 'rgba(255, 240, 215, .10)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s, y);
      g.stroke();
    }
  },
  6,
  4
);

const panelTex = makeTexture(
  512,
  (g, s) => {
    g.fillStyle = '#c7a273';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * s;
      g.strokeStyle = `rgba(126, 88, 51, ${0.02 + Math.random() * 0.05})`;
      g.lineWidth = 0.5 + Math.random() * 2.2;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 3, s * 0.3, x - 3, s * 0.65, x + 1, s);
      g.stroke();
    }
  },
  3,
  1
);

const fabricTex = makeTexture(256, (g, s) => {
  g.fillStyle = '#e5dccb';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    g.fillStyle = `rgba(150, 136, 112, ${0.02 + Math.random() * 0.04})`;
    g.fillRect(x, y, 1, 1);
  }
  for (let y = 0; y < s; y += 3) {
    g.strokeStyle = 'rgba(255, 250, 238, .14)';
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(s, y);
    g.stroke();
  }
}, 3, 3);

const stuccoTex = makeTexture(256, (g, s) => {
  g.fillStyle = '#e9e3d7';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const v = Math.random() > 0.5 ? 255 : 90;
    g.fillStyle = `rgba(${v}, ${v}, ${v}, ${0.012 + Math.random() * 0.02})`;
    g.fillRect(x, y, 1, 1);
  }
}, 2, 2);

const curtainTex = makeTexture(
  256,
  (g, s) => {
    g.fillStyle = '#e7d8c2';
    g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) {
      g.fillStyle = `rgba(255, 246, 230, ${0.2 + Math.random() * 0.2})`;
      g.fillRect(x, 0, 2, s);
      g.fillStyle = `rgba(168, 146, 118, ${0.04 + Math.random() * 0.05})`;
      g.fillRect(x + 2, 0, 1, s);
    }
  },
  3,
  1
);

const tileTex = makeTexture(
  256,
  (g, s) => {
    g.fillStyle = '#77746d';
    g.fillRect(0, 0, s, s);
    const n = 4;
    for (let i = 0; i <= n; i++) {
      const p = (i * s) / n;
      g.strokeStyle = 'rgba(240, 238, 230, .22)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, s);
      g.moveTo(0, p);
      g.lineTo(s, p);
      g.stroke();
    }
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = `rgba(30, 30, 28, ${Math.random() * 0.06})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  },
  2,
  2
);

/* ---------------------------------------------------------------- materials */

const mat = {
  floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0 }),
  floor2: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0 }),
  panel: new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.62, metalness: 0 }),
  panelLight: new THREE.MeshStandardMaterial({ color: 0xc7a273, roughness: 0.62 }),
  wall: new THREE.MeshStandardMaterial({ map: stuccoTex, roughness: 0.92, metalness: 0 }),
  wallPlain: new THREE.MeshStandardMaterial({ color: 0xe9e3d7, roughness: 0.92 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.95, emissive: 0xfff6ea, emissiveIntensity: 0.2 }),
  fabric: new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.96, metalness: 0 }),
  linen: new THREE.MeshStandardMaterial({ color: 0xe9e0d2, roughness: 0.95 }),
  bedding: new THREE.MeshStandardMaterial({ color: 0xe4d8c4, roughness: 0.98 }),
  blanket: new THREE.MeshStandardMaterial({ color: 0xcdb896, roughness: 0.98 }),
  linenWarm: new THREE.MeshStandardMaterial({ color: 0xd7c3a6, roughness: 0.95 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x8f6c48, roughness: 0.6 }),
  woodMid: new THREE.MeshStandardMaterial({ color: 0xb08a5e, roughness: 0.58 }),
  woodPale: new THREE.MeshStandardMaterial({ color: 0xd5b78c, roughness: 0.6 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x8d8b83, roughness: 0.34, metalness: 0.82 }),
  metalDark: new THREE.MeshStandardMaterial({ color: 0x3b3c3a, roughness: 0.4, metalness: 0.75 }),
  black: new THREE.MeshStandardMaterial({ color: 0x151716, roughness: 0.42, metalness: 0.2 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x0d1112, roughness: 0.18, metalness: 0.55 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xdbecef,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
  glassRail: new THREE.MeshPhysicalMaterial({
    color: 0xd4e6e8,
    transparent: true,
    opacity: 0.14,
    roughness: 0.04,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
  mirror: new THREE.MeshStandardMaterial({ color: 0x9ea9a8, roughness: 0.12, metalness: 0.9 }),
  tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.5, metalness: 0 }),
  ceramic: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.24 }),
  glow: new THREE.MeshStandardMaterial({
    color: 0xfff0d2,
    emissive: 0xffc888,
    emissiveIntensity: 2.1,
    roughness: 0.5,
  }),
  glowSoft: new THREE.MeshStandardMaterial({
    color: 0xffe9c8,
    emissive: 0xffd09a,
    emissiveIntensity: 1.2,
    roughness: 0.6,
  }),
  plant: new THREE.MeshStandardMaterial({ color: 0x79866b, roughness: 0.8 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x8f826f, roughness: 1 }),
};

/* ------------------------------------------------------------------- lights */

const hemi = new THREE.HemisphereLight(0xd8ecf7, 0xc7bba8, 0.95);
scene.add(hemi);

const ambient = new THREE.AmbientLight(0xfff4e6, 0.12);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff0d6, 2.35);
sun.position.set(-16, 24, -32);
sun.target.position.set(0, 0.6, -0.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -9;
sun.shadow.camera.right = 9;
sun.shadow.camera.top = 11;
sun.shadow.camera.bottom = -7;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 80;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target);

const warmLiving = new THREE.PointLight(0xffd8a6, 13.5, 9, 2);
warmLiving.position.set(-0.4, 2.34, -1.4);
scene.add(warmLiving);

const warmUpper = new THREE.PointLight(0xffd3a0, 8.5, 8, 2);
warmUpper.position.set(-1.1, 4.65, 1.6);
scene.add(warmUpper);

const bathLight = new THREE.PointLight(0xffe2bf, 9, 5, 2);
bathLight.position.set(-2.3, 2.35, 3.6);
scene.add(bathLight);

const hallLight = new THREE.PointLight(0xffd6a4, 5, 5, 2);
hallLight.position.set(0.9, 2.45, 4.0);
scene.add(hallLight);

const underGlow = new THREE.PointLight(0xfff0da, 9, 7, 2);
underGlow.position.set(-0.5, 2.3, 2.9);
scene.add(underGlow);

const underGlow2 = new THREE.PointLight(0xffedd4, 5, 5, 2);
underGlow2.position.set(-2.2, 2.35, 1.7);
scene.add(underGlow2);

const tubGlow = new THREE.PointLight(0xffe4c2, 3.6, 4, 2);
tubGlow.position.set(0.75, 4.4, -3.2);
scene.add(tubGlow);

const livingGlow = new THREE.PointLight(0xffe8cc, 5, 5, 2);
livingGlow.position.set(-1.4, 2.3, -2.6);
scene.add(livingGlow);

/* -------------------------------------------------------------- environment */

// sky
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {},
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vDir;
    void main() {
      float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 horizon = vec3(0.94, 0.89, 0.80);
      vec3 mid = vec3(0.70, 0.83, 0.90);
      vec3 zenith = vec3(0.42, 0.66, 0.83);
      vec3 col = mix(horizon, mid, smoothstep(0.48, 0.62, h));
      col = mix(col, zenith, smoothstep(0.62, 1.0, h));
      vec3 sunDir = normalize(vec3(-0.40, 0.44, -0.80));
      float s = pow(max(dot(normalize(vDir), sunDir), 0.0), 900.0);
      col += vec3(1.0, 0.86, 0.62) * s * 0.75;
      float haze = pow(1.0 - abs(vDir.y), 7.0);
      col = mix(col, vec3(0.95, 0.92, 0.86), haze * 0.14);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat);
scene.add(sky);

// sea
const seaMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      float depth = smoothstep(0.0, 1.0, vUv.y);
      vec3 nearCol = vec3(0.22, 0.45, 0.52);
      vec3 farCol = vec3(0.58, 0.74, 0.79);
      vec3 col = mix(nearCol, farCol, pow(depth, 0.65));
      float w1 = sin(vUv.x * 190.0 + uTime * 0.55);
      float w2 = sin(vUv.y * 260.0 - uTime * 0.35 + vUv.x * 40.0);
      float w3 = sin((vUv.x + vUv.y) * 420.0 + uTime * 0.2);
      float sparkle = w1 * w2 * 0.5 + w3 * 0.25;
      col += sparkle * 0.018;
      float sunPath = exp(-pow((vUv.x - 0.36) * 5.0, 2.0));
      col += sunPath * vec3(1.0, 0.93, 0.76) * 0.05 * smoothstep(0.45, 1.0, vUv.y);
      float horizon = smoothstep(0.84, 0.985, vUv.y);
      col = mix(col, vec3(0.84, 0.89, 0.90), horizon * 0.7);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1400), seaMat);
sea.rotation.x = -Math.PI / 2;
sea.position.set(0, -8.2, -520);
scene.add(sea);

// sand / coast
const sandMat = new THREE.MeshStandardMaterial({ color: 0xd9c6a6, roughness: 1 });
const sand = new THREE.Mesh(new THREE.PlaneGeometry(460, 42), sandMat);
sand.rotation.x = -Math.PI / 2;
sand.position.set(0, -8.05, -22);
sand.receiveShadow = true;
scene.add(sand);

// distant island on the horizon (灵山岛方向)
const islandMat = new THREE.MeshBasicMaterial({ color: 0xa8bcc2 });
const island = new THREE.Group();
for (let i = 0; i < 9; i++) {
  const w = 40 + Math.random() * 90;
  const h = 3 + Math.random() * 9;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 12), islandMat);
  b.position.set(-560 + i * 34 + Math.random() * 18, -8 + h / 2, -760 - Math.random() * 40);
  island.add(b);
}
scene.add(island);

// small boats out on the water
const hullMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 });
const sailMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.9, side: THREE.DoubleSide });
function boat(x, z, scale) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1.1), hullMat);
  hull.position.y = 0.2;
  g.add(hull);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), mat.metalDark);
  mast.position.y = 1.8;
  g.add(mast);
  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 3.5, 0, 0, 0.7, 0, 1.5, 1.0, 0], 3));
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, sailMat);
  g.add(sail);
  g.position.set(x, -8.1, z);
  g.scale.setScalar(scale);
  scene.add(g);
}
boat(-38, -96, 1);
boat(26, -148, 0.8);

// building below the balcony
const podiumMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.85 });
addBox(8.2, 13, 2.0, podiumMat, 0, -6.5, -5.55, { cast: false, receive: true });

/* ------------------------------------------------------------- room shell */

const colliders = [];
function solid(x0, x1, z0, z1, y0 = 0, y1 = ROOM.ceiling) {
  colliders.push({ x0, x1, z0, z1, y0, y1 });
}

// floor — pale oak
addPlane(4.8, 8.6, mat.floor, 0, 0, 0);

// walls
addBox(0.16, ROOM.ceiling, 8.6, mat.wall, -2.48, ROOM.ceiling / 2, 0);
addBox(0.16, ROOM.ceiling, 8.6, mat.wall, 2.48, ROOM.ceiling / 2, 0);
addBox(4.96, ROOM.ceiling, 0.16, mat.wall, 0, ROOM.ceiling / 2, 4.38);

solid(-2.56, -2.4, -4.4, 4.4);
solid(2.4, 2.56, -4.4, 4.4);
solid(-2.5, 2.5, 4.3, 4.48);

// upper floor slab — the full footprint except the stair opening
// front block (over the living room)
addBox(4.8, 0.22, 4.5, mat.floor2, 0, 2.67, -2.05);
// bedroom strip, left of the stairwell
addBox(3.8, 0.22, 3.5, mat.floor2, -0.5, 2.67, 1.95);
// rear landing, behind the stairs
addBox(4.8, 0.22, 0.6, mat.floor2, 0, 2.67, 4.0);

// white soffit under the upper floor (living-room ceiling)
addPlane(4.8, 4.5, mat.ceiling, 0, 2.552, -2.05, Math.PI / 2);
addPlane(3.8, 3.5, mat.ceiling, -0.5, 2.552, 1.95, Math.PI / 2);
addPlane(4.8, 0.6, mat.ceiling, 0, 2.552, 4.0, Math.PI / 2);

// wood fascia round the stair opening
addBox(0.06, 0.24, 3.5, mat.panel, 1.4, 2.67, 1.95, { cast: false });
addBox(1.0, 0.24, 0.06, mat.panel, 1.9, 2.67, 0.2, { cast: false });
addBox(1.0, 0.24, 0.06, mat.panel, 1.9, 2.67, 3.7, { cast: false });

// slim recessed downlights in the living-room ceiling
for (const [dx, dz] of [[-1.35, -3.4], [0.5, -3.4], [-1.35, -1.4], [0.5, -1.4], [-1.2, 0.5], [0.3, 0.5]]) {
  addCylinder(0.055, 0.055, 0.008, mat.glowSoft, dx, 2.546, dz, 16);
}

// living-room ceiling cove
addBox(4.8, 0.05, 0.09, mat.ceiling, 0, 2.525, -4.21, { cast: false });
addBox(4.8, 0.05, 0.09, mat.ceiling, 0, 2.525, 0.11, { cast: false });
addBox(0.09, 0.05, 4.32, mat.ceiling, -2.31, 2.525, -2.05, { cast: false });
addBox(0.09, 0.05, 4.32, mat.ceiling, 2.31, 2.525, -2.05, { cast: false });
addBox(4.5, 0.018, 0.03, mat.glowSoft, 0, 2.548, -4.15, { cast: false });
addBox(4.5, 0.018, 0.03, mat.glowSoft, 0, 2.548, 0.05, { cast: false });
addBox(0.03, 0.018, 4.05, mat.glowSoft, -2.25, 2.548, -2.05, { cast: false });
addBox(0.03, 0.018, 4.05, mat.glowSoft, 2.25, 2.548, -2.05, { cast: false });

// upper ceiling
addPlane(4.8, 4.5, mat.ceiling, 0, ROOM.ceiling, -2.05, Math.PI / 2);
addPlane(4.8, 4.1, mat.ceiling, 0, ROOM.ceiling, 2.25, Math.PI / 2);

// upper ceiling cove
addBox(4.8, 0.12, 0.1, mat.ceiling, 0, 5.11, 0.14, { cast: false });
addBox(4.8, 0.12, 0.1, mat.ceiling, 0, 5.11, -4.24, { cast: false });
addBox(0.1, 0.12, 4.4, mat.ceiling, -2.35, 5.11, -2.05, { cast: false });
addBox(0.1, 0.12, 4.4, mat.ceiling, 2.35, 5.11, -2.05, { cast: false });
addBox(4.55, 0.025, 0.03, mat.glowSoft, 0, 5.155, 0.18, { cast: false });
addBox(4.55, 0.025, 0.03, mat.glowSoft, 0, 5.155, -4.19, { cast: false });
addBox(0.03, 0.025, 4.15, mat.glowSoft, -2.3, 5.155, -2.05, { cast: false });
addBox(0.03, 0.025, 4.15, mat.glowSoft, 2.3, 5.155, -2.05, { cast: false });

// glass guard along the stairwell on the upper floor
addBox(0.016, 1.02, 3.5, mat.glassRail, 1.36, 3.32, 1.95, { cast: false, receive: false });
addBox(0.06, 0.05, 3.54, mat.woodMid, 1.36, 3.83, 1.95);
for (let z = 0.34; z < 3.7; z += 0.66) {
  addBox(0.026, 1.02, 0.026, mat.metal, 1.36, 3.32, z, { cast: false });
}
solid(1.33, 1.39, 0.2, 3.72, 2.78, 3.9);

// guard at the front edge of the stair opening
addBox(0.98, 1.02, 0.016, mat.glassRail, 1.9, 3.32, 0.2, { cast: false, receive: false });
addBox(1.02, 0.05, 0.06, mat.woodMid, 1.9, 3.83, 0.2);
solid(1.4, 2.4, 0.17, 0.23, 2.78, 3.9);

/* --------------------------------------------------------------------- windows */

const frameMat = new THREE.MeshStandardMaterial({ color: 0xe7dfcf, roughness: 0.5, metalness: 0.03 });

// facade band between the two floors
addBox(4.8, 0.36, 0.24, mat.wallPlain, 0, 2.68, -4.34, { cast: false });
addBox(4.8, 0.07, 0.32, mat.wallPlain, 0, 2.88, -4.4, { cast: false });

// lower window: living room + balcony door
addBox(4.8, 0.07, 0.16, frameMat, 0, 0.035, -4.3);
addBox(4.8, 0.08, 0.16, frameMat, 0, 2.5, -4.3);
addBox(0.09, 2.5, 0.16, frameMat, -2.35, 1.27, -4.3);
addBox(0.09, 2.5, 0.16, frameMat, 2.35, 1.27, -4.3);
addBox(0.07, 2.42, 0.14, frameMat, -0.78, 1.27, -4.3);
addBox(0.07, 2.42, 0.14, frameMat, 0.78, 1.27, -4.3);

// upper window: bedroom picture window
addBox(4.8, 0.07, 0.16, frameMat, 0, 2.86, -4.3);
addBox(4.8, 0.08, 0.16, frameMat, 0, 5.08, -4.3);
addBox(0.09, 2.24, 0.16, frameMat, -2.35, 3.97, -4.3);
addBox(0.09, 2.24, 0.16, frameMat, 2.35, 3.97, -4.3);
addBox(0.07, 2.16, 0.14, frameMat, -0.78, 3.97, -4.3);
addBox(0.07, 2.16, 0.14, frameMat, 0.78, 3.97, -4.3);

// glass
const pane = (w, h, x, y) => addBox(w, h, 0.015, mat.glass, x, y, -4.285, { cast: false, receive: false });
pane(1.5, 2.4, -1.56, 1.27);
pane(1.5, 2.4, 1.56, 1.27);
// the middle lower pane is the open balcony door
pane(1.46, 2.16, -1.56, 3.97);
pane(1.46, 2.16, 0, 3.97);
pane(1.46, 2.16, 1.56, 3.97);

// door handle on the opening stile
addCylinder(0.014, 0.014, 0.34, mat.metalDark, 0.71, 1.12, -4.26, 12);

// window collision: middle 1.56 m stays open as the balcony door
solid(-2.4, -0.78, -4.38, -4.2, 0, 2.56);
solid(0.78, 2.4, -4.38, -4.2, 0, 2.56);
solid(-2.4, 2.4, -4.38, -4.2, 2.78, 5.2);

// curtains
function makeCurtain(x, y, h, w = 0.9) {
  const geo = new THREE.PlaneGeometry(w, h, 30, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    pos.setZ(i, Math.sin((px + w / 2) * 17) * 0.055);
  }
  geo.computeVertexNormals();
  const curtainMat = new THREE.MeshStandardMaterial({ map: curtainTex, color: 0xf0e6d6, roughness: 1, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, curtainMat);
  m.position.set(x, y, -4.1);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
}
makeCurtain(-2.06, 1.25, 2.32);
makeCurtain(2.06, 1.25, 2.32);
makeCurtain(-2.06, 3.94, 2.08);
makeCurtain(2.06, 3.94, 2.08);
addBox(4.5, 0.035, 0.035, mat.woodMid, 0, 2.44, -4.12, { cast: false });
addBox(4.5, 0.035, 0.035, mat.woodMid, 0, 5.0, -4.12, { cast: false });


/* ------------------------------------------------------------------ balcony */

const balconyTex = floorTex.clone();
balconyTex.repeat.set(4, 1.2);
balconyTex.needsUpdate = true;
addPlane(4.8, 1.4, new THREE.MeshStandardMaterial({ map: balconyTex, color: 0xa39a8c, roughness: 0.92 }), 0, 0.012, -5.0);

// balcony railing
addBox(4.75, 0.98, 0.02, mat.glassRail, 0, 0.6, -5.68, { cast: false, receive: false });
addBox(4.8, 0.06, 0.09, mat.woodMid, 0, 1.12, -5.68);
addBox(0.02, 0.98, 1.4, mat.glassRail, -2.36, 0.6, -4.99, { cast: false, receive: false });
addBox(0.02, 0.98, 1.4, mat.glassRail, 2.36, 0.6, -4.99, { cast: false, receive: false });
addBox(0.06, 0.06, 1.4, mat.woodMid, -2.36, 1.12, -4.99);
addBox(0.06, 0.06, 1.4, mat.woodMid, 2.36, 1.12, -4.99);
for (let x = -2.2; x <= 2.21; x += 0.73) {
  addBox(0.022, 1.0, 0.022, mat.metal, x, 0.58, -5.68, { cast: false });
}
solid(-2.4, 2.4, -5.76, -5.6, 0, 1.2);
solid(-2.42, -2.3, -5.7, -4.3, 0, 1.2);
solid(2.3, 2.42, -5.7, -4.3, 0, 1.2);

// balcony soffit under the upper floor
addBox(4.8, 0.18, 1.42, mat.wallPlain, 0, 2.57, -5.01, { cast: false });
addBox(4.55, 0.02, 0.03, mat.glowSoft, 0, 2.475, -5.55, { cast: false });

// outdoor chairs + table
function outdoorChair(x, z, ry = 0) {
  const g = new THREE.Group();
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xbcb6a9, roughness: 0.82 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.54), chairMat);
  seat.position.y = 0.4;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.05), chairMat);
  back.position.set(0, 0.63, 0.25);
  back.rotation.x = -0.24;
  g.add(back);
  for (const [lx, lz] of [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.4, 0.032), chairMat);
    leg.position.set(lx, 0.2, lz);
    g.add(leg);
  }
  g.position.set(x, 0.012, z);
  g.rotation.y = ry;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
  return g;
}
outdoorChair(-1.05, -5.02, 0.1);
outdoorChair(1.1, -5.02, -0.1);

addCylinder(0.26, 0.24, 0.035, mat.woodPale, 0.03, 0.54, -5.08, 40);
addCylinder(0.032, 0.05, 0.52, mat.metalDark, 0.03, 0.27, -5.08);
addCylinder(0.18, 0.2, 0.02, mat.metalDark, 0.03, 0.015, -5.08);
addBox(0.22, 0.012, 0.28, mat.linen, 0.0, 0.565, -5.1, { ry: 0.2 });
const wineGlass = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.036, 0.15, 20, 1, true),
  new THREE.MeshPhysicalMaterial({ color: 0xf2e6cf, transparent: true, opacity: 0.32, roughness: 0.05, side: THREE.DoubleSide })
);
wineGlass.position.set(0.14, 0.64, -5.07);
scene.add(wineGlass);

/* ------------------------------------------------------------------- stairs */

const stepMat = mat.woodPale;
for (let i = 0; i < STAIR.steps; i++) {
  const h = STAIR.rise / STAIR.steps;
  const depth = (STAIR.z1 - STAIR.z0) / STAIR.steps;
  const y = (i + 1) * h;
  const z = STAIR.z0 + (i + 0.5) * depth;
  addBox(0.94, h, depth + 0.012, stepMat, (STAIR.x0 + STAIR.x1) / 2, y - h / 2, z);
  if (i < STAIR.steps - 1) {
    addBox(0.86, 0.01, 0.018, mat.glowSoft, 1.85, y + 0.005, z + depth / 2 - 0.01, { cast: false });
  }
}

const slope = Math.atan2(STAIR.rise, STAIR.z1 - STAIR.z0);
const slopeLen = Math.hypot(STAIR.rise, STAIR.z1 - STAIR.z0);

// glass panel along the inner edge
const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.95, slopeLen), mat.glassRail);
stairGlass.rotation.x = -slope;
stairGlass.position.set(STAIR.x0, STAIR.rise / 2 + 0.58, (STAIR.z0 + STAIR.z1) / 2);
stairGlass.castShadow = false;
scene.add(stairGlass);

// wood handrail
const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, slopeLen + 0.08), mat.woodMid);
stairRail.rotation.x = -slope;
stairRail.position.set(STAIR.x0, STAIR.rise / 2 + 1.06, (STAIR.z0 + STAIR.z1) / 2);
stairRail.castShadow = true;
scene.add(stairRail);

// sloped stringer
const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, slopeLen), mat.panel);
sidePanel.rotation.x = -slope;
sidePanel.position.set(STAIR.x0 - 0.01, STAIR.rise / 2 - 0.18, (STAIR.z0 + STAIR.z1) / 2);
sidePanel.castShadow = true;
scene.add(sidePanel);

solid(STAIR.x0 - 0.03, STAIR.x0 + 0.03, STAIR.z0, STAIR.z1 - 0.12, 0, 4.0);

// slim white panel on the outer wall under the upper flight
addBox(0.03, 1.3, 1.5, mat.wall, 2.33, 1.9, 3.0, { cast: false });

// white enclosure below the rear landing, closing the space under the top steps
addBox(1.0, 2.56, 0.07, mat.wallPlain, 1.9, 1.28, 3.745, { cast: false });
addBox(0.96, 0.06, 0.09, mat.woodPale, 1.9, 2.54, 3.72, { cast: false });
solid(1.4, 2.4, 3.68, 3.8, 0, 2.52);

/* ------------------------------------------------------------------ living room */

// pale wood wainscot behind the sofa
addBox(0.035, 0.82, 3.5, mat.woodPale, -2.325, 0.41, -1.2, { cast: false });
addBox(0.055, 0.05, 3.55, mat.woodMid, -2.31, 0.845, -1.2, { cast: false });

// built-in sofa
addBox(0.88, 0.18, 3.15, mat.woodMid, -1.94, 0.13, -1.2);
addBox(0.84, 0.2, 3.06, mat.fabric, -1.92, 0.36, -1.2);
addBox(0.2, 0.56, 3.1, mat.fabric, -2.24, 0.62, -1.2);
addBox(0.78, 0.38, 0.16, mat.fabric, -1.94, 0.49, 0.38);
addBox(0.78, 0.38, 0.16, mat.fabric, -1.94, 0.49, -2.78);
// seat seams
for (const cz of [-2.2, -1.2, -0.2]) {
  addBox(0.8, 0.012, 0.012, mat.linenWarm, -1.92, 0.468, cz, { cast: false });
}
// lumbar cushions
addBox(0.14, 0.38, 0.46, new THREE.MeshStandardMaterial({ color: 0x8ea3a6, roughness: 0.95 }), -2.1, 0.6, -0.55, { rz: 0.1 });
addBox(0.14, 0.36, 0.42, mat.linenWarm, -2.1, 0.59, -1.55, { rz: -0.06 });
addBox(0.14, 0.34, 0.4, new THREE.MeshStandardMaterial({ color: 0xb9c4c3, roughness: 0.95 }), -2.1, 0.58, -2.4, { rz: 0.08 });
solid(-2.34, -1.48, -2.88, 0.48, 0, 1.0);

// armchair by the window
function loungeChair(x, z, ry) {
  const g = new THREE.Group();
  const frameMat = mat.woodPale;
  const cushion = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.98 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.6), cushion);
  seat.position.y = 0.38;
  g.add(seat);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.6), frameMat);
  base.position.y = 0.28;
  g.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.12), cushion);
  back.position.set(0, 0.62, 0.28);
  back.rotation.x = -0.2;
  g.add(back);
  for (const sx of [-0.29, 0.29]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.62), frameMat);
    arm.position.set(sx, 0.5, 0);
    g.add(arm);
  }
  for (const [lx, lz] of [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.045), frameMat);
    leg.position.set(lx, 0.13, lz);
    g.add(leg);
  }
  g.position.set(x, 0.01, z);
  g.rotation.y = ry;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
}
loungeChair(-1.5, -3.55, -0.55);
solid(-1.95, -1.05, -4.0, -3.1, 0, 0.9);

// round coffee table
addCylinder(0.5, 0.5, 0.05, mat.woodPale, -0.72, 0.36, -1.35, 48);
addCylinder(0.27, 0.3, 0.33, mat.woodPale, -0.72, 0.17, -1.35, 36);
addCylinder(0.035, 0.045, 0.12, mat.ceramic, -0.86, 0.45, -1.4);
addBox(0.34, 0.028, 0.26, mat.linen, -0.55, 0.4, -1.2, { ry: 0.24 });
addBox(0.3, 0.018, 0.22, mat.woodPale, -0.55, 0.426, -1.2, { ry: 0.24, cast: false });
for (let i = 0; i < 4; i++) {
  addBox(0.008, 0.4 + i * 0.04, 0.008, mat.plant, -0.84 + i * 0.022, 0.68, -1.46, { rz: 0.07 * (i - 1.5), cast: false });
  for (let j = 0; j < 4; j++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mat.plant);
    leaf.scale.set(0.62, 0.2, 1);
    leaf.position.set(
      -0.84 + i * 0.022 + Math.sin(j * 1.3 + i) * 0.06,
      0.58 + j * 0.085 + i * 0.03,
      -1.46 + Math.cos(j * 1.1) * 0.04
    );
    leaf.rotation.z = Math.sin(j + i) * 0.5;
    leaf.castShadow = false;
    scene.add(leaf);
  }
}
solid(-1.25, -0.2, -1.9, -0.8, 0, 0.7);

// rug
addPlane(2.7, 2.1, new THREE.MeshStandardMaterial({ color: 0xc9baa6, roughness: 1 }), -1.0, 0.008, -1.4);
addPlane(2.4, 1.8, new THREE.MeshStandardMaterial({ color: 0xd8cbb9, roughness: 1 }), -1.0, 0.011, -1.4);

// projection screen on the right wall + wood panel
addBox(0.05, 2.6, 2.75, mat.panel, 2.375, 1.3, -1.45, { cast: false });
addBox(0.035, 1.22, 2.3, mat.black, 2.34, 1.72, -1.45, { cast: false });
addBox(0.012, 1.1, 2.18, new THREE.MeshStandardMaterial({ color: 0xded8cb, roughness: 0.66 }), 2.325, 1.72, -1.45, { cast: false });
addBox(0.03, 0.08, 2.2, mat.metalDark, 2.33, 1.14, -1.45, { cast: false });
// low console
addBox(0.36, 0.34, 2.1, mat.woodMid, 2.18, 0.17, -1.62);
addBox(0.38, 0.035, 2.14, mat.woodPale, 2.17, 0.36, -1.62);
addBox(0.14, 0.1, 0.14, mat.black, 2.05, 0.43, -2.2, { cast: false });
addBox(0.08, 0.02, 0.28, mat.black, 2.02, 0.4, -0.9, { cast: false });
solid(2.0, 2.4, -2.7, -0.48, 0, 0.5);

// floor lamp by the sofa
addCylinder(0.14, 0.16, 0.025, mat.metalDark, -2.1, 0.014, 0.9, 24);
addCylinder(0.014, 0.014, 1.58, mat.metalDark, -2.1, 0.8, 0.9, 12);
const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.3, 24, 1, true), mat.linen);
lampShade.material = mat.linen.clone();
lampShade.material.side = THREE.DoubleSide;
lampShade.position.set(-2.1, 1.62, 0.9);
scene.add(lampShade);
addCylinder(0.17, 0.17, 0.01, mat.glowSoft, -2.1, 1.48, 0.9, 24);
const floorLampLight = new THREE.PointLight(0xffdfb4, 4, 3.6, 2);
floorLampLight.position.set(-2.1, 1.55, 0.9);
scene.add(floorLampLight);

// two stools at the minibar counter
function stool(x, z) {
  addCylinder(0.17, 0.18, 0.045, mat.woodPale, x, 0.64, z, 24);
  addCylinder(0.02, 0.02, 0.62, mat.metalDark, x, 0.32, z, 12);
  addCylinder(0.115, 0.135, 0.02, mat.metalDark, x, 0.01, z, 20);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    addBox(0.014, 0.24, 0.014, mat.woodPale, x + Math.cos(a) * 0.1, 0.12, z + Math.sin(a) * 0.1, { cast: false });
  }
}
stool(-0.6, 1.3);
stool(-0.6, 1.95);
solid(-0.8, -0.4, 1.1, 2.15, 0, 0.7);

// warm pendant over the minibar
addCylinder(0.006, 0.006, 0.62, mat.metalDark, -0.78, 2.24, 1.6, 8);
addCylinder(0.11, 0.13, 0.09, mat.woodDark, -0.78, 1.9, 1.6, 20);
addCylinder(0.08, 0.08, 0.012, mat.glowSoft, -0.78, 1.855, 1.6, 20);
const barLight = new THREE.PointLight(0xffd8a8, 3.2, 3.2, 2);
barLight.position.set(-0.78, 1.78, 1.6);
scene.add(barLight);

/* --------------------------------------------------------------- entry / hall */

// stone entry floor
addPlane(2.3, 1.9, mat.tile, 0.3, 0.006, 3.35);

// entry door
addBox(1.04, 2.22, 0.1, mat.woodDark, 0.25, 1.11, 4.3);
const doorMat = new THREE.MeshStandardMaterial({ map: panelTex, color: 0xe8d2b4, roughness: 0.55 });
addBox(0.9, 2.12, 0.06, doorMat, 0.25, 1.08, 4.24);
addBox(0.76, 0.012, 0.008, mat.woodDark, 0.25, 0.62, 4.205, { cast: false });
addBox(0.76, 0.012, 0.008, mat.woodDark, 0.25, 1.94, 4.205, { cast: false });
addBox(0.012, 1.32, 0.008, mat.woodDark, -0.13, 1.28, 4.205, { cast: false });
addBox(0.012, 1.32, 0.008, mat.woodDark, 0.63, 1.28, 4.205, { cast: false });
addCylinder(0.018, 0.018, 0.13, mat.metalDark, -0.08, 1.04, 4.18, 16);
addBox(1.14, 0.1, 0.12, mat.woodDark, 0.25, 2.27, 4.3);
addBox(0.1, 2.32, 0.12, mat.woodDark, -0.32, 1.14, 4.3);
addBox(0.1, 2.32, 0.12, mat.woodDark, 0.82, 1.14, 4.3);

// minibar counter + open wardrobe on the corridor wall, forward of the bathroom door
addBox(0.38, 0.9, 1.2, mat.panel, -1.06, 0.45, 1.55);
addBox(0.42, 0.04, 1.26, mat.black, -1.05, 0.92, 1.55);
addBox(0.3, 0.55, 0.42, mat.black, -1.08, 0.3, 1.05, { cast: false }); // mini fridge
addCylinder(0.08, 0.09, 0.14, mat.ceramic, -1.12, 1.01, 1.35, 20);
addCylinder(0.045, 0.05, 0.1, mat.ceramic, -1.12, 0.99, 1.83, 16);
addBox(0.2, 0.26, 0.03, mat.mirror, -1.25, 1.72, 1.6, { cast: false });
// open wardrobe niche
addBox(0.02, 1.9, 0.78, mat.panel, -1.3, 1.85, 2.55, { cast: false });
addBox(0.42, 1.9, 0.02, mat.panel, -1.09, 1.85, 2.16, { cast: false });
addBox(0.42, 1.9, 0.02, mat.panel, -1.09, 1.85, 2.94, { cast: false });
addBox(0.4, 0.03, 0.78, mat.woodPale, -1.09, 0.95, 2.55);
addBox(0.4, 0.03, 0.78, mat.woodPale, -1.09, 1.95, 2.55);
addBox(0.32, 0.6, 0.05, mat.linen, -1.12, 1.55, 2.55, { cast: false }); // robe
addBox(0.3, 0.03, 0.2, mat.linen, -1.12, 1.0, 2.55, { cast: false }); // slippers
solid(-1.32, -0.84, 0.88, 2.98, 0, 2.9);

// console under the stair landing
addBox(0.3, 0.85, 0.9, mat.panel, 1.2, 0.43, 3.7);
addBox(0.32, 0.035, 0.94, mat.woodPale, 1.2, 0.87, 3.7);
addBox(0.05, 2.1, 0.06, mat.woodMid, 1.34, 1.05, 4.26);
solid(1.0, 1.4, 3.2, 4.2, 0, 1.0);

// wall art by the door
addBox(0.42, 0.56, 0.025, mat.woodDark, 0.9, 1.62, 4.28, { cast: false });
addBox(0.34, 0.48, 0.012, mat.linen, 0.9, 1.62, 4.26, { cast: false });
addBox(0.28, 0.16, 0.006, new THREE.MeshStandardMaterial({ color: 0x8aa5ae, roughness: 0.9 }), 0.9, 1.53, 4.252, { cast: false });
addBox(0.28, 0.04, 0.006, new THREE.MeshStandardMaterial({ color: 0xc9b79c, roughness: 0.95 }), 0.9, 1.43, 4.252, { cast: false });

/* ------------------------------------------------------------------ bathroom */

const bw = mat.tile;
const bathX0 = -2.4;
const bathX1 = -1.3;
const bathZ0 = 2.35;
const bathZ1 = 4.3;

// walls (door opening on x=-1.3 between z 3.42 and 4.12)
addBox(0.1, 2.55, 1.1, bw, bathX1, 1.27, 2.9);
addBox(0.1, 2.55, 0.2, bw, bathX1, 1.27, 4.22);
addBox(1.1, 2.55, 0.1, bw, -1.85, 1.27, bathZ0);
addPlane(1.1, 1.95, mat.tile, -1.85, 0.004, 3.32);
addPlane(1.1, 1.95, mat.ceiling, -1.85, 2.55, 3.32, Math.PI / 2);
solid(-2.4, -1.3, 2.28, 2.42, 0, 2.55);
solid(-1.38, -1.24, 2.35, 3.42, 0, 2.55);
solid(-1.38, -1.24, 4.12, 4.3, 0, 2.55);

// doorway trim
addBox(0.06, 2.2, 0.05, mat.woodMid, -1.28, 1.1, 3.42, { cast: false });
addBox(0.06, 2.2, 0.05, mat.woodMid, -1.28, 1.1, 4.12, { cast: false });

// vanity along the rear wall
addBox(0.95, 0.08, 0.44, mat.black, -1.83, 0.86, 4.08);
addBox(0.5, 0.12, 0.3, mat.ceramic, -1.83, 0.96, 4.08);
addCylinder(0.016, 0.016, 0.14, mat.metal, -1.83, 1.07, 4.15, 12);
addBox(0.92, 0.8, 0.025, mat.mirror, -1.83, 1.62, 4.27, { cast: false });
addBox(0.98, 0.025, 0.03, mat.glow, -1.83, 2.06, 4.25, { cast: false });
solid(-2.34, -1.32, 3.84, 4.3, 0, 1.0);

// shower at the front
addBox(0.02, 1.95, 0.9, mat.glassRail, -1.38, 0.98, 2.85, { cast: false });
addCylinder(0.018, 0.018, 0.46, mat.metal, -2.15, 1.9, 2.72, 12);
addBox(0.14, 0.02, 0.14, mat.metal, -2.15, 2.14, 2.72, { cast: false });
addBox(0.02, 0.02, 0.5, mat.metal, -2.2, 1.0, 2.72, { cast: false });
solid(-1.44, -1.32, 2.38, 3.3, 0, 2.0);

// toilet
addBox(0.38, 0.36, 0.52, mat.ceramic, -2.15, 0.21, 3.6);
addBox(0.38, 0.42, 0.14, mat.ceramic, -2.15, 0.57, 3.82);
solid(-2.4, -1.9, 3.3, 3.9, 0, 0.9);

// towels
addBox(0.6, 0.02, 0.02, mat.metal, -1.95, 1.45, 4.24, { cast: false });
addBox(0.24, 0.55, 0.05, mat.linen, -2.05, 1.16, 4.24, { cast: false });
addBox(0.24, 0.55, 0.05, mat.linen, -2.32, 1.16, 4.24, { cast: false });

/* ------------------------------------------------------------------ upstairs */

const bedMat = mat.bedding;
const bedX = -1.35;
const bedZ = 2.35;
const upperY = ROOM.floor2;

// pale oak wainscot along the left wall
addBox(0.04, 0.98, 7.0, mat.woodPale, -2.36, upperY + 0.49, -0.15);
addBox(0.055, 0.035, 7.05, mat.woodMid, -2.345, upperY + 0.985, -0.15, { cast: false });

// bed: headboard against the left wall, foot toward the stair side
addBox(2.0, 0.3, 1.82, mat.woodMid, bedX, upperY + 0.15, bedZ);
addBox(1.94, 0.2, 1.76, bedMat, bedX, upperY + 0.4, bedZ);
addBox(1.5, 0.09, 1.68, mat.blanket, bedX + 0.22, upperY + 0.55, bedZ);
addBox(1.56, 0.04, 0.44, mat.linenWarm, bedX + 0.2, upperY + 0.6, bedZ + 0.6);
addBox(0.1, 1.04, 1.92, mat.woodMid, -2.3, upperY + 0.58, bedZ);
// taupe throw across the foot
addBox(0.62, 0.03, 1.72, new THREE.MeshStandardMaterial({ color: 0xb7a68d, roughness: 1 }), bedX + 0.62, upperY + 0.605, bedZ, { cast: false });
addBox(0.62, 0.006, 0.06, mat.linenWarm, bedX + 0.62, upperY + 0.62, bedZ - 0.78, { cast: false });
addBox(0.62, 0.006, 0.06, mat.linenWarm, bedX + 0.62, upperY + 0.62, bedZ + 0.78, { cast: false });

function pillow(x, z, ry = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.66), mat.linen);
  body.castShadow = true;
  g.add(body);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.62), mat.bedding);
  seam.position.y = 0.08;
  g.add(seam);
  g.position.set(x, upperY + 0.64, z);
  g.rotation.y = ry;
  scene.add(g);
}
pillow(-2.02, bedZ - 0.44, 0.08);
pillow(-2.02, bedZ + 0.44, -0.08);

// under-bed glow
addBox(2.0, 0.016, 0.02, mat.glow, bedX, upperY + 0.02, bedZ - 0.9, { cast: false });
addBox(2.0, 0.016, 0.02, mat.glow, bedX, upperY + 0.02, bedZ + 0.9, { cast: false });
addBox(0.02, 0.016, 1.82, mat.glow, bedX + 1.0, upperY + 0.02, bedZ, { cast: false });
solid(-2.4, -0.3, 1.4, 3.3, upperY, upperY + 0.95);

// nightstand between the bed and the daybed
addBox(0.42, 0.42, 0.42, mat.panel, -2.06, upperY + 0.21, 1.08);
addCylinder(0.09, 0.1, 0.16, mat.ceramic, -2.06, upperY + 0.52, 1.08, 24);
const bedsideShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.15, 20, 1, true), mat.linen);
bedsideShade.material = mat.linen.clone();
bedsideShade.material.side = THREE.DoubleSide;
bedsideShade.position.set(-2.06, upperY + 0.67, 1.08);
scene.add(bedsideShade);
addCylinder(0.09, 0.09, 0.008, mat.glowSoft, -2.06, upperY + 0.61, 1.08, 20);
const bedsideLight = new THREE.PointLight(0xffd7a2, 2.2, 2.4, 2);
bedsideLight.position.set(-2.0, upperY + 0.7, 1.1);
scene.add(bedsideLight);
solid(-2.34, -1.8, 0.84, 1.32, upperY, upperY + 0.6);

// long built-in daybed, from the headboard wall to the sea window
addBox(0.86, 0.2, 4.52, mat.woodMid, -1.91, upperY + 0.1, -1.54);
addBox(0.8, 0.2, 4.44, mat.fabric, -1.89, upperY + 0.31, -1.54);
addBox(0.18, 0.5, 4.46, mat.fabric, -2.26, upperY + 0.6, -1.54);
addBox(0.78, 0.36, 0.16, mat.fabric, -1.89, upperY + 0.44, 0.64);
addBox(0.78, 0.36, 0.16, mat.fabric, -1.89, upperY + 0.44, -3.72);
for (const cz of [-2.7, -1.9, -1.1, -0.3]) {
  addBox(0.78, 0.012, 0.012, mat.linenWarm, -1.89, upperY + 0.415, cz, { cast: false });
}
addBox(0.14, 0.36, 0.46, new THREE.MeshStandardMaterial({ color: 0x8ea3a6, roughness: 0.95 }), -2.12, upperY + 0.62, -2.6, { rz: 0.06 });
addBox(0.14, 0.34, 0.42, mat.linenWarm, -2.12, upperY + 0.61, -1.9, { rz: -0.05 });
addBox(0.14, 0.34, 0.42, mat.linenWarm, -2.12, upperY + 0.61, -3.1, { rz: 0.08 });
addBox(0.26, 0.03, 0.2, new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.95 }), -1.86, upperY + 0.44, -1.25, { ry: 0.18 });
solid(-2.4, -1.46, -3.86, 0.78, upperY, upperY + 0.95);

// round side table between the daybed and the tub
addCylinder(0.26, 0.26, 0.035, mat.woodPale, -0.88, upperY + 0.48, -3.0, 36);
addCylinder(0.05, 0.08, 0.32, mat.woodMid, -0.88, upperY + 0.3, -3.0, 20);
addCylinder(0.18, 0.2, 0.02, mat.woodMid, -0.88, upperY + 0.14, -3.0, 24);
addBox(0.26, 0.03, 0.2, mat.linen, -0.9, upperY + 0.51, -3.02, { ry: 0.28 });
addCylinder(0.045, 0.055, 0.14, mat.ceramic, -0.82, upperY + 0.57, -2.96, 16);
for (let i = 0; i < 4; i++) {
  addBox(0.007, 0.26 + i * 0.03, 0.007, mat.plant, -0.82, upperY + 0.72, -2.96, { rz: 0.08 * (i - 1.5), cast: false });
}
solid(-1.16, -0.6, -3.28, -2.72, upperY, upperY + 0.55);

// freestanding bathtub on a pale oak platform, in front of the sea window
addBox(1.7, 0.12, 1.55, mat.woodMid, 0.75, upperY + 0.06, -3.35);
addBox(1.74, 0.025, 1.59, mat.woodPale, 0.75, upperY + 0.13, -3.35);
const tubMat = new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.3 });
const tub = new THREE.Group();
const tubShell = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.49, 0.56, 40, 1, true), tubMat);
tubShell.position.y = 0.28;
tubShell.castShadow = true;
tub.add(tubShell);
const tubBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 40), tubMat);
tubBottom.position.y = 0.045;
tub.add(tubBottom);
const tubRim = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.03, 12, 48), tubMat);
tubRim.rotation.x = Math.PI / 2;
tubRim.position.y = 0.56;
tub.add(tubRim);
const tubWaterMat = new THREE.MeshPhysicalMaterial({
  color: 0xcfe4e6, transparent: true, opacity: 0.42, roughness: 0.08, side: THREE.DoubleSide,
});
const tubWater = new THREE.Mesh(new THREE.CircleGeometry(0.49, 40), tubWaterMat);
tubWater.rotation.x = -Math.PI / 2;
tubWater.position.y = 0.43;
tub.add(tubWater);
const tubTray = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.16), mat.woodPale);
tubTray.position.set(0.02, 0.6, 0.02);
tub.add(tubTray);
tub.position.set(0.92, upperY + 0.14, -3.35);
tub.scale.set(1.18, 1, 0.8);
scene.add(tub);
solid(0.0, 1.62, -4.14, -2.56, upperY, upperY + 0.78);

// floor-standing bath filler
addCylinder(0.018, 0.018, 1.1, mat.metal, 1.33, upperY + 0.67, -3.36, 12);
addBox(0.3, 0.024, 0.03, mat.metal, 1.19, upperY + 1.2, -3.36, { rz: -0.12 });
addCylinder(0.02, 0.02, 0.24, mat.metal, 1.05, upperY + 1.08, -3.36, 12);

// rug between the bed and the stairwell
addPlane(1.6, 2.4, new THREE.MeshStandardMaterial({ color: 0xcfc1ac, roughness: 1 }), 0.35, upperY + 0.012, 1.9);
addPlane(1.4, 2.2, new THREE.MeshStandardMaterial({ color: 0xded2c1, roughness: 1 }), 0.35, upperY + 0.016, 1.9);

// wood wainscot and a doorway on the rear wall
addBox(2.1, 0.9, 0.03, mat.woodPale, -1.3, upperY + 0.45, 4.285, { cast: false });
addBox(1.72, 0.9, 0.03, mat.woodPale, 1.5, upperY + 0.45, 4.285, { cast: false });
addBox(2.12, 0.035, 0.05, mat.woodMid, -1.3, upperY + 0.915, 4.28, { cast: false });
addBox(1.74, 0.035, 0.05, mat.woodMid, 1.5, upperY + 0.915, 4.28, { cast: false });
addBox(0.88, 2.12, 0.08, mat.woodDark, 0.24, upperY + 1.06, 4.3);
addBox(0.78, 2.04, 0.045, doorMat, 0.24, upperY + 1.02, 4.25);
addBox(0.68, 0.012, 0.006, mat.woodDark, 0.24, upperY + 0.45, 4.225, { cast: false });
addBox(0.68, 0.012, 0.006, mat.woodDark, 0.24, upperY + 1.55, 4.225, { cast: false });
addCylinder(0.016, 0.016, 0.12, mat.metalDark, 0.56, upperY + 1.0, 4.22, 12);
addBox(0.82, 0.05, 0.1, mat.woodDark, 0.24, upperY + 2.17, 4.3);

// wall art above the headboard
addBox(0.03, 0.62, 1.26, mat.woodDark, -2.36, upperY + 1.5, 2.35, { cast: false });
addBox(0.012, 0.54, 1.18, mat.linen, -2.34, upperY + 1.5, 2.35, { cast: false });
addBox(0.006, 0.14, 1.18, new THREE.MeshStandardMaterial({ color: 0x8fa9b3, roughness: 0.9 }), -2.333, upperY + 1.45, 2.35, { cast: false });
addBox(0.006, 0.035, 1.18, new THREE.MeshStandardMaterial({ color: 0xcfbfa5, roughness: 0.95 }), -2.333, upperY + 1.33, 2.35, { cast: false });

// recessed ceiling lights upstairs
for (const [dx, dz] of [[-1.3, -2.7], [0.5, -2.7], [-1.3, 1.0], [0.5, 1.0], [-1.1, 3.1], [1.8, 3.0]]) {
  addCylinder(0.065, 0.065, 0.01, mat.metalDark, dx, 5.19, dz, 18);
  addCylinder(0.045, 0.045, 0.008, mat.glowSoft, dx, 5.182, dz, 18);
}

/* ------------------------------------------------------------ dust particles */

const dustCount = 180;
const dustGeo = new THREE.BufferGeometry();
const dustPositions = new Float32Array(dustCount * 3);
const dustSeeds = [];
for (let i = 0; i < dustCount; i++) {
  dustPositions[i * 3] = -2.2 + Math.random() * 4.4;
  dustPositions[i * 3 + 1] = 0.3 + Math.random() * 4.7;
  dustPositions[i * 3 + 2] = -4.1 + Math.random() * 8.2;
  dustSeeds.push(Math.random() * Math.PI * 2);
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xfff1d2,
  size: 0.009,
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const dust = new THREE.Points(dustGeo, dustMat);
scene.add(dust);

/* ------------------------------------------------------------------- player */

const state = {
  x: 0.2,
  z: -0.6,
  y: 0,
  yaw: 0,
  pitch: -0.03,
  camY: EYE,
  floor: 0,
  onStairs: false,
  moving: 0,
};

const keys = new Set();
const joystickInput = new THREE.Vector2();
const velocity = new THREE.Vector2();
let entered = false;
let pointerLocked = false;
let dragging = false;
let lastPointer = { x: 0, y: 0 };
let activeTouchLook = null;

function stairT(x, z) {
  if (x > STAIR.x0 + 0.04 && x < STAIR.x1 - 0.04 && z > STAIR.z0 - 0.02 && z < STAIR.z1 + 0.02) {
    return THREE.MathUtils.clamp((z - STAIR.z0) / (STAIR.z1 - STAIR.z0), 0, 1);
  }
  return null;
}

function updateFloorState() {
  const t = stairT(state.x, state.z);
  if (t !== null) {
    state.onStairs = true;
    state.y = t * STAIR.rise;
    return;
  }
  if (state.onStairs) {
    state.onStairs = false;
    if (state.z > STAIR.z1 - 0.06) state.floor = 1;
    else if (state.z < STAIR.z0 + 0.06) state.floor = 0;
  }
  state.y = state.floor === 1 ? ROOM.floor2 : 0;
}

function collides(x, z) {
  const feet = state.y;
  for (const c of colliders) {
    if (feet + 1.5 < c.y0 || feet + 0.12 > c.y1) continue;
    const nx = Math.max(c.x0, Math.min(x, c.x1));
    const nz = Math.max(c.z0, Math.min(z, c.z1));
    const dx = x - nx;
    const dz = z - nz;
    if (dx * dx + dz * dz < PLAYER_R * PLAYER_R) return true;
  }
  return false;
}

function tryMove(dx, dz) {
  const nx = state.x + dx;
  if (!collides(nx, state.z)) state.x = nx;
  const nz = state.z + dz;
  if (!collides(state.x, nz)) state.z = nz;
}

function updatePlayer(dt) {
  if (!entered) return;
  if (!document.getElementById('help-panel').hidden) return;

  let ix = 0;
  let iz = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;

  ix += joystickInput.x;
  iz += joystickInput.y;
  const len = Math.hypot(ix, iz);
  if (len > 1) {
    ix /= len;
    iz /= len;
  }

  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.35 : 1.85;
  const sin = Math.sin(state.yaw);
  const cos = Math.cos(state.yaw);
  const targetX = (cos * ix - sin * iz) * speed;
  const targetZ = (-sin * ix - cos * iz) * speed;
  const smooth = 1 - Math.exp(-10 * dt);
  velocity.x += (targetX - velocity.x) * smooth;
  velocity.y += (targetZ - velocity.y) * smooth;

  if (Math.abs(velocity.x) + Math.abs(velocity.y) > 0.01) {
    tryMove(velocity.x * dt, velocity.y * dt);
    updateFloorState();
  } else {
    updateFloorState();
  }

  state.moving += (Math.min(1, Math.hypot(velocity.x, velocity.y) / 1.8) - state.moving) * Math.min(1, dt * 8);
  const bob = Math.sin(performance.now() * 0.011) * 0.013 * state.moving;

  const targetCamY = state.y + EYE;
  state.camY += (targetCamY - state.camY) * Math.min(1, dt * 14);

  camera.position.set(state.x, state.camY + bob, state.z);
  camera.rotation.y = state.yaw;
  camera.rotation.x = state.pitch;
}

/* -------------------------------------------------------------------- input */

function onKeyDown(e) {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
    keys.add(e.code);
    e.preventDefault();
  }
  if (e.code === 'KeyH' && entered) toggleHelp();
  if (e.code === 'Escape' && !document.getElementById('help-panel').hidden) closeHelp();
}
function onKeyUp(e) {
  keys.delete(e.code);
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('click', () => {
  if (!entered || isTouch) return;
  if (!pointerLocked) {
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (err) {
      /* ignore */
    }
  }
});

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
  document.body.classList.toggle('pointer-locked', pointerLocked);
});

document.addEventListener('mousemove', (e) => {
  if (!entered) return;
  if (pointerLocked) {
    state.yaw -= e.movementX * 0.0021;
    state.pitch -= e.movementY * 0.0021;
  } else if (dragging) {
    state.yaw -= (e.clientX - lastPointer.x) * 0.0042;
    state.pitch -= (e.clientY - lastPointer.y) * 0.0042;
    lastPointer = { x: e.clientX, y: e.clientY };
  }
  state.pitch = THREE.MathUtils.clamp(state.pitch, -1.28, 1.28);
});

canvas.addEventListener('pointerdown', (e) => {
  if (!entered) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  dragging = true;
  lastPointer = { x: e.clientX, y: e.clientY };
  if (e.pointerType !== 'mouse') {
    activeTouchLook = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse' || e.pointerId === activeTouchLook) {
    dragging = false;
    activeTouchLook = null;
  }
});

window.addEventListener('pointercancel', (e) => {
  if (e.pointerType === 'mouse' || e.pointerId === activeTouchLook) {
    dragging = false;
    activeTouchLook = null;
  }
});

// touch joystick
const joystick = document.getElementById('joystick');
const knob = document.getElementById('joystick-knob');
let joyPointer = null;

function updateJoystick(e) {
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = rect.width * 0.36;
  let dx = (e.clientX - cx) / radius;
  let dy = (e.clientY - cy) / radius;
  const len = Math.hypot(dx, dy);
  if (len > 1) {
    dx /= len;
    dy /= len;
  }
  joystickInput.set(dx, -dy);
  knob.style.transform = `translate(${dx * radius}px, ${dy * radius}px)`;
}

function resetJoystick() {
  joystickInput.set(0, 0);
  knob.style.transform = '';
  joyPointer = null;
}

joystick.addEventListener('pointerdown', (e) => {
  joyPointer = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  updateJoystick(e);
});

joystick.addEventListener('pointermove', (e) => {
  if (e.pointerId === joyPointer) updateJoystick(e);
});

joystick.addEventListener('pointerup', (e) => {
  if (e.pointerId === joyPointer) resetJoystick();
});

joystick.addEventListener('pointercancel', resetJoystick);

/* --------------------------------------------------------------- UI actions */

const enterScreen = document.getElementById('enter');
const enterBtn = document.getElementById('enter-btn');
const helpPanel = document.getElementById('help-panel');
const soundBtn = document.getElementById('sound-btn');
const hint = document.getElementById('hint');

function enterRoom() {
  if (entered) return;
  entered = true;
  document.body.classList.add('entered');
  enterScreen.setAttribute('aria-hidden', 'true');
  if (!isTouch) {
    setTimeout(() => {
      try {
        const p = canvas.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
      } catch (err) {
        /* pointer lock is optional */
      }
    }, 380);
  }
  setTimeout(() => document.body.classList.add('hint-hidden'), 12000);
}

enterBtn.addEventListener('click', enterRoom);

document.getElementById('help-btn').addEventListener('click', () => {
  toggleHelp();
});

document.getElementById('help-close').addEventListener('click', closeHelp);
helpPanel.addEventListener('click', (e) => {
  if (e.target === helpPanel) closeHelp();
});

function toggleHelp() {
  if (helpPanel.hidden) {
    helpPanel.hidden = false;
    keys.clear();
    velocity.set(0, 0);
    if (document.pointerLockElement) document.exitPointerLock();
  } else {
    closeHelp();
  }
}
function closeHelp() {
  helpPanel.hidden = true;
  if (entered && !isTouch && !pointerLocked) {
    canvas.requestPointerLock();
  }
}

/* --------------------------------------------------------------------- audio */

let audio = null;

function buildAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const seconds = 4;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 620;
  lowpass.Q.value = 0.4;

  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 90;

  const gain = ctx.createGain();
  gain.gain.value = 0.0;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);

  src.connect(lowpass);
  lowpass.connect(highpass);
  highpass.connect(gain);
  gain.connect(ctx.destination);

  src.start();
  lfo.start();

  return { ctx, gain, on: false };
}

function toggleSound() {
  if (!audio) audio = buildAudio();
  if (!audio) return;
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  audio.on = !audio.on;
  const now = audio.ctx.currentTime;
  audio.gain.gain.cancelScheduledValues(now);
  audio.gain.gain.setTargetAtTime(audio.on ? 0.075 : 0.0, now, 0.6);
  soundBtn.classList.toggle('sound-on', audio.on);
  soundBtn.classList.toggle('sound-off', !audio.on);
  soundBtn.setAttribute('aria-label', audio.on ? '关闭海浪声' : '开启海浪声');
}

soundBtn.classList.add('sound-off');
soundBtn.addEventListener('click', toggleSound);

/* ------------------------------------------------------------------- resize */

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);

/* -------------------------------------------------------------------- frame */

const clock = new THREE.Clock();
const dustBase = dustGeo.attributes.position.array.slice();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  updatePlayer(dt);

  seaMat.uniforms.uTime.value += dt;
  const t = performance.now() * 0.001;
  const pos = dustGeo.attributes.position;
  for (let i = 0; i < dustCount; i++) {
    pos.array[i * 3] = dustBase[i * 3] + Math.sin(t * 0.08 + dustSeeds[i]) * 0.12;
    pos.array[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(t * 0.11 + dustSeeds[i] * 1.7) * 0.18;
    pos.array[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(t * 0.06 + dustSeeds[i]) * 0.1;
  }
  pos.needsUpdate = true;

  renderer.render(scene, camera);
}

updateFloorState();
camera.position.set(state.x, state.camY, state.z);
camera.rotation.y = state.yaw;
camera.rotation.x = state.pitch;

// first frame, then reveal the enter screen
renderer.render(scene, camera);
requestAnimationFrame(() => {
  document.body.classList.add('ready');
  animate();
});

// expose a tiny debug hook for development
window.__room = { scene, camera, state, colliders, renderer };
