import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { locoScroll } from "./scroll.js";

const { lerp, smoothstep } = THREE.MathUtils;
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// 1. Scène, caméra et rendu
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101216);
scene.fog = new THREE.Fog(0x141820, 25, 80);

const camera = new THREE.PerspectiveCamera(
  35,
  innerWidth / innerHeight,
  0.1,
  1000,
);
camera.position.set(-18, 8, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.querySelector("#rafale-section").appendChild(renderer.domElement);

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// 2. Rafale, flammes 3D (plans croisés) et nuages
const manager = new THREE.LoadingManager(() => animate());
const loaderTex = new THREE.TextureLoader(manager);
const flammes = [];
let rafale;

const texFlamme = loaderTex.load(
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><radialGradient id="g"><stop offset="0%" stop-color="white"/><stop offset="30%" stop-color="white" stop-opacity="0.6"/><stop offset="100%" stop-color="white" stop-opacity="0"/></radialGradient><circle cx="64" cy="64" r="64" fill="url(%23g)"/></svg>`,
);
const geoFlamme = new THREE.PlaneGeometry(1, 1)
  .rotateX(Math.PI / 2)
  .translate(0, 0, -0.5);

new GLTFLoader(manager).load("./assets/models/rafale-0.glb", (gltf) => {
  rafale = gltf.scene;
  rafale.position.set(0, 0, -20);
  scene.add(rafale);

  const arriere =
    new THREE.Box3().setFromObject(rafale).min.z - rafale.position.z;

  // 2 tuyères × 3 couches de couleur (2 plans croisés en "+" pour rester visibles sous tous les angles)
  [-0.45, 0.45].forEach((x) => {
    [
      [0x9b5587, 7, 2.5],
      [0xff8219, 4, 1.5],
      [0xfff5d2, 2, 0.8],
    ].forEach(([color, L, H]) => {
      const mat = new THREE.MeshBasicMaterial({
        map: texFlamme,
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
      const paire = new THREE.Group();
      const planVertical = new THREE.Mesh(geoFlamme, mat);
      planVertical.rotation.z = Math.PI / 2;

      paire.add(new THREE.Mesh(geoFlamme, mat), planVertical);
      paire.position.set(x, 0, arriere + 2);
      paire.userData = { L, H };
      rafale.add(paire);
      flammes.push(paire);
    });
  });
});

const matNuage = new THREE.SpriteMaterial({
  map: loaderTex.load("./assets/img/nuage.png"),
  transparent: true,
  opacity: 0.6,
  depthWrite: false,
});
const nuages = Array.from({ length: 40 }, (_, i) => {
  const nuage = new THREE.Sprite(matNuage);
  nuage.position.set(
    (i % 2 ? 1 : -1) * (20 + Math.random() * 40),
    (Math.random() - 0.5) * 30,
    (Math.random() - 0.5) * 100,
  );
  nuage.scale.set(20, 10, 1);
  scene.add(nuage);
  return nuage;
});

// 3. Plans de caméra par section
const ETAPES = [
  {
    pos: v(-18, 8, 0),
    look: v(0, 0, 0),
    roll: -Math.PI / 1.5,
    boost: 0,
    fly: 0,
  }, // Accueil
  { pos: v(0, 0, 20), look: v(0, 0.5, 2), roll: -0.25, boost: 0, fly: 0 }, // À propos
  { pos: v(-10, 2, -14), look: v(0, 0, -2), roll: 0.2, boost: 0, fly: 0 }, // Projets
  { pos: v(0, 24, -6), look: v(0, 0, 0), roll: 0, boost: 0, fly: 0 }, // Compétences
  { pos: v(0, 5, -40), look: v(0, 0, 20), roll: 0, boost: 1, fly: 70 }, // Contact
  { pos: v(0, 4, -40), look: v(0, 0, 30), roll: 0, boost: 1, fly: 90 }, // Fin
];
const sections = [
  "#main-container",
  "#about",
  "#projects",
  "#skills",
  "#contact",
].map((s) => document.querySelector(s));

// 4. Boucle d'animation
const clock = new THREE.Clock();
const camCible = v(0, 0, 0),
  lookCible = v(0, 0, 0),
  lookActuel = v(0, 0, 0),
  avionCible = v(0, 0, 0);
let ancienY = 0,
  vitesse = 0,
  rollIntro = 0;

function animate() {
  requestAnimationFrame(animate);
  const temps = clock.getElapsedTime();
  const y = window.scrollState?.y || 0;

  // Étape actuelle et avancement t (0 -> 1)
  const posY = [
    ...sections.map((s) => s.offsetTop),
    Math.max(window.scrollState?.limit || 0, sections[4].offsetTop + 1),
  ];
  let i = posY.findIndex((_, idx) => y < posY[idx + 1]);
  if (i === -1) i = ETAPES.length - 2;
  const a = ETAPES[i],
    b = ETAPES[i + 1];
  const t = smoothstep(y, posY[i], posY[i + 1]);

  // Caméra
  camera.position.lerp(camCible.lerpVectors(a.pos, b.pos, t), 0.06);
  camera.lookAt(
    lookActuel.lerp(lookCible.lerpVectors(a.look, b.look, t), 0.06),
  );

  // Avion et post-combustion
  if (rafale) {
    avionCible.set(0, Math.sin(temps) * 0.1, lerp(a.fly, b.fly, t));
    rafale.position.lerp(avionCible, 0.02);
    rafale.rotation.x = Math.sin(temps * 2.8) * 0.01;

    const roll = document.body.classList.contains("locked")
      ? rollIntro
      : lerp(a.roll, b.roll, t);
    rafale.rotation.z += (roll - rafale.rotation.z) * 0.03;

    const boost = lerp(a.boost, b.boost, t);
    flammes.forEach((f) => {
      const L =
        f.userData.L *
        (1 + Math.sin(temps * 40) * 0.04 + Math.random() * 0.1) *
        (1 + boost * 0.8);
      const H = f.userData.H * (0.95 + Math.random() * 0.1);
      f.scale.set(H, H, L);
    });
  }

  // Nuages
  vitesse += (Math.abs(y - ancienY) - vitesse) * 0.1;
  ancienY = y;
  nuages.forEach((n) => {
    n.position.z -= 1.8 + Math.min(vitesse * 0.2, 6);
    if (n.position.z < -50) n.position.z = 50;
  });

  renderer.render(scene, camera);
}

// 5. Intro en 2 scrolls
let etapeIntro = 0;
function gererIntro() {
  if (!rafale) return;
  if (etapeIntro === 0) {
    etapeIntro = 1;
    rollIntro = -Math.PI / 1.5;
    document.querySelector("#delay-text").classList.add("hidden");
    document.querySelector("#text-back").classList.add("visible");
    setTimeout(() => (etapeIntro = 2), 2500);
  } else if (etapeIntro === 2) {
    [document.documentElement, document.body].forEach((el) =>
      el.classList.remove("locked"),
    );
    locoScroll.update();
    locoScroll.start();
    ["wheel", "touchmove"].forEach((e) =>
      window.removeEventListener(e, gererIntro),
    );
  }
}
["wheel", "touchmove"].forEach((e) => window.addEventListener(e, gererIntro));
