const root = document.documentElement;
const header = document.querySelector("[data-header]");
const themeToggle = document.querySelector("[data-theme-toggle]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const mobileMenu = document.querySelector("[data-mobile-menu]");

const savedTheme = localStorage.getItem("dinesh-theme");
if (savedTheme === "dark") delete root.dataset.theme;

function syncThemeButton() {
  const isLight = root.dataset.theme === "light";
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
}

syncThemeButton();

themeToggle.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
  if (nextTheme === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;
  localStorage.setItem("dinesh-theme", nextTheme);
  syncThemeButton();
});

function closeMenu() {
  menuToggle.classList.remove("is-open");
  mobileMenu.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.classList.toggle("is-open", !isOpen);
  mobileMenu.classList.toggle("is-open", !isOpen);
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
});

mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

window.addEventListener("scroll", () => {
  header.classList.toggle("is-scrolled", window.scrollY > 16);
}, { passive: true });

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    observer.unobserve(entry.target);
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

const filterButtons = document.querySelectorAll("[data-filter]");
const projectCards = document.querySelectorAll("[data-category]");
const emptyState = document.querySelector("[data-empty-state]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    let visibleCount = 0;

    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });
    projectCards.forEach((card) => {
      const isVisible = filter === "all" || card.dataset.category.split(" ").includes(filter);
      card.classList.toggle("is-hidden", !isVisible);
      if (isVisible) visibleCount += 1;
    });
    emptyState.hidden = visibleCount > 0;
  });
});

const sectionLinks = [...document.querySelectorAll('.desktop-nav a[href^="#"]:not([href="#"])')];
const sections = sectionLinks
  .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
  .filter(Boolean);

const activeSectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    sectionLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
  });
}, { rootMargin: "-35% 0px -55% 0px" });

sections.forEach((section) => activeSectionObserver.observe(section));

const copyButton = document.querySelector("[data-copy-email]");
const copyLabel = document.querySelector("[data-copy-label]");
const toast = document.querySelector("[data-toast]");
let toastTimer;

copyButton.addEventListener("click", async () => {
  const email = copyButton.dataset.copyEmail;
  try {
    await navigator.clipboard.writeText(email);
    copyLabel.textContent = "Copied";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      copyLabel.textContent = "⌘ C";
    }, 2200);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.classList.contains("is-open")) {
    closeMenu();
    menuToggle.focus();
  }
});

const samples = {
  known: {
    log: "Batch input file missing: daily.csv",
    check: "Matches the missing-file rule.",
    route: "Rule-based classification",
    result: "Missing input. Check the upstream file delivery."
  },
  novel: {
    log: "Merge stopped after inputs arrived in an unexpected order",
    check: "No configured rule matches this message.",
    route: "Gemini fallback",
    result: "Possible sequencing issue. Inspect job dependencies and input timestamps."
  }
};
const trace = document.querySelector(".trace-panel");
function showTrace() {
  const sample = samples[trace.querySelector("input:checked").value];
  for (const [key, value] of Object.entries(sample)) {
    trace.querySelector(`[data-${key}]`).textContent = value;
  }
}
trace.addEventListener("change", showTrace);
showTrace();

function revealLinkedProject() {
  const card = document.getElementById(location.hash.slice(1));
  if (card?.matches(".project-card.is-hidden")) {
    document.querySelector('[data-filter="all"]').click();
    card.scrollIntoView();
  }
}
window.addEventListener("hashchange", revealLinkedProject);
