import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { VrmCharacter } from './vrm/VrmCharacter.js';
import { IndoorSchool } from './scene/IndoorSchool.js';
import { SoundEngine } from './audio/SoundEngine.js';

const $ = (id) => document.getElementById(id);

const loadingScreen = $('loading-screen');
const loadingBar = $('loading-bar');
const loadingText = $('loading-text');
const hud = $('hud');
const studioPanel = $('studio-panel');
const controlsHint = $('controls-hint');
const interactPrompt = $('interact-prompt');
const interactLabel = $('interact-label');
const dialogueBox = $('dialogue-box');
const dialogueSpeaker = $('dialogue-speaker');
const dialogueText = $('dialogue-text');
const bioModal = $('bio-modal');
const menuModal = $('menu-modal');
const touchControls = $('touch-controls');
const touchInteract = $('touch-interact');

const sound = new SoundEngine();

// Renderer + ACESFilmic Tone Mapping
const canvas = $('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbeafe);
scene.fog = new THREE.Fog(0xdbeafe, 18, 45);

// Realistic PMREM Environment Reflections
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 80);

// Post-Processing: RenderPass + UnrealBloomPass + OutputPass
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22, // strength
  0.45, // radius
  0.95  // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lights
const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.4);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 42;
sunLight.shadow.bias = -0.0005;
const sd = 15;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
scene.add(sunLight);

const school = new IndoorSchool(scene);
school.setLightingPreset('morning', sunLight);

// 3 Uploaded VRM Characters
const luna = new VrmCharacter(scene, '/models/Luna-rok-acuan-balik.vrm', {
  position: new THREE.Vector3(-3.2, 0, 1.2),
  rotationY: Math.PI,
});

const guru = new VrmCharacter(scene, '/models/Guru-balik.vrm', {
  position: new THREE.Vector3(-3.2, 0, -6.7),
  rotationY: 0,
});

const teman = new VrmCharacter(scene, '/models/Teman-Luna-balik.vrm', {
  position: new THREE.Vector3(6.8, 0, -2.5),
  rotationY: -0.7,
});

const npcs = [
  {
    id: 'guru',
    name: 'Bu Guru',
    char: guru,
    line: 'Selamat pagi, Luna! Cahaya matahari pagi di kelas hari ini cerah sekali ya. Silakan duduk atau jelajahi ruangan sesukamu!',
    emo: 'joy',
  },
  {
    id: 'teman',
    name: 'Teman Luna',
    char: teman,
    line: 'Hai Luna! Suasana koridor & kantin indoor kita nyaman banget kan? Ayo foto bareng pakai mode Portrait atau Orbit!',
    emo: 'fun',
  },
];

// Camera & State
let camMode = 'follow'; // 'follow' | 'wide' | 'portrait' | 'orbit'
let camYaw = Math.PI;
let camPitch = 0.24;
let camDist = 3.8;
let isDragging = false;
let prevMouse = { x: 0, y: 0 };
const keys = {};
let joyVec = { x: 0, y: 0 };
let activeNpcTarget = null;
let chattingNpc = null;
let bloomEnabled = true;

const timeModes = [
  { key: 'morning', label: '☀️ Pagi' },
  { key: 'golden', label: '🌅 Golden' },
  { key: 'evening', label: '🌙 Sore' },
];
let timeIdx = 0;

async function initModels() {
  const prog = { luna: 0, guru: 0, teman: 0 };
  const updateBar = () => {
    const avg = ((prog.luna + prog.guru + prog.teman) / 3) * 100;
    loadingBar.style.width = `${Math.round(avg)}%`;
    loadingText.textContent = `Memuat karakter VRM... ${Math.round(avg)}%`;
  };

  await Promise.all([
    luna.load((p) => { prog.luna = p; updateBar(); }),
    guru.load((p) => { prog.guru = p; updateBar(); }),
    teman.load((p) => { prog.teman = p; updateBar(); }),
  ]);

  loadingScreen.classList.remove('active');
  hud.classList.remove('hidden');
  studioPanel.classList.remove('hidden');
  controlsHint.classList.remove('hidden');
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    touchControls.classList.remove('hidden');
  }
}

function setCamPreset(mode) {
  camMode = mode;
  document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', b.dataset.cam === mode));
  sound.playClick();
}

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.onclick = () => setCamPreset(btn.dataset.cam);
});

