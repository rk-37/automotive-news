import "./style.css";

const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  siteNav?.classList.toggle("is-open", !isOpen);
});

siteNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton?.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
  });
});

const filterButtons = document.querySelectorAll(".filter-button");
const storyCards = document.querySelectorAll(".story-card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");

    storyCards.forEach((card, index) => {
      const shouldShow = filter === "all" || card.dataset.category === filter;
      card.hidden = !shouldShow;
      if (shouldShow) {
        card.style.setProperty("--reveal-delay", `${index * 55}ms`);
      }
    });
  });
});

const dialog = document.querySelector(".story-dialog");
const openStoryButton = document.querySelector("[data-open-story]");
const closeStoryButton = document.querySelector("[data-close-story]");

openStoryButton?.addEventListener("click", () => dialog?.showModal());
closeStoryButton?.addEventListener("click", () => dialog?.close());

dialog?.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelector(".print-button")?.addEventListener("click", () => window.print());

document.querySelector(".newsletter-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = form.querySelector(".form-status");
  const input = form.querySelector("input");

  status.textContent = `Splendid. The next dispatch will find its way to ${input.value}.`;
  form.classList.add("is-sent");
  input.value = "";
});

const revealTargets = document.querySelectorAll(
  ".section-heading, .story-card, .workshop-section, .profile-card, .archive, .newsletter",
);

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

revealTargets.forEach((target) => observer.observe(target));
