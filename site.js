// Small helpers for the game page: arrows, small pictures, and a click for the big one. Nothing is saved, nothing is sent.
const reel = document.querySelector(".reel");
if (reel) {
  const shots = [...reel.children], small = [...document.querySelectorAll(".thumbs button")], box = document.querySelector("dialog");
  const now = () => Math.round(reel.scrollLeft / reel.clientWidth), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const go = i => reel.scrollTo({ left: ((i + shots.length) % shots.length) * reel.clientWidth, behavior: calm.matches ? "auto" : "smooth" });
  const mark = () => small.forEach((b, i) => i === now() ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  document.querySelector(".arrow.back").addEventListener("click", () => go(now() - 1));
  document.querySelector(".arrow.on").addEventListener("click", () => go(now() + 1));
  small.forEach((b, i) => b.addEventListener("click", () => go(i)));
  reel.addEventListener("scroll", mark, { passive: true }); mark();
  addEventListener("keydown", e => { if (box.open) return; if (e.key === "ArrowRight") go(now() + 1); if (e.key === "ArrowLeft") go(now() - 1); });
  shots.forEach(s => s.addEventListener("click", () => { const i = s.querySelector("img"), big = box.querySelector("img"); big.src = s.dataset.big; big.alt = i.alt; box.showModal(); }));
  box.addEventListener("click", () => box.close());
}
