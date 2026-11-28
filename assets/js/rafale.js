import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { scene } from "./scene.js";
import { createFlame, updateFlame } from "./flame.js";

let rafale; // permet de réutiliser facilement le modèle 3D
let flame; // la post-combustion

// On utilise Vector3, avec -20 en Z par défaut
const vectorTarget = new THREE.Vector3(0, 0, 0);
const smoothness = 0.02; // 0.01 (très lent) et 0.1 (réactif)

export function loadRafale(manager) {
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
}

export function updateRafale(time) {
  if (!rafale) return; // le modèle n'est pas encore chargé

  vectorTarget.y = Math.sin(time) * 0.1;
  rafale.position.lerp(vectorTarget, smoothness);
  rafale.rotation.x = Math.sin(time * 2.8) * 0.01;
  rafale.rotation.z = Math.sin(time * 2.2) * 0.01;

  if (flame) updateFlame(flame, time);
}
