import "./style.css";

/* Reading progress along the top of the sheet. */
const progress = document.querySelector(".reading-progress span");
const article = document.querySelector(".article-page");

if (progress && article) {
  const update = () => {
    const start = article.offsetTop;
    const span = article.offsetHeight - window.innerHeight;
    const travelled = window.scrollY - start;
    const ratio = span > 0 ? Math.min(Math.max(travelled / span, 0), 1) : 0;
    progress.style.transform = `scaleX(${ratio})`;
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

/* Copy link, with the button itself as the confirmation. */
document.querySelector("[data-copy-link]")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const original = button.innerHTML;

  try {
    await navigator.clipboard.writeText(window.location.href);
    button.innerHTML = 'Copied <span aria-hidden="true">✓</span>';
  } catch {
    button.innerHTML = 'Press ⌘C <span aria-hidden="true">⧉</span>';
  }

  button.classList.add("is-done");
  window.setTimeout(() => {
    button.innerHTML = original;
    button.classList.remove("is-done");
  }, 2200);
});

document.querySelector("[data-print-article]")?.addEventListener("click", () => window.print());

/* Bars draw themselves in when the figure arrives on screen. */
const revealTargets = document.querySelectorAll(
  ".data-figure, .stat-row, .article-pullquote, .article-quote, .key-facts, .related-card, .article-sources",
);

if (revealTargets.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 },
  );

  revealTargets.forEach((target) => observer.observe(target));
}

/* Subheads become quiet anchors, so a section can be linked directly. */
document.querySelectorAll(".article-subhead[id]").forEach((heading) => {
  const anchor = document.createElement("a");
  anchor.className = "subhead-anchor";
  anchor.href = `#${heading.id}`;
  anchor.setAttribute("aria-label", `Link to “${heading.textContent}”`);
  anchor.innerHTML = "<span aria-hidden='true'>§</span>";
  heading.append(anchor);
});

/* A deep-linked subhead gets a moment of emphasis on arrival. */
const flashTarget = () => {
  if (!window.location.hash) return;
  const target = document.querySelector(window.location.hash);
  if (!target?.classList.contains("article-subhead")) return;
  target.classList.add("is-targeted");
  window.setTimeout(() => target.classList.remove("is-targeted"), 2400);
};

window.addEventListener("hashchange", flashTarget);
flashTarget();
