import * as THREE from "three";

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
export function createFlame() {
  const group = new THREE.Group();
  group.add(createGlow(0x9b5587, 7, 1.6));
  group.add(createGlow(0xff8219, 4, 0.9));
  group.add(createGlow(0xfff5d2, 2, 0.5));
  return group;
}

// Chaque halo s'allonge et rétrécit un peu, pour faire vaciller la flamme
export function updateFlame(flame, time) {
  for (const glow of flame.children) {
    const flicker = 1 + Math.sin(time * 40) * 0.04 + Math.random() * 0.1;
    const length = glow.userData.length * flicker;
    glow.scale.x = length;
    glow.scale.y = glow.userData.height * (0.95 + Math.random() * 0.1);
    glow.position.z = -length / 2; // la base reste collée à la tuyère
  }
}
