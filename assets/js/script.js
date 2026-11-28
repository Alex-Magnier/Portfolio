//
// Toute cette première partie permet de gérer le comportement du modéle 3D
//
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// 0. préchargement des ressources
const manager = new THREE.LoadingManager();
manager.onLoad = () => {
  console.log("Toutes les ressources sont chargées !");
  animate();
};

const main = document.querySelector("main");

// 1. Scène
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101216);
scene.fog = new THREE.Fog(0x202733, 25, 80);

// 2. Caméra
const camera = new THREE.PerspectiveCamera(
  35,
  main.clientWidth / main.clientHeight,
  0.1,
  1000,
);
camera.position.set(-18, 8, 0);
camera.lookAt(0, 0, 0);

// 3. Moteur de rendu dans le main
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(main.clientWidth, main.clientHeight);
main.appendChild(renderer.domElement);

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
  cloud.scale.set(20, 10, 1); //taille du nuage
  scene.add(cloud); //ajoute un nuage a la scene
  clouds.push(cloud); //ajoute un nuage dans le tableau
}

//
// ===== POST-COMBUSTION =====
//

// Dessine un rond flou (blanc au centre, transparent sur les bords) sans fichier image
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

// Crée un halo étiré (longueur x hauteur) dont la base touche la tuyère
function createGlow(color, length, height) {
  const material = new THREE.SpriteMaterial({
    map: glowTexture,
    color: color,
    transparent: true,
    blending: THREE.AdditiveBlending, // les couleurs s'additionnent = effet lumineux
    depthWrite: false,
    fog: false, // le brouillard ne doit pas assombrir la flamme
  });
  const sprite = new THREE.Sprite(material);
  sprite.userData.length = length; // taille de départ
  sprite.userData.height = height;
  sprite.scale.set(length, height, 1);
  sprite.position.z = -length / 3; // le halo part de la tuyère vers l'arrière
  return sprite;
}

// La flamme = 3 halos superposés
function createFlame() {
  const group = new THREE.Group();
  group.add(createGlow(0x9b5587, 7, 1.6));
  group.add(createGlow(0xff8219, 4, 0.9));
  group.add(createGlow(0xfff5d2, 2, 0.5));
  return group;
}

// 6. Adaptation au redimensionnement
window.addEventListener("resize", () => {
  camera.aspect = main.clientWidth / main.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(main.clientWidth, main.clientHeight);
});

// 7. rendu de la scene et de la camera et animations
const clock = new THREE.Clock();

// On utilise Vector3, avec -20 en Z par défaut
const vectorTarget = new THREE.Vector3(0, 0, 0);
const smoothness = 0.02; // 0.01 (très lent) et 0.1 (réactif)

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
      // Chaque halo s'allonge et rétrécit un peu, pour faire vaciller la flamme
      for (const glow of flame.children) {
        const flicker = 1 + Math.sin(time * 40) * 0.04 + Math.random() * 0.1;
        const length = glow.userData.length * flicker;
        glow.scale.x = length;
        glow.scale.y = glow.userData.height * (0.95 + Math.random() * 0.1);
        glow.position.z = -length / 2; // la base reste collée à la tuyère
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
// Toute la partie ci-dessous permets de gérer le comportement js du site
//
function triggerRoll() {
  console.log("scroll with success");
  rafale.userData.roll = -Math.PI / 1.5;
  document.querySelector("#delay-text").classList.add("hidden");
  document.querySelector("#texte-ventre").classList.add("visible");
}

window.addEventListener("wheel", triggerRoll, { passive: true });
window.addEventListener("touchmove", triggerRoll, { passive: true });
