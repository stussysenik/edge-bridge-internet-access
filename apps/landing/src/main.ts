import "./tokens.css";
import "./styles.css";

const revealTargets = document.querySelectorAll<HTMLElement>(".step, .constraint, .proof-card, .code-card, .visual-card");
for (const el of revealTargets) el.classList.add("reveal");

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!prefersReduced && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 },
  );
  for (const el of revealTargets) observer.observe(el);
} else {
  for (const el of revealTargets) el.classList.add("is-visible");
}
