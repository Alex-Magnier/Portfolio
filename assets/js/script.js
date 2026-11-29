//
// Toute cette première partie permet de gérer le comportement du modèle 3D
//
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// 0. préchargement des ressources
const manager = new THREE.LoadingManager();
manager.onLoad = () => {
  console.log("Toutes les ressources sont chargées !");
  animate();
};

const rafaleSection = document.querySelector("#rafale-section");

// 1. Scène
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101216);
scene.fog = new THREE.Fog(0x202733, 25, 80);

// 2. Caméra
const camera = new THREE.PerspectiveCamera(
  35,
  rafaleSection.clientWidth / rafaleSection.clientHeight,
  0.1,
  1000,
);
camera.position.set(-18, 8, 0);
camera.lookAt(0, 0, 0);

// 3. Moteur de rendu dans #rafale-section
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(rafaleSection.clientWidth, rafaleSection.clientHeight);
rafaleSection.appendChild(renderer.domElement);

// 4. Éclairage
const ambientLight = new THREE.AmbientLight(0x4a5b75, 0.25);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0x000000, 2.8);
directionalLight.position.set(0, 15, 2);
scene.add(directionalLight);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9; // Baisse légèrement la luminosité globale (1 par défaut)

// 5. Chargement du modèle 3D
let rafale; // permet de réutiliser facilement le modele 3d
let flame; // la post-combustion
const loader = new GLTFLoader(manager);
loader.load("./assets/models/rafale-0.glb", (gltf) => {
  rafale = gltf.scene;
  rafale.position.set(0, 0, -20);
  scene.add(rafale);

  // On trouve l'arrière de l'avion (le Z le plus petit) avec une boîte englobante
  const box = new THREE.Box3().setFromObject(rafale);
  const backrafale = box.min.z - rafale.position.z;

  flame = createFlame();
  // x, y, z : réglages pour caler la flamme sur la tuyère
  flame.position.set(0, -0.2, backrafale + 2);
  rafale.add(flame); // la flamme suit l'avion dans tous ses mouvements
});

// Chargement du nuage
const cloudLoader = new THREE.TextureLoader(manager);
const cloudTexture = cloudLoader.load("./assets/img/nuage.png");
const cloudMaterial = new THREE.SpriteMaterial({
  map: cloudTexture,
  transparent: true,
  opacity: 0.6,
  depthWrite: false,
});
const clouds = [];

for (let i = 0; i < 30; i++) {
  const cloud = new THREE.Sprite(cloudMaterial);

  cloud.position.set(
    10 + Math.random() * 40,
    (Math.random() - 0.5) * 30,
    (Math.random() - 0.5) * 100,
  );
  cloud.scale.set(20, 10, 1); // taille du nuage
  scene.add(cloud); // ajoute un nuage a la scene
  clouds.push(cloud); // ajoute un nuage dans le tableau
}

//
// ===== POST-COMBUSTION =====
//

function createGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.3, "rgba(255,255,255,0.6)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
const glowTexture = createGlowTexture();

function createGlow(color, length, height) {
  const material = new THREE.SpriteMaterial({
    map: glowTexture,
    color: color,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.userData.length = length;
  sprite.userData.height = height;
  sprite.scale.set(length, height, 1);
  sprite.position.z = -length / 3;
  return sprite;
}

function createFlame() {
  const group = new THREE.Group();
  group.add(createGlow(0x9b5587, 7, 1.6));
  group.add(createGlow(0xff8219, 4, 0.9));
  group.add(createGlow(0xfff5d2, 2, 0.5));
  return group;
}

// 6. Adaptation au redimensionnement
window.addEventListener("resize", () => {
  camera.aspect = rafaleSection.clientWidth / rafaleSection.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(rafaleSection.clientWidth, rafaleSection.clientHeight);
});

// 7. rendu de la scene et de la camera et animations
const clock = new THREE.Clock();

const vectorTarget = new THREE.Vector3(0, 0, 0);
const smoothness = 0.02;

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();

  if (rafale) {
    vectorTarget.y = Math.sin(time) * 0.1;
    rafale.position.lerp(vectorTarget, smoothness);
    rafale.rotation.x = Math.sin(time * 2.8) * 0.01;
    rafale.rotation.z +=
      ((rafale.userData.roll || 0) - rafale.rotation.z) * 0.03;

    if (flame) {
      for (const glow of flame.children) {
        const flicker = 1 + Math.sin(time * 40) * 0.04 + Math.random() * 0.1;
        const length = glow.userData.length * flicker;
        glow.scale.x = length;
        glow.scale.y = glow.userData.height * (0.95 + Math.random() * 0.1);
        glow.position.z = -length / 2;
      }
    }
  }

  for (const cloud of clouds) {
    cloud.position.z -= 1.8;

    if (cloud.position.z < -50) {
      cloud.position.z = 50;
    }
  }

  renderer.render(scene, camera);
}

//
// Toute la partie ci-dessous permet de gérer le comportement js du site
//
let unlocked = false;

function triggerRoll() {
  if (!rafale) return;

  // 1er scroll : on lance l'animation
  if (!rafale.userData.roll) {
    rafale.userData.roll = -Math.PI / 1.5;
    document.querySelector("#delay-text").classList.add("hidden");
    document.querySelector("#texte-ventre").classList.add("visible");

    // le 2e scroll n'est pris en compte qu'après ce délai
    setTimeout(() => {
      unlocked = true;
    }, 2500);
    return;
  }

  // 2e scroll : on débloque le scroll de la page
  if (unlocked) {
    document.documentElement.classList.remove("locked");
    document.body.classList.remove("locked");
    window.removeEventListener("wheel", triggerRoll);
    window.removeEventListener("touchmove", triggerRoll);
  }
}

window.addEventListener("wheel", triggerRoll);
window.addEventListener("touchmove", triggerRoll);
