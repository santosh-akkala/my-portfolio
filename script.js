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

const profileImage = document.querySelector(".profile-photo__image");
if (profileImage) {
  const showProfileImage = () => {
    profileImage.hidden = false;
    const placeholderText = profileImage.parentElement.querySelector("span");
    if (placeholderText) {
      placeholderText.hidden = true;
    }
  };

  profileImage.addEventListener("load", showProfileImage);
  if (profileImage.complete && profileImage.naturalWidth > 0) {
    showProfileImage();
  }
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

const assistantLauncher = document.querySelector("#assistant-launcher");
const assistantPanel = document.querySelector("#assistant-panel");
const assistantClose = document.querySelector(".assistant-close");
const assistantForm = document.querySelector("#assistant-form");
const assistantInput = document.querySelector("#assistant-input");
const assistantMessages = document.querySelector("#assistant-messages");

if (
  assistantLauncher &&
  assistantPanel &&
  assistantClose &&
  assistantForm &&
  assistantInput &&
  assistantMessages
) {
  const setAssistantOpen = (isOpen) => {
    assistantPanel.hidden = !isOpen;
    assistantLauncher.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      assistantInput.focus();
    } else {
      assistantLauncher.focus();
    }
  };

  const addAssistantMessage = (message, sender) => {
    const messageElement = document.createElement("p");
    messageElement.className = `assistant-message assistant-message--${sender}`;
    messageElement.textContent = message;
    assistantMessages.append(messageElement);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
    return messageElement;
  };

  

  const submitQuestion = async (question) => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      return;
    }

    addAssistantMessage(trimmedQuestion, "user");
    const responseMessage = addAssistantMessage("Thinking...", "bot");

    try {
      responseMessage.textContent = await sendToBackend(trimmedQuestion);
    } catch (error) {
      console.error("Assistant request failed:", error);
      responseMessage.textContent =
        error instanceof Error
          ? `Unable to get a response: ${error.message}`
          : "Unable to get a response from the assistant.";
    }
  };

  assistantLauncher.addEventListener("click", () => setAssistantOpen(true));
  assistantClose.addEventListener("click", () => setAssistantOpen(false));

  assistantPanel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setAssistantOpen(false);
    }
  });
  assistantForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitQuestion(assistantInput.value);
    assistantInput.value = "";
    assistantInput.focus();
  });
  assistantPanel.querySelectorAll(".assistant-prompts button").forEach((prompt) => {
    prompt.addEventListener("click", () => submitQuestion(prompt.textContent || ""));
  });
}
async function sendToBackend(message) {
  const response = await fetch("http://127.0.0.1:8000/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ message })
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Backend returned an invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(data.detail || `Backend request failed (HTTP ${response.status}).`);
  }

  if (typeof data.answer !== "string" || !data.answer.trim()) {
    throw new Error("Backend response did not include an answer.");
  }

  return data.answer;
}