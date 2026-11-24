// Récupère la fonction exportée par reperes.js pour pouvoir relier la scène aux boutons HTML.
import { preparerReperes } from './reperes.js';

// querySelector retrouve un élément dans le HTML. Le sélecteur # cherche un id.
const canvas = document.querySelector('canvas');
const etat = document.querySelector('#etat');
const recentrer = document.querySelector('#recentrer');

// async autorise await plus bas. La création de la scène peut ainsi attendre le fichier GLB.
async function afficherRafale() {
  // La scène contient les objets. La caméra les regarde. Le moteur dessine sur le canvas.
  const scene = new THREE.Scene();
  // 34 est l’angle vertical en degrés. Le rapport largeur / hauteur vaut provisoirement 1.
  // Les deux derniers nombres fixent les distances de visibilité de la caméra.
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);
  // alpha rend le fond transparent pour laisser voir le CSS. antialias lisse le contour des ailes.
  const moteur = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  // Adapte la netteté aux écrans Retina. La limite de 2 maîtrise le nombre de pixels calculés.
  moteur.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // Le modèle utilise des textures couleur. Ce réglage active la sortie sRGB dans la version fournie.
  moteur.outputEncoding = THREE.sRGBEncoding;

  // Une lumière douce débouche les ombres, une lumière dirigée souligne le relief.
  // Ordre des paramètres de la lumière ambiante à deux couleurs : ciel, sol, intensité.
  scene.add(new THREE.HemisphereLight(0xf6f8ff, 0xaaa99a, 1.55));
  const soleil = new THREE.DirectionalLight(0xfff1df, 2.2);
  // Les coordonnées X, Y, Z placent la source directionnelle en hauteur et sur le côté.
  soleil.position.set(-5, 9, 4);
  scene.add(soleil);

  // Le fichier contient déjà les pièces, les matériaux et les textures.
  // await suspend cette fonction jusqu’à la fin du chargement. Le navigateur reste disponible.
  const gltf = await new THREE.GLTFLoader().loadAsync('./assets/rafale.glb');
  // La propriété scene du fichier regroupe toutes les pièces importées.
  const avion = gltf.scene;
  // Trouve le milieu de la boîte qui englobe le modèle, puis soustrais-le à la position de l’avion.
  // Son centre vient ainsi se placer à l’origine de la scène.
  const centre = new THREE.Box3().setFromObject(avion).getCenter(new THREE.Vector3());
  avion.position.sub(centre);
  scene.add(avion);
  // Actualise les positions de toutes les pièces après ce déplacement, avant de tester les repères.
  avion.updateMatrixWorld(true);

  // Associe la caméra au canvas. Glisser tourne autour du point visé ; la molette règle la distance.
  const controles = new THREE.OrbitControls(camera, canvas);
  // Désactive le déplacement latéral. Les deux distances suivantes limitent le zoom.
  controles.enablePan = false;
  controles.minDistance = 10;
  controles.maxDistance = 15;
  // Prépare les boutons une seule fois. La fonction renvoyée actualisera leur position à chaque dessin.
  const placerReperes = preparerReperes(avion, camera, canvas);

  // Redessine la vue puis recale les boutons HTML sur cette image.
  function dessiner() {
    moteur.render(scene, camera);
    placerReperes();
  }

  // Deux angles de départ choisis pour les proportions de cet avion.
  function vueInitiale() {
    // Sous ce rapport largeur / hauteur, choisis une vue plus haute pour un écran vertical.
    if (canvas.clientWidth / canvas.clientHeight < 0.85) {
      // position est l’emplacement de la caméra. target est le point de l’avion qu’elle regarde.
      camera.position.set(-3.01, 19.38, -12.38);
      controles.target.set(0.764, -0.574, -1.292);
    } else {
      // Sur un écran large, cette seconde paire de coordonnées donne une vue de trois quarts.
      camera.position.set(-10.40, 5.25, -9.02);
      controles.target.set(0.095, -2, -2.303);
    }
    // Applique l’orientation après avoir modifié la position de la caméra et sa cible.
    controles.update();
  }

  // Cette fonction sert au premier affichage et chaque fois que la fenêtre change de taille.
  function redimensionner() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    // Le ? choisit la valeur portrait ou paysage. Ces rapports sont réglés pour les deux vues ci-dessus.
    const formatDeReference = camera.aspect < 0.85 ? 0.82 : 1.61;
    // Si la fenêtre est plus étroite que le format de référence, réduis le zoom pour garder les ailes visibles.
    camera.zoom = Math.min(1, camera.aspect / formatDeReference);
    // Recalcule la perspective après les modifications du format et du zoom.
    camera.updateProjectionMatrix();
    // Aligne la taille du dessin sur celle du canvas. false conserve les dimensions définies en CSS.
    moteur.setSize(canvas.clientWidth, canvas.clientHeight, false);
    // Le ! signifie « si la vue n’a pas été manipulée ». Sinon, le visiteur garde son angle actuel.
    if (!vueManipulee) vueInitiale();
    dessiner();
  }

  // Ce booléen mémorise si le visiteur a commencé à déplacer la caméra.
  let vueManipulee = false;
  controles.addEventListener('start', () => { vueManipulee = true; });
  // Transmets la fonction sans parenthèses. Elle sera appelée à chaque mouvement de la caméra.
  controles.addEventListener('change', dessiner);
  // Le clic remet le booléen à false et recalcule la vue de départ.
  recentrer.onclick = () => { vueManipulee = false; redimensionner(); };
  // Écoute les prochains redimensionnements. L’appel juste en dessous dessine immédiatement la première image.
  window.addEventListener('resize', redimensionner);
  redimensionner();
  // La scène est prête. Cache le message de chargement et affiche la commande de recentrage.
  etat.hidden = true;
  recentrer.hidden = false;
}

// Démarre le projet. Si une étape échoue, catch affiche un message et garde le détail dans la console.
afficherRafale().catch(erreur => {
  etat.textContent = 'Chargement impossible. Vérifie le chemin du GLB, le serveur local et la disponibilité de WebGL.';
  console.error(erreur);
});
