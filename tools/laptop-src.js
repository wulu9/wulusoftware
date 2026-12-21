// Laptop cinemático 3D do hero (Three.js + GSAP). Canvas transparente dentro de #nbStage.
// Opções (defina em js/config.js se quiser):
//   window.WULU_LAPTOP_URL   -> endereço de um site para aparecer (interactivo) no ecrã; vazio = ecrã desenhado da Wulu Software
//   window.WULU_LAPTOP_SPEED -> velocidade da animação (1 = original de ~13,5 s; por omissão 1)
import * as THREE from 'three';
import { gsap } from 'gsap';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const stage = document.getElementById('nbStage');
const canvas = document.getElementById('nbCanvas');
if (stage && canvas) init(); else if (stage) stage.classList.add("nb-fallback");

function init() {
const SCREEN_URL = (window.WULU_LAPTOP_URL || '').trim();
const SPEED = window.WULU_LAPTOP_SPEED || 1;
// A animação principal arranca sempre sozinha (mesmo com "reduzir movimento" no sistema, comum no Windows).
// Com "reduzir movimento" só se desliga o leve balanço da câmara.
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;

/* ============ 1. RENDERER (alpha) ============ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) { stage.classList.add('nb-fallback'); return; }
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1.4, 0.1, 60);
scene.add(camera);

const camBase  = { x: 1.35, y: 1.2,  z: 6.0 };
const lookBase = { x: 0,    y: 0.85, z: 0 };

/* ============ 2. LUZES ============ */
const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
key.position.set(3.5, 6, 4);
key.castShadow = true;
const sm = small ? 1024 : 2048;
key.shadow.mapSize.set(sm, sm);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, far: 20 });
key.shadow.bias = -0.0004; key.shadow.radius = 6;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9cc4ff, 2.2);
rim.position.set(-4, 3, -3);
scene.add(rim);
scene.add(new THREE.AmbientLight(0xbfd0e8, 0.35));

const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ opacity: 0.32 }));
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

/* ============ 3. MATERIAIS ============ */
const aluDark  = new THREE.MeshStandardMaterial({ color: 0x5b626e, metalness: 0.78, roughness: 0.36 });
const aluEdge  = new THREE.MeshStandardMaterial({ color: 0x8a92a3, metalness: 0.9,  roughness: 0.24 });
const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.6,  roughness: 0.4 });
const keyMat   = new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.3,  roughness: 0.55, emissive: 0x9cc8ff, emissiveIntensity: 0 });
const portMat  = new THREE.MeshStandardMaterial({ color: 0x0c0e12, metalness: 0.8,  roughness: 0.45 });

/* ============ 4. LAPTOP ============ */
const laptop = new THREE.Group();
scene.add(laptop);

const base = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.12, 2.2, 4, 0.045), aluDark);
base.position.y = 0.06; base.castShadow = base.receiveShadow = true;
laptop.add(base);
const trim = new THREE.Mesh(new RoundedBoxGeometry(3.22, 0.02, 2.22, 2, 0.01), aluEdge);
trim.position.y = 0.115;
laptop.add(trim);

const keyGeo = new THREE.BoxGeometry(0.172, 0.02, 0.172);
const rows = [13, 13, 12, 12];
const bottomRow = [0.26, 0.26, 0.92, 0.26, 0.26];
const totalKeys = rows.reduce((a, b) => a + b, 0) + bottomRow.length;
const keyboard = new THREE.InstancedMesh(keyGeo, keyMat, totalKeys);
keyboard.castShadow = true;
{
  const d = new THREE.Object3D();
  let i = 0;
  rows.forEach((n, r) => {
    const pitch = 2.42 / n;
    for (let c = 0; c < n; c++) {
      d.position.set(-1.21 + pitch * (c + 0.5) + pitch * 0.07, 0.121, -0.78 + r * 0.235);
      d.scale.setScalar(1); d.updateMatrix();
      keyboard.setMatrixAt(i++, d.matrix);
    }
  });
  const widths = bottomRow.map(w => w / 0.172);
  const pitch = 2.42 / widths.reduce((a, b) => a + b, 0);
  let x = -1.21;
  bottomRow.forEach(w => {
    const uw = w / 0.172;
    d.position.set(x + pitch * uw / 2, 0.121, -0.78 + 4 * 0.235);
    d.scale.set(uw * 0.94, 1, 1); d.updateMatrix();
    keyboard.setMatrixAt(i++, d.matrix);
    x += pitch * uw;
  });
  keyboard.instanceMatrix.needsUpdate = true;
}
laptop.add(keyboard);

