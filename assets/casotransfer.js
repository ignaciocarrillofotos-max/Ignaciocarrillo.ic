(() => {
  document.documentElement.classList.remove("ct-no-js");
  const page = document.querySelector(".ct-page");
  if (!page) return;

  const nav = document.querySelector(".ct-nav");
  const menuButton = document.querySelector(".ct-menu-button");
  const localContentUrl = new URL("../data/casotransfer-content.json", document.currentScript.src);
  const apiEndpoint = document.querySelector('meta[name="casotransfer-content-api"]')?.content.trim();
  const isPreview = new URLSearchParams(location.search).get("preview") === "1";
  const previewKey = "ct-landing-content";
  const objectUrls = new Set();

  function closeMenu() {
    nav?.classList.remove("ct-nav-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Abrir menú");
  }

  menuButton?.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") !== "true";
    nav?.classList.toggle("ct-nav-open", expanded);
    menuButton.setAttribute("aria-expanded", String(expanded));
    menuButton.setAttribute("aria-label", expanded ? "Cerrar menú" : "Abrir menú");
  });

  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 680) closeMenu();
  }, { passive: true });

  const year = document.getElementById("ct-year");
  if (year) year.textContent = String(new Date().getFullYear());

  function safeMediaUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value, document.baseURI);
      const localDevelopment = ["localhost", "127.0.0.1"].includes(url.hostname);
      if (
        url.username ||
        url.password ||
        (url.protocol !== "https:" && !(localDevelopment && url.protocol === "http:"))
      ) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function localMedia(id) {
    if (!isPreview || !id || !window.indexedDB) return Promise.resolve(null);
    return new Promise((resolve) => {
      const request = indexedDB.open("casotransfer-media", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("files");
      request.onerror = () => resolve(null);
      request.onsuccess = () => {
        const db = request.result;
        const read = db.transaction("files").objectStore("files").get(id);
        read.onsuccess = () => {
          const blob = read.result;
          db.close();
          if (!blob) return resolve(null);
          const url = URL.createObjectURL(blob);
          objectUrls.add(url);
          resolve(url);
        };
        read.onerror = () => {
          db.close();
          resolve(null);
        };
      };
    });
  }

  async function resolveMediaUrl(value) {
    if (typeof value !== "string") return null;
    if (value.startsWith("ct-local:")) return localMedia(value.slice("ct-local:".length));
    return safeMediaUrl(value);
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === "string") element.textContent = text;
    return element;
  }

  function renderAudiences(items) {
    if (!Array.isArray(items) || !items.length) return;
    const list = document.querySelector('[data-content-list="audiences"]');
    if (!list) return;
    const fragment = document.createDocumentFragment();
    items.forEach((item, index) => {
      if (typeof item?.title !== "string" || typeof item?.description !== "string") return;
      const card = make("article", "ct-audience-card");
      card.append(make("span", "", String(index + 1).padStart(2, "0")));
      card.append(make("h3", "", item.title), make("p", "", item.description));
      fragment.append(card);
    });
    if (fragment.childElementCount) list.replaceChildren(fragment);
  }

  async function renderShowcase(items) {
    if (!Array.isArray(items) || !items.length) return;
    const list = document.querySelector('[data-content-list="showcase"]');
    if (!list) return;
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      if (typeof item?.title !== "string" || typeof item?.description !== "string") continue;
      const card = make("article", `ct-media-card${item.featured ? " ct-media-large" : ""}${item.wide ? " ct-media-wide" : ""}`);
      const mediaUrl = await resolveMediaUrl(item.src);
      if (mediaUrl && item.kind === "image") {
        const image = make("img", "ct-media-item-image");
        image.src = mediaUrl;
        image.alt = typeof item.alt === "string" ? item.alt : item.title;
        image.loading = "lazy";
        card.append(image);
      } else if (mediaUrl && item.kind === "video") {
        const video = make("video", "ct-media-item-video");
        video.controls = true;
        video.preload = "metadata";
        video.playsInline = true;
        video.setAttribute("aria-label", item.title);
        video.addEventListener("pointerenter", (event) => {
          if (event.pointerType !== "mouse") return;
          video.muted = true;
          video.play().catch((error) => {
            console.warn("CasoTransfer: no se pudo iniciar el vídeo al pasar el cursor.", error);
          });
        });
        video.addEventListener("pointerleave", (event) => {
          if (event.pointerType === "mouse") video.pause();
        });
        const source = document.createElement("source");
        source.src = mediaUrl;
        const extension = item.src.split(/[?#]/)[0].split(".").pop().toLowerCase();
        source.type = { webm: "video/webm", mov: "video/quicktime" }[extension] || "video/mp4";
        video.append(source);
        card.append(video);
      } else {
        const placeholder = make("div", "ct-media-placeholder");
        const iconClass = item.kind === "presenter" ? "ct-person-icon" : item.kind === "image" ? "ct-image-icon" : "ct-play-icon";
        const icon = make("span", `ct-placeholder-icon ${iconClass}`, item.kind === "presenter" ? "CT" : "");
        icon.setAttribute("aria-hidden", "true");
        const label = make("span", "", typeof item.label === "string" ? item.label : "CONTENIDO EN PREPARACIÓN");
        placeholder.append(icon, label);
        card.append(placeholder);
      }
      const caption = make("div", "ct-media-caption");
      caption.append(make("h3", "", item.title), make("p", "", item.description));
      card.append(caption);
      fragment.append(card);
    }
    if (fragment.childElementCount) list.replaceChildren(fragment);
  }

  function renderFaq(items) {
    if (!Array.isArray(items) || !items.length) return;
    const list = document.querySelector('[data-content-list="faq"]');
    if (!list) return;
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      if (typeof item?.question !== "string" || typeof item?.answer !== "string") return;
      const details = make("details");
      const summary = make("summary", "", item.question);
      summary.append(make("span", ""));
      summary.lastElementChild.setAttribute("aria-hidden", "true");
      details.append(summary, make("p", "", item.answer));
      fragment.append(details);
    });
    if (fragment.childElementCount) list.replaceChildren(fragment);
  }

  function renderNews(items) {
    if (!Array.isArray(items) || !items.length) return;
    const list = document.querySelector('[data-content-list="news"]');
    if (!list) return;
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      if (typeof item?.title !== "string" || typeof item?.description !== "string") return;
      const card = make("article", "ct-news-card");
      if (typeof item.date === "string") card.append(make("p", "ct-news-date", item.date));
      card.append(make("h3", "", item.title), make("p", "", item.description));
      fragment.append(card);
    });
    if (fragment.childElementCount) list.replaceChildren(fragment);
  }

  async function renderBranding(branding) {
    if (!branding || typeof branding !== "object" || Array.isArray(branding)) return;
    if (typeof branding.name === "string" && branding.name.trim()) {
      document.title = `${branding.name} — Grandes archivos. Grandes ideas.`;
      document.querySelectorAll(".ct-brand").forEach((element) => {
        element.setAttribute("aria-label", `${branding.name} — inicio`);
      });
    }

    const markUrl = await resolveMediaUrl(branding.markUrl);
    if (markUrl) {
      document.querySelectorAll("[data-brand-mark], [data-app-icon]").forEach((mark) => {
        mark.style.backgroundImage = `url("${markUrl}")`;
        mark.textContent = "";
      });
      const favicon = document.querySelector('link[rel="icon"]');
      if (favicon) favicon.href = markUrl;
    }

    const logoUrl = await resolveMediaUrl(branding.logoUrl);
    if (logoUrl) {
      document.querySelectorAll("[data-brand-logo]").forEach((image) => {
        image.src = logoUrl;
        image.alt = `${branding.name || "CasoTransfer"} — logotipo`;
      });
    }
  }

  async function applyContent(content) {
    if (!content || typeof content !== "object" || Array.isArray(content)) {
      throw new TypeError("El contenido de CasoTransfer debe ser un objeto JSON.");
    }
    await renderBranding(content.branding);
    if (content.copy && typeof content.copy === "object" && !Array.isArray(content.copy)) {
      document.querySelectorAll("[data-copy]").forEach((element) => {
        const key = element.dataset.copy;
        if (typeof content.copy[key] === "string") element.textContent = content.copy[key];
      });
    }
    renderAudiences(content.audiences);
    await renderShowcase(content.showcase);
    renderNews(content.news);
    renderFaq(content.faq);
    document.querySelectorAll(".ct-reveal").forEach((element) => observer?.observe(element));
  }

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("ct-visible");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12 })
    : null;

  function enableReveals() {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll(".ct-section, .ct-legal").forEach((section) => {
      section.querySelectorAll(".ct-section-heading, .ct-intro-copy, .ct-audience-card, .ct-media-card, .ct-updates-empty, .ct-community-panel, .ct-faq-list details, .ct-legal-inner").forEach((element) => {
        element.classList.add("ct-reveal");
        if (prefersReducedMotion || !observer) element.classList.add("ct-visible");
        else observer.observe(element);
      });
    });
  }

  enableReveals();

  async function loadContent() {
    if (isPreview) {
      const draft = localStorage.getItem(previewKey);
      if (draft) {
        await applyContent(JSON.parse(draft));
        return;
      }
    }

    const configuredUrl = apiEndpoint ? safeMediaUrl(apiEndpoint) : null;
    if (apiEndpoint && !configuredUrl) {
      console.error("CasoTransfer: el endpoint de contenido debe usar HTTPS.");
    }
    const contentUrl = configuredUrl || localContentUrl.href;
    const response = await fetch(contentUrl, {
      headers: { Accept: "application/json" },
      credentials: new URL(contentUrl).origin === location.origin ? "same-origin" : "omit",
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`Error HTTP ${response.status} al cargar el contenido.`);
    await applyContent(await response.json());
  }

  loadContent().catch((error) => {
    console.error("CasoTransfer: no se pudo cargar el contenido; se mantiene la versión estática.", error);
  });
  window.addEventListener("pagehide", () => {
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
  }, { once: true });
})();
