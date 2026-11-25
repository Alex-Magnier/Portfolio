import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const main = document.querySelector("main");

// 1. Scène
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

// 2. Caméra
const camera = new THREE.PerspectiveCamera(
  30,
  main.clientWidth / main.clientHeight,
  0.1,
  1000,
);
camera.position.set(-18, 14, 0);
camera.lookAt(0, 0, 0);

// 3. Moteur de rendu dans le main
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(main.clientWidth, main.clientHeight);
main.appendChild(renderer.domElement);

// 4. Éclairage
const ambientLight = new THREE.AmbientLight(0x555555, 1);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffeedd, 2);
directionalLight.position.set(5, 10, 8);
scene.add(directionalLight);

// 5. Chargement du modèle 3D
const loader = new GLTFLoader();
loader.load("./assets/models/rafale-0.glb", (gltf) => {
  scene.add(gltf.scene);
});

// 6. Adaptation au redimensionnement
window.addEventListener("resize", () => {
  camera.aspect = main.clientWidth / main.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(main.clientWidth, main.clientHeight);
});

// 7. rendu de la scene et de la camera
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();