const touchpad = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.012, 0.52, 2, 0.02),
  new THREE.MeshStandardMaterial({ color: 0x33383f, metalness: 0.85, roughness: 0.28 }));
touchpad.position.set(0, 0.122, 0.62); touchpad.receiveShadow = true;
laptop.add(touchpad);

[[-0.35, 0.22], [0.35, 0.22]].forEach(([z, len]) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.032, len), portMat);
  p.position.set(-1.608, 0.065, z); laptop.add(p);
});
const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.032, 0.14), portMat);
p2.position.set(1.608, 0.065, -0.3); laptop.add(p2);

const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.62, 24), aluEdge);
hinge.rotation.z = Math.PI / 2; hinge.position.set(0, 0.14, -1.08); hinge.castShadow = true;
laptop.add(hinge);
[-1.31, 1.31].forEach(x => {
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 20), aluDark);
  cap.rotation.z = Math.PI / 2; cap.position.set(x, 0.14, -1.08); laptop.add(cap);
});

const CLOSED = Math.PI / 2;
const OPEN = Math.PI / 2 - THREE.MathUtils.degToRad(107);
const lid = new THREE.Group();
lid.position.set(0, 0.17, -1.06); lid.rotation.x = CLOSED;
laptop.add(lid);

const lidBody = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.05, 0.07, 4, 0.035), aluDark);
lidBody.position.set(0, 1.025, 0); lidBody.castShadow = lidBody.receiveShadow = true;
lid.add(lidBody);
const logo = new THREE.Mesh(new THREE.CircleGeometry(0.11, 40),
  new THREE.MeshStandardMaterial({ color: 0xd8dee8, metalness: 1, roughness: 0.15 }));
logo.position.set(0, 1.05, -0.037); logo.rotation.y = Math.PI;
lid.add(logo);
const bezel = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.92, 0.03, 3, 0.02), bezelMat);
bezel.position.set(0, 1.03, 0.038); lid.add(bezel);
const webcam = new THREE.Mesh(new THREE.CircleGeometry(0.008, 12), new THREE.MeshBasicMaterial({ color: 0x222a38 }));
webcam.position.set(0, 1.955, 0.054); lid.add(webcam);

/* ============ 5. ECRÃ ============ */
const scrW = 1024, scrH = 640;
const off = document.createElement('canvas'); off.width = scrW; off.height = scrH;
const screenCanvas = document.createElement('canvas'); screenCanvas.width = scrW; screenCanvas.height = scrH;
const sctx = screenCanvas.getContext('2d');
const ACCENT = '#38e1c6', ACCENT2 = '#4f7cff';

