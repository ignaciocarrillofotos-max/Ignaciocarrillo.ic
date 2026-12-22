(() => {
  const page = document.querySelector(".portfolio-page");
  if (!page) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealItems = document.querySelectorAll("[data-reveal]");
  const progress = document.querySelector(".scroll-progress");
  const cursor = document.querySelector(".portfolio-cursor");
  const gallery = document.querySelector(".work-grid");
  const hero = document.querySelector(".hero");

  if (!reducedMotion && "IntersectionObserver" in window) {
    page.classList.add("motion-ready");
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  let scrollScheduled = false;
  function updateScrollProgress() {
    if (!progress || scrollScheduled) return;
    scrollScheduled = true;
    window.requestAnimationFrame(() => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const amount = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
      progress.style.width = `${Math.min(100, Math.max(0, amount))}%`;
      scrollScheduled = false;
    });
  }
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress, { passive: true });
  updateScrollProgress();

  const packButtons = document.querySelectorAll(".pack[data-pack]");
  const packDetails = document.querySelectorAll(".pack-detail[id]");
  packButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.classList.contains("active")));
    button.addEventListener("click", () => {
      const selectedId = button.dataset.pack;
      packButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      packDetails.forEach((detail) => {
        detail.classList.toggle("active", detail.id === selectedId);
      });
    });
  });

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (hero && finePointer && !reducedMotion) {
    let pointerFrame = 0;
    hero.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      pointerFrame = window.requestAnimationFrame(() => {
        const bounds = hero.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        const xPercent = (x / bounds.width) * 100;
        const yPercent = (y / bounds.height) * 100;
        hero.style.setProperty("--pointer-x", `${xPercent}%`);
        hero.style.setProperty("--pointer-y", `${yPercent}%`);
        hero.style.setProperty("--hero-shift-x", `${(0.5 - x / bounds.width) * 18}px`);
        hero.style.setProperty("--hero-shift-y", `${(0.5 - y / bounds.height) * 12}px`);
        hero.classList.add("is-interacting");
        pointerFrame = 0;
      });
    });
    hero.addEventListener("pointerleave", () => {
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      hero.classList.remove("is-interacting");
      hero.style.setProperty("--hero-shift-x", "0px");
      hero.style.setProperty("--hero-shift-y", "0px");
    });
  }

  if (gallery && finePointer && !reducedMotion) {
    gallery.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      if (cursor) {
        cursor.style.left = `${event.clientX}px`;
        cursor.style.top = `${event.clientY}px`;
      }
      const card = event.target.closest(".media-card");
      if (!card) return;
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty("--tilt-x", `${(0.5 - y) * 5}deg`);
      card.style.setProperty("--tilt-y", `${(x - 0.5) * 5}deg`);
      card.style.setProperty("--shine-x", `${x * 100}%`);
      card.style.setProperty("--shine-y", `${y * 100}%`);
    });
    gallery.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && cursor) cursor.classList.add("is-visible");
    });
    gallery.addEventListener("pointerout", (event) => {
      const card = event.target.closest(".media-card");
      if (!card || card.contains(event.relatedTarget)) return;
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
    });
    gallery.addEventListener("pointerleave", () => {
      if (cursor) cursor.classList.remove("is-visible");
      gallery.querySelectorAll(".media-card").forEach((card) => {
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      });
    });
  }

  const reelTrigger = document.querySelector("[data-open-reel]");
  const reelDialog = document.querySelector(".reel-dialog");
  const reelVideo = document.querySelector(".reel-video");
  const reelClose = document.querySelector(".reel-close");
  const reelStatus = document.querySelector(".reel-status");
  if (reelTrigger && reelDialog && reelVideo && reelClose && reelStatus && typeof reelDialog.showModal === "function") {
    reelTrigger.addEventListener("click", (event) => {
      event.preventDefault();
      reelStatus.hidden = true;
      reelDialog.showModal();
      reelVideo.play().catch(() => {
        reelStatus.textContent = "Pulsa reproducir en el vídeo para empezar a verlo.";
        reelStatus.hidden = false;
      });
    });
    reelClose.addEventListener("click", () => reelDialog.close());
    reelDialog.addEventListener("click", (event) => {
      if (event.target === reelDialog) reelDialog.close();
    });
    reelDialog.addEventListener("close", () => {
      reelVideo.pause();
      reelVideo.currentTime = 0;
    });
  }

  const heroVideo = document.querySelector(".hero-bg");
  if (heroVideo && reducedMotion) {
    heroVideo.pause();
  } else if (heroVideo && "IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden) {
        heroVideo.pause();
      } else {
        heroVideo.play().catch(() => {
          heroVideo.controls = true;
        });
      }
    });
    videoObserver.observe(heroVideo);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) heroVideo.pause();
    });
  }
})();