// Pose & Expression Studio Controls
document.querySelectorAll('[data-pose]').forEach((btn) => {
  btn.onclick = () => {
    sound.playClick();
    luna.setPose(btn.dataset.pose);
    document.querySelectorAll('[data-pose]').forEach((b) => b.classList.toggle('active', b === btn));
  };
});

document.querySelectorAll('[data-emo]').forEach((btn) => {
  btn.onclick = () => {
    sound.playClick();
    luna.setExpression(btn.dataset.emo);
    document.querySelectorAll('[data-emo]').forEach((b) => b.classList.toggle('active', b === btn));
  };
});

// HUD Buttons
$('btn-audio').onclick = () => {
  const on = sound.toggle();
  $('btn-audio').textContent = on ? '🔊' : '🔇';
};

$('btn-time').onclick = () => {
  sound.playClick();
  timeIdx = (timeIdx + 1) % timeModes.length;
  const m = timeModes[timeIdx];
  $('btn-time').textContent = m.label;
  school.setLightingPreset(m.key, sunLight);
};

$('btn-bio').onclick = () => { sound.playClick(); bioModal.classList.add('active'); };
$('btn-close-bio').onclick = () => bioModal.classList.remove('active');
$('btn-menu').onclick = () => { sound.playClick(); menuModal.classList.add('active'); };
$('btn-close-menu').onclick = () => menuModal.classList.remove('active');

$('toggle-bloom').onchange = (e) => {
  bloomEnabled = e.target.checked;
  bloomPass.enabled = bloomEnabled;
};

// VRM Live Swap
document.querySelectorAll('input[data-slot]').forEach((input) => {
  input.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const slot = input.dataset.slot;
    if (slot === 'luna') await luna.replaceFromFile(file);
    else if (slot === 'guru') await guru.replaceFromFile(file);
    else if (slot === 'teman') await teman.replaceFromFile(file);
  };
});

// Greeting Interaction
function startGreeting() {
  if (!activeNpcTarget || chattingNpc) return;
  sound.playChime();
  chattingNpc = activeNpcTarget;
  chattingNpc.char.lookAtPoint(luna.root.position);
  luna.lookAtPoint(chattingNpc.char.root.position);
  chattingNpc.char.setExpression(chattingNpc.emo);
  chattingNpc.char.setTalking(true);
  luna.setExpression('joy');

  dialogueSpeaker.textContent = chattingNpc.name;
  dialogueText.textContent = chattingNpc.line;
  dialogueBox.classList.remove('hidden');
  interactPrompt.classList.add('hidden');
}

function closeGreeting() {
  if (!chattingNpc) return;
  chattingNpc.char.setTalking(false);
  chattingNpc.char.setExpression('neutral');
  luna.setExpression('neutral');
  chattingNpc = null;
  dialogueBox.classList.add('hidden');
}

$('dialogue-close').onclick = closeGreeting;
interactPrompt.onclick = startGreeting;
touchInteract.onclick = startGreeting;

// Keyboard & Mouse Listeners
window.addEventListener('keydown', (e) => {
  sound.init();
  keys[e.code] = true;
  if (e.code === 'KeyF') {
    if (chattingNpc) closeGreeting();
    else startGreeting();
  }
  if (e.code === 'Digit1') setCamPreset('follow');
  if (e.code === 'Digit2') setCamPreset('wide');
  if (e.code === 'Digit3') setCamPreset('portrait');
  if (e.code === 'Digit4') setCamPreset('orbit');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('mousedown', (e) => {
  sound.init();
  isDragging = true;
  prevMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  camYaw -= (e.clientX - prevMouse.x) * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - prevMouse.y) * 0.005, 0.05, 0.9);
  prevMouse = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', (e) => {
  camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.003, 1.4, 7.5);
}, { passive: true });

