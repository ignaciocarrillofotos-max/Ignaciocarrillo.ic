(() => {
  const page = document.querySelector(".portfolio-page");
  if (!page) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealItems = document.querySelectorAll("[data-reveal]");
  const progress = document.querySelector(".scroll-progress");
  const cursor = document.querySelector(".portfolio-cursor");
  const gallery = document.querySelector(".work-grid");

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

  if (gallery && cursor && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    gallery.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
    });
    gallery.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") cursor.classList.add("is-visible");
    });
    gallery.addEventListener("pointerleave", () => {
      cursor.classList.remove("is-visible");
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
