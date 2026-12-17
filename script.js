"use strict";

const navigation = document.querySelector('nav[aria-label="Main navigation"]');
const navigationLinks = navigation
  ? Array.from(navigation.querySelectorAll('a[href^="#"]'))
  : [];
const navigationList = navigation ? navigation.querySelector("ul") : null;
const mobileNavigation = window.matchMedia("(max-width: 760px)");

const themeToggle = document.querySelector("#theme-toggle");
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.textContent = isDark ? "Light mode" : "Dark mode";
  });
}

if (navigation && navigationList) {
  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "nav-toggle";
  menuButton.textContent = "Menu";
  menuButton.setAttribute("aria-controls", "primary-navigation");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation menu");

  navigationList.id = "primary-navigation";
  navigation.insertBefore(menuButton, navigationList);

  const setMenuOpen = (isOpen) => {
    const shouldShowMenu = !mobileNavigation.matches || isOpen;
    navigationList.hidden = !shouldShowMenu;
    menuButton.setAttribute("aria-expanded", String(isOpen && mobileNavigation.matches));
    menuButton.setAttribute(
      "aria-label",
      isOpen && mobileNavigation.matches ? "Close navigation menu" : "Open navigation menu"
    );
  };

  setMenuOpen(false);

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  navigationLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (mobileNavigation.matches) {
        setMenuOpen(false);
      }
    });
  });

  navigation.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuButton.focus();
    }
  });

  mobileNavigation.addEventListener("change", () => setMenuOpen(false));
}

const yearElement = document.querySelector("#current-year");
if (yearElement) {
  const currentYear = new Date().getFullYear();
  yearElement.textContent = String(currentYear);
  yearElement.dateTime = String(currentYear);
}

const scrollProgress = document.createElement("div");
const scrollProgressFill = document.createElement("span");
scrollProgress.className = "scroll-progress";
scrollProgress.setAttribute("role", "progressbar");
scrollProgress.setAttribute("aria-label", "Page scroll progress");
scrollProgress.setAttribute("aria-valuemin", "0");
scrollProgress.setAttribute("aria-valuemax", "100");
scrollProgress.setAttribute("aria-valuenow", "0");
scrollProgress.append(scrollProgressFill);
document.body.prepend(scrollProgress);

let progressUpdateQueued = false;
const updateScrollProgress = () => {
  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    scrollableHeight > 0
      ? Math.min(100, Math.round((window.scrollY / scrollableHeight) * 100))
      : 0;

  scrollProgressFill.style.transform = `scaleX(${progress / 100})`;
  scrollProgress.setAttribute("aria-valuenow", String(progress));
  progressUpdateQueued = false;
};

const queueScrollProgressUpdate = () => {
  if (!progressUpdateQueued) {
    progressUpdateQueued = true;
    window.requestAnimationFrame(updateScrollProgress);
  }
};

window.addEventListener("scroll", queueScrollProgressUpdate, { passive: true });
window.addEventListener("resize", queueScrollProgressUpdate);
updateScrollProgress();

if (
  "IntersectionObserver" in window &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  document.querySelectorAll("main > section:not(#home)").forEach((section) => {
    section.classList.add("scroll-reveal");
    revealObserver.observe(section);
  });
}

if ("IntersectionObserver" in window) {
  const sections = navigationLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter((section) => section !== null);

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        navigationLinks.forEach((link) => {
          if (link.hash === `#${entry.target.id}`) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    },
    { rootMargin: "-30% 0px -60% 0px" }
  );

  sections.forEach((section) => sectionObserver.observe(section));
}