// Mobile Joystick
const joyZone = $('joystick-zone');
const joyKnob = $('joystick-knob');
joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  sound.init();
  const rect = joyZone.getBoundingClientRect();
  const t = e.touches[0];
  let dx = t.clientX - (rect.left + rect.width / 2);
  let dy = t.clientY - (rect.top + rect.height / 2);
  const maxR = 34;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec = { x: dx / maxR, y: dy / maxR };
}, { passive: false });
joyZone.addEventListener('touchend', () => {
  joyKnob.style.transform = 'translate(0, 0)';
  joyVec = { x: 0, y: 0 };
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Keyboard camera view navigation (Arrows / I J K L + Q / E zoom)
  const camRotSpeed = 1.9;
  if (keys['ArrowLeft'] || keys['KeyJ']) camYaw += camRotSpeed * dt;
  if (keys['ArrowRight'] || keys['KeyL']) camYaw -= camRotSpeed * dt;
  if (keys['ArrowUp'] || keys['KeyI']) camPitch = THREE.MathUtils.clamp(camPitch + 1.1 * dt, 0.05, 0.9);
  if (keys['ArrowDown'] || keys['KeyK']) camPitch = THREE.MathUtils.clamp(camPitch - 1.1 * dt, 0.05, 0.9);
  if (keys['KeyQ']) camDist = THREE.MathUtils.clamp(camDist - 2.5 * dt, 1.4, 7.5);
  if (keys['KeyE']) camDist = THREE.MathUtils.clamp(camDist + 2.5 * dt, 1.4, 7.5);

  const uiBlocked = chattingNpc || bioModal.classList.contains('active') || menuModal.classList.contains('active');

  if (!uiBlocked && luna.vrm) {
    let mx = joyVec.x;
    let mz = joyVec.y;
    if (keys['KeyW']) mz -= 1;
    if (keys['KeyS']) mz += 1;
    if (keys['KeyA']) mx -= 1;
    if (keys['KeyD']) mx += 1;

    const len = Math.hypot(mx, mz);
    if (len > 0.05) {
      mx /= len;
      mz /= len;
      const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const dir = forward.multiplyScalar(-mz).add(right.multiplyScalar(mx)).normalize();

      const running = keys['ShiftLeft'] || keys['ShiftRight'];
      const speed = running ? 5.2 : 3.0;
      luna.root.position.addScaledVector(dir, speed * dt);
      school.resolveCollision(luna.root.position);
      luna.targetYaw = Math.atan2(dir.x, dir.z);
      luna.isMoving = true;
      luna.isRunning = running;
    } else {
      luna.isMoving = false;
      luna.isRunning = false;
    }

    sound.updateFootsteps(dt, luna.isMoving, luna.isRunning);

    activeNpcTarget = null;
    let bestD = Infinity;
    for (const npc of npcs) {
      const d = luna.root.position.distanceTo(npc.char.root.position);
      if (d < 2.6 && d < bestD) {
        bestD = d;
        activeNpcTarget = npc;
      }
    }
    if (activeNpcTarget) {
      interactLabel.textContent = `Sapa ${activeNpcTarget.name}`;
      interactPrompt.classList.remove('hidden');
      touchInteract.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
      touchInteract.classList.add('hidden');
    }
  } else {
    luna.isMoving = false;
  }

  luna.update(dt);
  guru.update(dt);
  teman.update(dt);

  // Camera Modes
  if (chattingNpc) {
    const mid = luna.root.position.clone().lerp(chattingNpc.char.root.position, 0.5);
    const diff = luna.root.position.clone().sub(chattingNpc.char.root.position).normalize();
    const side = new THREE.Vector3(-diff.z, 0, diff.x).multiplyScalar(1.65);
    camera.position.lerp(mid.clone().add(side).add(new THREE.Vector3(0, 1.42, 0)), Math.min(1, dt * 6));
    camera.lookAt(mid.x, 1.28, mid.z);
  } else if (camMode === 'wide') {
    camera.position.lerp(new THREE.Vector3(-7.6, 2.55, 2.8), Math.min(1, dt * 5));
    camera.lookAt(-2.5, 1.1, -4.5);
  } else if (camMode === 'portrait') {
    const fwd = new THREE.Vector3(Math.sin(luna.root.rotation.y), 0, Math.cos(luna.root.rotation.y));
    const targetPos = luna.root.position.clone().addScaledVector(fwd, 1.55).add(new THREE.Vector3(0.25, 1.45, 0));
    camera.position.lerp(targetPos, Math.min(1, dt * 7));
    camera.lookAt(luna.root.position.x, 1.38, luna.root.position.z);
  } else {
    if (camMode === 'orbit') camYaw += dt * 0.45;
    const focus = luna.root.position.clone().add(new THREE.Vector3(0, 1.25, 0));
    const cx = focus.x + camDist * Math.sin(camYaw) * Math.cos(camPitch);
    const cy = THREE.MathUtils.clamp(focus.y + camDist * Math.sin(camPitch), 0.4, 3.7);
    const cz = focus.z + camDist * Math.cos(camYaw) * Math.cos(camPitch);
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 12));
    camera.lookAt(focus);
  }

  composer.render();
}

initModels();
animate();