function drawWebsite() {
  const g = off.getContext('2d');
  const F = 'Inter, "Segoe UI", system-ui, sans-serif';
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  g.textBaseline = 'middle'; g.textAlign = 'left';
  // fundo azul-marinho da marca
  g.fillStyle = '#01162D'; g.fillRect(0, 0, scrW, scrH);
  const rg = g.createRadialGradient(860, 130, 10, 860, 130, 420);
  rg.addColorStop(0, 'rgba(236,182,55,.22)'); rg.addColorStop(1, 'rgba(236,182,55,0)');
  g.fillStyle = rg; g.fillRect(0, 0, scrW, scrH);
  // barra de navegação
  g.strokeStyle = '#1E3A5C'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 76); g.lineTo(scrW, 76); g.stroke();
  g.strokeStyle = '#ECB637'; g.lineWidth = 3.5; g.beginPath();
  [[44,30],[54,50],[62,30],[70,50],[80,30]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke();
  g.fillStyle = '#E9EDF3'; g.font = '800 20px ' + F; g.fillText('WULU', 96, 39);
  g.fillStyle = '#ECB637'; g.fillText('SOFTWARE', 156, 39);
  g.fillStyle = '#8D9BB0'; g.font = '500 15px ' + F;
  ['Início', 'Serviços', 'Projectos', 'Contacto'].forEach((t, i) => g.fillText(t, 520 + i * 100, 39));
  g.fillStyle = '#ECB637'; rr(scrW - 214, 20, 172, 38, 4); g.fill();
  g.fillStyle = '#01162D'; g.font = '700 14px ' + F; g.textAlign = 'center';
  g.fillText('Solicitar orçamento', scrW - 128, 39); g.textAlign = 'left';
  // texto principal
  g.fillStyle = '#ECB637'; g.font = '600 15px ' + F; g.fillText('Wulu / Digital Technology', 60, 140);
  g.fillStyle = '#E9EDF3'; g.font = '800 44px ' + F;
  g.fillText('Transformamos ideias', 58, 204); g.fillText('em experiências', 58, 256);
  g.fillStyle = '#ECB637'; g.fillText('digitais extraordinárias.', 58, 308);
  g.fillStyle = '#8D9BB0'; g.font = '400 17px ' + F;
  g.fillText('Soluções tecnológicas para empresas e particulares.', 60, 366);
  g.fillStyle = '#ECB637'; rr(60, 410, 190, 50, 4); g.fill();
  g.fillStyle = '#01162D'; g.font = '700 15px ' + F; g.textAlign = 'center'; g.fillText('Explorar soluções', 155, 435);
  g.strokeStyle = '#1E3A5C'; g.lineWidth = 2; rr(266, 410, 190, 50, 4); g.stroke();
  g.fillStyle = '#E9EDF3'; g.fillText('Solicitar orçamento', 361, 435); g.textAlign = 'left';
  // módulos reais da Wulu
  [['WC-SW001', 'Software'], ['WC-WB002', 'Websites'], ['WC-HS003', 'Hospedagem'], ['WC-SEC004', 'Segurança']].forEach(([code, name], i) => {
    const x = 560 + (i % 2) * 212, y = 130 + Math.floor(i / 2) * 150;
    g.fillStyle = '#0A2038'; rr(x, y, 196, 130, 6); g.fill();
    g.strokeStyle = '#1E3A5C'; g.lineWidth = 1.5; rr(x, y, 196, 130, 6); g.stroke();
    g.fillStyle = '#ECB637'; g.font = '600 13px ' + F; g.fillText(code, x + 20, y + 34);
    g.fillStyle = '#E9EDF3'; g.font = '700 22px ' + F; g.fillText(name, x + 20, y + 78);
    g.fillStyle = '#ECB637'; g.fillRect(x + 20, y + 100, 36, 3);
  });
  g.fillStyle = '#8D9BB0'; g.font = '500 14px ' + F;
  g.fillText('Inovação  ·  Qualidade  ·  Segurança  ·  Confiança  ·  Transparência', 60, 566);
}
drawWebsite();

const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const SCREEN_W = 2.86, SCREEN_H = 1.7875;
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
  new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screenMesh.position.set(0, 1.03, 0.0545);
lid.add(screenMesh);
const glow = new THREE.PointLight(0xbfe0ff, 0, 4.5, 1.8);
glow.position.set(0, 1.15, 0.5); lid.add(glow);

const screenState = { brightness: 0, reveal: 0 };
function drawScreen() {
  const b = screenState.brightness, r = screenState.reveal;
  sctx.fillStyle = '#000'; sctx.fillRect(0, 0, scrW, scrH);
  if (r > 0) { sctx.save(); sctx.beginPath(); sctx.rect(0, 0, scrW, scrH * r); sctx.clip(); sctx.drawImage(off, 0, 0); sctx.restore(); }
  sctx.fillStyle = `rgba(0,0,0,${1 - b})`; sctx.fillRect(0, 0, scrW, scrH);
  screenTex.needsUpdate = true;
}
drawScreen();

