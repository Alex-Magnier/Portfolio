import * as THREE from "three";
import { scene } from "./scene.js";

const clouds = []; // reste privé : seul ce fichier a besoin du tableau

export function loadClouds(manager) {
  const cloudLoader = new THREE.TextureLoader(manager);
  const cloudTexture = cloudLoader.load("./assets/img/nuage.png");
  const cloudMaterial = new THREE.SpriteMaterial({
    map: cloudTexture,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });

  for (let i = 0; i < 30; i++) {
    const cloud = new THREE.Sprite(cloudMaterial);

    cloud.position.set(
      10 + Math.random() * 40,
      (Math.random() - 0.5) * 30,
      (Math.random() - 0.5) * 100,
    );
    cloud.scale.set(20, 10, 1); // taille du nuage
    scene.add(cloud); // ajoute un nuage à la scène
    clouds.push(cloud); // ajoute un nuage dans le tableau
  }
}

export function updateClouds() {
  for (const cloud of clouds) {
    cloud.position.z -= 1.8;

    if (cloud.position.z < -50) {
      cloud.position.z = 50;
    }
  }
}
