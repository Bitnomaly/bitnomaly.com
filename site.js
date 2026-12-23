// Small helpers for the games: arrows, small pictures, and a click for the big one. Nothing is saved, nothing is sent.
const box = document.querySelector("dialog"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const games = [...document.querySelectorAll(".game")].map(game => {
  const reel = game.querySelector(".reel"), shots = [...reel.children], small = [...game.querySelectorAll(".thumbs button")];
  const now = () => Math.round(reel.scrollLeft / reel.clientWidth);
  const go = i => reel.scrollTo({ left: ((i + shots.length) % shots.length) * reel.clientWidth, behavior: calm.matches ? "auto" : "smooth" });
  const mark = () => small.forEach((b, i) => i === now() ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  game.querySelector(".arrow.back").addEventListener("click", () => go(now() - 1));
  game.querySelector(".arrow.on").addEventListener("click", () => go(now() + 1));
  small.forEach((b, i) => b.addEventListener("click", () => go(i)));
  reel.addEventListener("scroll", mark, { passive: true }); mark();
  shots.forEach(s => s.addEventListener("click", () => { const i = s.querySelector("img"), big = box.querySelector("img"); big.src = s.dataset.big; big.alt = i.alt; box.showModal(); }));
  return { step: d => go(now() + d), away: () => { const r = game.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); } };
});
if (games.length) {
  addEventListener("keydown", e => {          // the arrow keys move the pictures of the game in front of you
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !box.open) games.reduce((a, b) => b.away() < a.away() ? b : a).step(d);
  });
  box.addEventListener("click", () => box.close());
}