/* Site real (opcional) no ecrã, alinhado à projecção do ecrã 3D */
let siteFrame = null;
if (SCREEN_URL) {
  siteFrame = document.createElement('iframe');
  siteFrame.className = 'nb-site'; siteFrame.title = 'Site no ecrã do notebook'; siteFrame.tabIndex = -1;
  siteFrame.setAttribute('scrolling', 'no'); siteFrame.src = SCREEN_URL;
  stage.appendChild(siteFrame);
}
const _v = new THREE.Vector3();
function updateSiteFrame(w, h) {
  if (!siteFrame) return;
  const openness = THREE.MathUtils.clamp(1 - (lid.rotation.x - OPEN) / (CLOSED - OPEN), 0, 1);
  const visible = openness > 0.72 && screenState.brightness > 0.85;
  siteFrame.style.display = visible ? 'block' : 'none';
  if (!visible) return;
  const pts = [];
  for (const [x, y] of [[-SCREEN_W / 2, -SCREEN_H / 2], [SCREEN_W / 2, -SCREEN_H / 2], [-SCREEN_W / 2, SCREEN_H / 2], [SCREEN_W / 2, SCREEN_H / 2]]) {
    _v.set(x, y, 0).applyMatrix4(screenMesh.matrixWorld).project(camera);
    pts.push({ x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h });
  }
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
  Object.assign(siteFrame.style, { left: l + 'px', top: t + 'px', width: (r - l) + 'px', height: (b - t) + 'px' });
}

/* ============ 6. TIMELINE ============ */
const tl = gsap.timeline({ paused: true });
tl.fromTo(laptop.position, { x: -8.5 }, { x: 0, duration: 3, ease: 'power3.out' }, 0);
tl.fromTo(laptop.rotation, { y: 0.42, z: -0.035 }, { y: 0, z: 0, duration: 3, ease: 'power3.out' }, 0);
tl.to({}, { duration: 1 }, 3);
tl.fromTo(lid.rotation, { x: CLOSED }, { x: OPEN, duration: 4, ease: 'power2.inOut' }, 4);
tl.to(camBase,  { x: 0.12, y: 1.06, z: 5.15, duration: 7.5, ease: 'sine.inOut' }, 4);
tl.to(lookBase, { x: 0, y: 1.19, z: 0.1, duration: 7.5, ease: 'sine.inOut' }, 4);
tl.fromTo(screenState, { brightness: 0, reveal: 0 }, { brightness: 1, reveal: 1, duration: 1.5, ease: 'power1.inOut' }, 8);
tl.fromTo(glow, { intensity: 0 }, { intensity: 1.15, duration: 1.5, ease: 'power1.inOut' }, 8);
tl.fromTo(keyMat, { emissiveIntensity: 0 }, { emissiveIntensity: 0.35, duration: 1.5, ease: 'power1.inOut' }, 8);
tl.to({}, { duration: 2 }, 11.5);
tl.timeScale(SPEED);
tl.eventCallback('onComplete', () => stage.classList.add('nb-open'));
tl.eventCallback('onUpdate', () => { if (tl.time() > 4 * 1) stage.classList.add('nb-open'); });

/* ============ 7. TAMANHO + LOOP ============ */
let W = 0, H = 0;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || (w === W && h === H)) return;
  W = w; H = h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

let visible = true, started = false, raf = 0, screenDirty = false;
const t0 = performance.now();
function frame() {
  raf = 0;
  if (!visible) return;
  const t = (performance.now() - t0) / 1000;
  if (screenState.reveal < 1 || screenState.brightness < 1) { drawScreen(); screenDirty = true; }
  else if (screenDirty) { drawScreen(); screenDirty = false; }
  const sway = reduce ? 0 : 1;
  camera.position.set(camBase.x + Math.sin(t * 0.40) * 0.028 * sway, camBase.y + Math.cos(t * 0.31) * 0.014 * sway, camBase.z);
  camera.lookAt(lookBase.x, lookBase.y, lookBase.z);
  updateSiteFrame(W, H);
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
function kick() { if (!raf) raf = requestAnimationFrame(frame); }

function start() {
  if (started) return; started = true;
  stage.classList.remove('nb-fallback');
  stage.classList.add('nb-ready');
  tl.time(0); tl.play(); kick();
}
// só poupa GPU: pára de desenhar quando o notebook sai do ecrã (a animação arranca sempre sozinha)
new IntersectionObserver(es => {
  visible = es[0].isIntersecting;
  if (visible) kick();
}, { threshold: 0 }).observe(stage);
// redesenha o ecrã quando a fonte Inter estiver carregada
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawWebsite(); screenDirty = true; kick(); });
resize(); renderer.render(scene, camera);
// arranque automático: depois do 1.º desenho (shaders compilados), para a entrada não perder frames
requestAnimationFrame(() => requestAnimationFrame(start));
}
