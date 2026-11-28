import * as THREE from "three";
import { scene, camera, renderer } from "./scene.js";
import { loadRafale, updateRafale } from "./rafale.js";
import { loadClouds, updateClouds } from "./clouds.js";
import "./site.js"; // simple import : le fichier s'exécute, rien à récupérer

// 0. préchargement des ressources
const manager = new THREE.LoadingManager();
manager.onLoad = () => {
  console.log("Toutes les ressources sont chargées !");
  animate();
};

// Chargement (on passe le manager pour que onLoad attende tout)
loadRafale(manager);
loadClouds(manager);

// Boucle de rendu
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();

  updateRafale(time);
  updateClouds();

  renderer.render(scene, camera);
}
