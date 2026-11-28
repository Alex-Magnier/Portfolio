import * as THREE from "three";

export const main = document.querySelector("main");

// 1. Scène
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101216);
scene.fog = new THREE.Fog(0x202733, 25, 80);

// 2. Caméra
export const camera = new THREE.PerspectiveCamera(
  35,
  main.clientWidth / main.clientHeight,
  0.1,
  1000,
);
camera.position.set(-18, 8, 0);
camera.lookAt(0, 0, 0);

// 3. Moteur de rendu dans le main
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(main.clientWidth, main.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9; // Baisse légèrement la luminosité globale (1 par défaut)
main.appendChild(renderer.domElement);

// 4. Éclairage
const ambientLight = new THREE.AmbientLight(0x4a5b75, 0.25);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0x000000, 2.8);
directionalLight.position.set(0, 15, 2);
scene.add(directionalLight);

// 5. Adaptation au redimensionnement
window.addEventListener("resize", () => {
  camera.aspect = main.clientWidth / main.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(main.clientWidth, main.clientHeight);
});
