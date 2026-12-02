const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

window.scrollState = { y: 0, limit: 1 };

const container = document.querySelector("[data-scroll-container]");

export const locoScroll = new LocomotiveScroll({
  el: container,
  smooth: true,
  multiplier: 0.9,
});
locoScroll.stop();

// Met à jour la hauteur du scroll dès que les images, la police ou la fenêtre changent de taille
new ResizeObserver(() => locoScroll.update()).observe(container);

// Découpage des mots "À propos" + timeline Anime.js
const aboutText = document.querySelector("#about-text");
aboutText.innerHTML = aboutText.textContent
  .trim()
  .split(/\s+/)
  .map((w) => `<span>${w}</span>`)
  .join(" ");

const wordsAnim = anime({
  targets: "#about-text span",
  opacity: [0.15, 1],
  easing: "linear",
  delay: anime.stagger(50),
  autoplay: false,
});

// Apparitions en cascade (.reveal) sur chaque section (y compris les cards)
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const targets = entry.target.querySelectorAll(".reveal");
      if (targets.length) {
        anime({
          targets,
          opacity: [0, 1],
          translateY: [40, 0],
          duration: 800,
          easing: "easeOutCubic",
          delay: anime.stagger(90),
        });
      }

      revealObserver.unobserve(entry.target);
    }
  },
  { threshold: 0.15 },
);
document
  .querySelectorAll("#about, #projects, #skills, #contact, footer")
  .forEach((sec) => revealObserver.observe(sec));

// Éclairage des mots au scroll
locoScroll.on("scroll", ({ scroll, limit }) => {
  const vh = window.innerHeight;
  window.scrollState = { y: scroll.y, limit: limit.y };

  const aboutRect = aboutText.getBoundingClientRect();
  const aboutProgress = clamp((vh * 0.8 - aboutRect.top) / (vh * 0.6), 0, 1);
  wordsAnim.seek(aboutProgress * wordsAnim.duration);
});
