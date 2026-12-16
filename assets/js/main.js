/* ==========================================================================
   CET138 Full Stack Development — Assignment 1 ePortfolio
   Main Portfolio Script (Vanilla ES6+, Offline-Safe IIFE)
   Note: Uses a classic IIFE rather than ES modules so the portfolio works
         reliably when extracted and opened directly via file:// as well as
         over HTTP/HTTPS.
   ========================================================================== */
(function () {
  "use strict";

  const THEME_KEY = "cet138-portfolio-theme";
  const root = document.documentElement;

  /* ---------- Safe localStorage helpers ---------- */
  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      /* Ignore storage restrictions in strict private/sandboxed browsing */
    }
  }

  /* ---------- 1. Light / Dark Theme Toggle ---------- */
  function initTheme() {
    const toggleBtn = document.getElementById("theme-toggle");
    if (!toggleBtn) return;

    const labelEl = toggleBtn.querySelector(".theme-label");

    function applyTheme(theme, persist) {
      root.setAttribute("data-theme", theme);
      const isDark = theme === "dark";
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light theme" : "Switch to dark theme"
      );
      if (labelEl) {
        labelEl.textContent = isDark ? "Light" : "Dark";
      }
      if (persist) {
        writeStorage(THEME_KEY, theme);
      }
    }

    const current = root.getAttribute("data-theme") || readStorage(THEME_KEY) || "light";
    applyTheme(current, false);

    toggleBtn.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  /* ---------- 2. Responsive Mobile Navigation ---------- */
  function initMobileNav() {
    const menuBtn = document.getElementById("menu-toggle");
    const nav = document.getElementById("primary-nav");
    if (!menuBtn || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    }

    menuBtn.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        menuBtn.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        nav.classList.contains("is-open") &&
        !nav.contains(event.target) &&
        !menuBtn.contains(event.target)
      ) {
        setOpen(false);
      }
    });
  }

  /* ---------- 3. Reading Progress Bar ---------- */
  function initReadingProgress() {
    const bar = document.getElementById("reading-progress");
    if (!bar) return;

    let ticking = false;

    function update() {
      const scrollTop = window.scrollY || root.scrollTop;
      const docHeight = root.scrollHeight - root.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + "%";
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    update();
  }

  /* ---------- 4. Scrollspy Active Navigation ---------- */
  function initScrollspy() {
    const navLinks = Array.from(document.querySelectorAll('#primary-nav a[href^="#"]'));
    if (!navLinks.length || !("IntersectionObserver" in window)) return;

    const sectionMap = new Map();
    navLinks.forEach(function (link) {
      const id = link.getAttribute("href").slice(1);
      const section = document.getElementById(id);
      if (section) sectionMap.set(section, link);
    });

    function setActive(activeLink) {
      navLinks.forEach(function (link) {
        const match = link === activeLink;
        link.classList.toggle("is-active", match);
        if (match) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    const observer = new IntersectionObserver(
      function (entries) {
        const visible = entries
          .filter(function (entry) { return entry.isIntersecting; })
          .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });

        if (visible.length > 0) {
          const link = sectionMap.get(visible[0].target);
          if (link) setActive(link);
        }
      },
      {
        rootMargin: "-18% 0px -65% 0px",
        threshold: [0, 0.15, 0.4, 0.7]
      }
    );

    sectionMap.forEach(function (_, section) {
      observer.observe(section);
    });

    window.addEventListener(
      "scroll",
      function () {
        if ((window.scrollY || root.scrollTop) < 160) {
          setActive(null);
        }
      },
      { passive: true }
    );
  }

  /* ---------- 5. Copy-to-Clipboard on Code Blocks ---------- */
  function copyTextFallback(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function initCopyButtons() {
    document.addEventListener("click", function (event) {
      const btn = event.target.closest(".copy-btn");
      if (!btn) return;

      const block = btn.closest(".code-block");
      const codeEl = block ? block.querySelector("pre code") : null;
      if (!codeEl) return;

      const text = codeEl.textContent || "";

      function showCopied() {
        const original = btn.dataset.label || btn.textContent;
        btn.dataset.label = original;
        btn.textContent = "Copied";
        btn.classList.add("is-copied");
        window.setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove("is-copied");
        }, 1600);
      }

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(showCopied).catch(function () {
          if (copyTextFallback(text)) showCopied();
        });
      } else if (copyTextFallback(text)) {
        showCopied();
      }
    });
  }

  /* ---------- 6. Lazy Inline Working-Demo Previews ---------- */
  function initInlinePreviews() {
    document.addEventListener("click", function (event) {
      const toggle = event.target.closest("[data-preview-toggle]");
      if (toggle) {
        const targetId = toggle.getAttribute("data-preview-toggle");
        const drawer = document.getElementById(targetId);
        if (!drawer) return;

        const willOpen = drawer.hidden;
        drawer.hidden = !willOpen;
        toggle.setAttribute("aria-expanded", String(willOpen));

        const label = toggle.querySelector("span");
        if (label) {
          label.textContent = willOpen ? "Hide Inline Preview" : "Preview Inline";
        }

        if (willOpen) {
          const iframe = drawer.querySelector("iframe[data-src]");
          if (iframe && !iframe.getAttribute("src")) {
            iframe.setAttribute("src", iframe.getAttribute("data-src"));
          }
        }
        return;
      }

      const sizeBtn = event.target.closest("[data-preview-size]");
      if (sizeBtn) {
        const drawer = sizeBtn.closest(".preview-drawer");
        const iframe = drawer ? drawer.querySelector(".preview-frame") : null;
        if (!iframe) return;

        const mode = sizeBtn.getAttribute("data-preview-size");
        iframe.classList.toggle("is-mobile", mode === "mobile");

        drawer.querySelectorAll("[data-preview-size]").forEach(function (btn) {
          btn.classList.toggle("is-active", btn === sizeBtn);
          btn.setAttribute("aria-pressed", String(btn === sizeBtn));
        });
      }
    });
  }

  /* ---------- Initialise ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initMobileNav();
    initReadingProgress();
    initScrollspy();
    initCopyButtons();
    initInlinePreviews();
  });
})();
