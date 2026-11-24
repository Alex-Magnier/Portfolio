// Cette partie est propre au portfolio. La scène 3D peut fonctionner sans les repères.
// export rend cette fonction disponible pour l’import de scene.js.
export function preparerReperes(avion, camera, canvas) {
  // querySelectorAll retrouve les trois boutons. Array.from construit une entrée par bouton,
  // avec sa référence HTML et son point d’attache dans la scène.
  const reperes = Array.from(document.querySelectorAll('.repere'), bouton => ({
    bouton,
    // dataset.position lit data-position. split découpe le texte, map(Number) convertit les morceaux.
    // Les trois points (...) passent les trois nombres à Vector3 comme arguments X, Y et Z.
    point: new THREE.Vector3(...bouton.dataset.position.split(' ').map(Number))
  }));

  // Prépare un index des triangles pour tester rapidement si une aile cache un bouton.
  // Parcours toutes les pièces du modèle, y compris celles contenues dans des groupes.
  avion.traverse(piece => {
    // Seuls les maillages possèdent les triangles à tester. return passe à la pièce suivante.
    if (!piece.isMesh) return;
    piece.geometry.boundsTree = new MeshBVHLib.MeshBVH(piece.geometry);
    // Branche la méthode accélérée sur cette pièce. Elle utilisera l’index créé à la ligne précédente.
    piece.raycast = MeshBVHLib.acceleratedRaycast;
  });
  // Imagine un rayon partant de la caméra vers le bouton. Il permet de détecter un obstacle.
  const rayon = new THREE.Raycaster();
  // Le premier triangle rencontré sur chaque maillage suffit pour savoir si la vue est bouchée.
  rayon.firstHitOnly = true;

  // Renvoie une fonction qui garde accès aux repères préparés. scene.js la rappelle quand la caméra bouge.
  return function placerReperes() {
    // À chaque tour, récupère le bouton et le point 3D associés à une rubrique.
    for (const { bouton, point } of reperes) {
      // clone évite de modifier l’ancrage d’origine. project le traduit dans le repère de la caméra.
      const ecran = point.clone().project(camera);
      // Oriente le rayon vers la position projetée. Sa longueur maximale s’arrête juste avant l’ancrage.
      // La petite marge évite de prendre la surface portant le bouton pour un obstacle.
      rayon.setFromCamera(ecran, camera);
      rayon.far = camera.position.distanceTo(point) - 0.014;
      // Entre -1 et 1, chaque coordonnée projetée est dans la zone visible.
      // Masque aussi le bouton si le rayon touche une pièce de l’avion avant d’atteindre son point.
      bouton.hidden = Math.abs(ecran.x) > 1 || Math.abs(ecran.y) > 1 ||
        Math.abs(ecran.z) > 1 || rayon.intersectObject(avion, true).length > 0;
      // continue passe au prochain repère. Inutile de placer un bouton invisible.
      if (bouton.hidden) continue;

      // Conversion en pixels : -1 devient le bord gauche et +1 le bord droit.
      const x = (1 + ecran.x) * canvas.clientWidth / 2;
      bouton.style.left = x + 'px';
      // En CSS, le haut vaut 0 et Y augmente vers le bas. 1 - ecran.y inverse donc l’axe vertical.
      bouton.style.top = (1 - ecran.y) * canvas.clientHeight / 2 + 'px';
      // Si le texte dépasse le bord droit, ajoute la classe CSS qui le déploie vers la gauche.
      bouton.classList.toggle('vers-gauche', x + bouton.offsetWidth > canvas.clientWidth);
    }
  };
}
