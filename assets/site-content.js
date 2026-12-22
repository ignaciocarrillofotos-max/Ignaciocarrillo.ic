(function () {
  const STORAGE_KEY = "igc-site-content";
  const MEDIA_DB = "igc-site-media";
  const MEDIA_STORE = "files";
  const defaults = {
    hero: {
      eyebrow: "IG-C · Fotografía & Videografía",
      title: "Historias reales.\nEmociones auténticas.",
      description: "Capturando momentos que permanecerán para siempre."
    },
    sectionText: {
      collaborationsTitle: "Clientes que han confiado en mí",
      collaborationsDescription: "Cada colaboración representa una historia, un reto y la confianza depositada en mi trabajo.",
      galleriesTitle: "Galería",
      galleriesDescription: "Una selección de algunos momentos capturados.",
      servicesTitle: "Servicios",
      servicesDescription: "Cobertura profesional para distintos tipos de proyectos."
    },
    app: {
      name: "CasoTransfer",
      status: "Prototipo en desarrollo",
      description: "Un proyecto tecnológico en desarrollo para compartir archivos digitales.",
      downloads: [
        { id: "web", label: "Prototipo web", detail: "Un mismo acceso desde el navegador de móvil, tablet u ordenador.", actionLabel: "Abrir prototipo", url: "https://casotransfer.ignaciocarrillo.es/", enabled: true },
        { id: "android", label: "App para Android", detail: "La descarga para Android se anunciará cuando esté disponible.", actionLabel: "Descarga próximamente", url: "", enabled: false }
      ]
    },
    collaborations: [
      { id: "yarto", name: "Yarto Events", category: "Eventos", image: "FOTOSVIDEOS/Ignaciocarrillo.IC/yartodj2.jpeg", logo: "FOTOSVIDEOS/logos/yartoeventsblanco.PNG", url: "https://yartoevents.com/" },
      { id: "liga-fp", name: "Liga Deportiva FP", category: "Liga Deportiva FP", image: "FOTOSVIDEOS/birgen.jpg", logo: "FOTOSVIDEOS/logos/FORMACIONPROFESIONAL_LIGA.png", url: "https://ligadeportivafp.com/" },
      { id: "ecosport", name: "Ecosport Triatlón", category: "Ecosport Triatlón", image: "FOTOSVIDEOS/metaabrazo.JPG", logo: "FOTOSVIDEOS/logos/Ecosport-logo.webp", url: "https://triatlonecosport.com/" }
    ],
    galleries: [
      { id: "deportes", name: "Deportes", image: "FOTOSVIDEOS/deportes/deportes-01.jpg", url: "GALERIA/deportes.html" },
      { id: "eventos-djs", name: "Eventos DJs", image: "FOTOSVIDEOS/eventos_djs/eventos_djs-01.JPG", url: "GALERIA/eventos_djs.html" },
      { id: "eventos", name: "Eventos | Corporativos", image: "FOTOSVIDEOS/eventos/eventos-01.jpg", url: "GALERIA/eventos.html" },
      { id: "fauna", name: "Fauna", image: "FOTOSVIDEOS/fauna/fauna-01.jpg", url: "GALERIA/fauna.html" },
      { id: "bodas", name: "Bodas", image: "FOTOSVIDEOS/bodas/boda-01.jpg", url: "GALERIA/bodas.html" },
      { id: "sesiones-personales", name: "Sesiones Personales", image: "FOTOSVIDEOS/sesiones_personales/sesiones_personales-01.jpg", url: "GALERIA/sesiones_personales.html" },
      { id: "coches-transportes", name: "Coches | Transportes", image: "FOTOSVIDEOS/coches_transportes/coches_transportes-1.jpg", url: "GALERIA/coches_transportes.html" },
      { id: "paisajes", name: "Paisajes", image: "FOTOSVIDEOS/paisajes/paisajes-01.jpg", url: "GALERIA/paisajes.html" },
      { id: "miarte", name: "Mi Arte", image: "FOTOSVIDEOS/miarte/miarte-01.jpg", url: "GALERIA/miarte.html" },
      { id: "videos", name: "Vídeos", image: "FOTOSVIDEOS/videos/video_web1.mp4", type: "video", url: "GALERIA/videos.html" }
    ],
    services: [
      { id: "dj-events", name: "Eventos DJs", description: "Capturamos la energía del Show", type: "image", media: "FOTOSVIDEOS/Ignaciocarrillo.IC/DSC08951.jpg" },
      { id: "sports", name: "Eventos Deportivos", description: "Cobertura Profesional.", type: "image", media: "FOTOSVIDEOS/YoDuatlon.jpg" },
      { id: "business", name: "Empresas", description: "Imagen corporativa | Publicidad.", type: "image", media: "FOTOSVIDEOS/Ignaciocarrillo.IC/DSC07485.jpg" },
      { id: "portraits", name: "Sesiones Personales", description: "Retratos únicos", type: "image", media: "FOTOSVIDEOS/sesiones_personales/sesiones_personales-13.jpg" },
      { id: "videoblogs", name: "Videoblogs", description: "Contenido audiovisual", type: "video", media: "FOTOSVIDEOS/videos/video_web1.mp4" },
      { id: "wildlife", name: "Fauna", description: "Naturaleza salvaje", type: "image", media: "FOTOSVIDEOS/Agila_FAUNA.jpg" }
    ],
    contact: {
      heading: "Cuéntame tu idea",
      description: "Y la hacemos realidad.",
      methods: [
        { id: "email", label: "Email", value: "ignaciocarrillo.fotos@gmail.com", href: "mailto:ignaciocarrillo.fotos@gmail.com" },
        { id: "phone", label: "Teléfono", value: "+34 614 53 21 68", href: "tel:+34614532168" },
        { id: "instagram", label: "Instagram", value: "@ignaciocarrillo.ic", href: "https://instagram.com/ignaciocarrillo.ic" },
        { id: "whatsapp", label: "WhatsApp", value: "Escribirme por WhatsApp", href: "https://wa.me/34614532168" }
      ]
    },
    pricing: {
      corporateBasePrice: null,
      packages: [
        {
          id: "little",
          name: "Little Pack",
          price: 160,
          duration: "",
          includesVideoEditing: false,
          description: "Ideal para momentos sencillos",
          includes: ["Evento pequeño", "Fotografía sencilla", "Fotos verticales y horizontales", "Formato JPG", "Cámara Sony a6400 profesional", "Un fotógrafo", "Entrega en 48 h hábiles por WeTransfer"]
        },
        {
          id: "half",
          name: "Half Pack",
          price: 240,
          duration: "",
          includesVideoEditing: true,
          description: "El equilibrio perfecto",
          includes: ["Evento entero", "Fotografía y videografía", "Formato vertical y horizontal", "Formatos JPG, RAW y MP4", "Sony a6400 y DJI Mini 3", "Un fotógrafo", "Entrega en 72 h por WeTransfer"]
        },
        {
          id: "marathon",
          name: "Marathon Pack",
          price: 520,
          duration: "",
          includesVideoEditing: true,
          description: "La experiencia completa",
          includes: ["Evento entero", "Fotografía y videografía", "Formato vertical y horizontal", "Formatos JPG, RAW y MP4", "Sony a6400 y DJI Mini 3", "Uno o dos fotógrafos", "Entrega en 1-2 semanas"]
        }
      ],
      addOns: [
        { id: "video-edit", name: "Edición de vídeo adicional", unit: "por proyecto", price: null },
        { id: "editing", name: "Edición adicional", unit: "por hora", price: null },
        { id: "coverage-time", name: "Hora extra de cobertura", unit: "por hora", price: null },
        { id: "travel", name: "Desplazamiento", unit: "por servicio", price: null },
        { id: "equipment", name: "Material o alquiler de equipo", unit: "según necesidad", price: null },
        { id: "other", name: "Otro extra", unit: "por concepto", price: null }
      ]
    }
  };
  const objectUrls = new Map();

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return structuredClone(defaults);
      let app = { ...defaults.app, ...saved.app };
      if (app.status === "En desarrollo") app.status = defaults.app.status;
      if (app.description === "Un proyecto en desarrollo para compartir archivos digitales de forma más sencilla. El prototipo se puede abrir desde el navegador del móvil, la tablet o el ordenador.") {
        app.description = defaults.app.description;
      }
      if (app.description === "CasoTransfer se podrá usar desde la web en iPhone y Android. También estamos preparando una descarga para Android y un portal web para ordenador. Los accesos estarán disponibles cuando estén listos.") {
        app.description = defaults.app.description;
      }
      if (Array.isArray(saved.app?.downloads)) {
        const oldPlatforms = saved.app.downloads;
        const savedWeb = oldPlatforms.find((item) => ["web", "mobile-web", "desktop"].includes(item.id));
        const savedAndroid = oldPlatforms.find((item) => item.id === "android");
        const web = { ...defaults.app.downloads[0] };
        if (savedWeb && /^https:\/\//i.test(savedWeb.url || "")) {
          web.url = savedWeb.url;
          web.enabled = Boolean(savedWeb.enabled);
        }
        app.downloads = [
          web,
          { ...defaults.app.downloads[1], ...(savedAndroid || {}) }
        ];
      } else {
        app.downloads = defaults.app.downloads;
      }
      return {
        ...structuredClone(defaults),
        ...saved,
        hero: { ...defaults.hero, ...saved.hero },
        sectionText: { ...defaults.sectionText, ...saved.sectionText },
        app,
        collaborations: Array.isArray(saved.collaborations) ? saved.collaborations : defaults.collaborations,
        galleries: Array.isArray(saved.galleries) ? saved.galleries : defaults.galleries,
        services: Array.isArray(saved.services) ? saved.services : defaults.services,
        contact: { ...defaults.contact, ...saved.contact, methods: Array.isArray(saved.contact?.methods) ? saved.contact.methods : defaults.contact.methods },
        pricing: {
          ...defaults.pricing,
          ...saved.pricing,
          packages: Array.isArray(saved.pricing?.packages)
            ? saved.pricing.packages.map((pack) => ({
              ...defaults.pricing.packages.find((defaultPack) => defaultPack.id === pack.id),
              ...pack
            }))
            : defaults.pricing.packages,
          addOns: Array.isArray(saved.pricing?.addOns)
            ? saved.pricing.addOns.map((item) => ({
              ...defaults.pricing.addOns.find((defaultItem) => defaultItem.id === item.id),
              ...item
            }))
            : defaults.pricing.addOns
        }
      };
    } catch (error) {
      return structuredClone(defaults);
    }
  }

  function write(content) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(MEDIA_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(MEDIA_STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function putMedia(id, blob) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(MEDIA_STORE, "readwrite").objectStore(MEDIA_STORE).put(blob, id);
      request.onsuccess = () => { db.close(); resolve(); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }

  async function getMedia(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(MEDIA_STORE).objectStore(MEDIA_STORE).get(id);
      request.onsuccess = () => { db.close(); resolve(request.result || null); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }

  async function allMedia() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const store = db.transaction(MEDIA_STORE).objectStore(MEDIA_STORE);
      const keysRequest = store.getAllKeys();
      keysRequest.onsuccess = () => {
        const valuesRequest = store.getAll();
        valuesRequest.onsuccess = () => {
          db.close();
          resolve(Object.fromEntries(keysRequest.result.map((key, index) => [key, valuesRequest.result[index]])));
        };
        valuesRequest.onerror = () => { db.close(); reject(valuesRequest.error); };
      };
      keysRequest.onerror = () => { db.close(); reject(keysRequest.error); };
    });
  }

  async function resolveMedia(source) {
    if (!source?.startsWith("igc-media:") && !source?.startsWith("igc-media-video:")) return source;
    const id = source.replace(/^igc-media(?:-video)?:/, "");
    if (objectUrls.has(id)) return objectUrls.get(id);
    const blob = await getMedia(id);
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    objectUrls.set(id, url);
    return url;
  }

  function safeLink(value) {
    const link = String(value || "").trim();
    if (/^(https?:|mailto:|tel:)/i.test(link)) return link;
    try {
      if (new URL(link, location.href).origin === location.origin) return link;
    } catch (error) {
      return "#";
    }
    return "#";
  }

  async function renderHome() {
    const content = read();
    const text = document.querySelectorAll("[data-edit-text]");
    text.forEach((element) => {
      const value = content.hero[element.dataset.editText.replace("hero-", "")];
      if (typeof value === "string") element.textContent = value;
    });

    const sectionBindings = [
      ["#colaboraciones .section-head h2", "collaborationsTitle"],
      ["#colaboraciones .section-head .muted", "collaborationsDescription"],
      ["#galeria .section-head h2", "galleriesTitle"],
      ["#galeria .section-head .muted", "galleriesDescription"],
      ["#servicios .section-head h2", "servicesTitle"],
      ["#servicios .section-head .muted", "servicesDescription"]
    ];
    sectionBindings.forEach(([selector, key]) => {
      const element = document.querySelector(selector);
      if (element && typeof content.sectionText[key] === "string") element.textContent = content.sectionText[key];
    });

    const appSection = document.getElementById("casotransfer");
    if (appSection) {
      const app = content.app;
      const name = appSection.querySelector("[data-app-name]");
      const status = appSection.querySelector("[data-app-status]");
      const description = appSection.querySelector("[data-app-description]");
      const downloads = appSection.querySelector("[data-app-downloads]");
      if (name) name.textContent = app.name;
      if (status) status.textContent = app.status;
      if (description) description.textContent = app.description;
      if (downloads) {
        downloads.replaceChildren();
        app.downloads.forEach((platform) => {
          const canOpen = platform.enabled && /^https:\/\//i.test(platform.url || "");
          const option = document.createElement("article");
          option.className = "app-option";
          const optionName = document.createElement("h3");
          optionName.textContent = platform.label;
          const detail = document.createElement("p");
          detail.textContent = platform.detail || "";
          const button = document.createElement(canOpen ? "a" : "button");
          button.className = `btn app-download${canOpen ? " primary" : ""}`;
          const actionLabel = platform.actionLabel || platform.label;
          button.textContent = canOpen || /próximamente/i.test(actionLabel) ? actionLabel : `${actionLabel} · Próximamente`;
          if (canOpen) {
            button.href = platform.url;
            button.target = "_blank";
            button.rel = "noopener";
          } else {
            button.type = "button";
            button.disabled = true;
          }
          option.append(optionName, detail, button);
          downloads.append(option);
        });
      }
    }

    const collaborations = document.querySelector("#colaboraciones .clients");
    if (collaborations) {
      collaborations.replaceChildren();
      for (const item of content.collaborations) {
        const article = document.createElement("article");
        article.className = "client";
        const image = document.createElement("img");
        image.src = await resolveMedia(item.image);
        image.alt = item.name;
        image.loading = "lazy";
        article.append(image);
        if (item.logo) {
          const logo = document.createElement("img");
          logo.className = "client-logo";
          logo.src = await resolveMedia(item.logo);
          logo.alt = `Logotipo ${item.name}`;
          logo.loading = "lazy";
          article.append(logo);
        }
        const name = document.createElement("h3");
        name.textContent = item.name;
        article.append(name);
        const category = document.createElement("p");
        category.textContent = item.category;
        article.append(category);
        if (item.url) {
          const link = document.createElement("a");
          link.className = "btn";
          link.href = safeLink(item.url);
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "Visitar web";
          article.append(link);
        }
        collaborations.append(article);
      }
    }

    const galleryGrid = document.querySelector("#galeria .gallery-grid, #galleryIndex");
    if (galleryGrid) {
      galleryGrid.replaceChildren();
      for (const [index, item] of content.galleries.entries()) {
        const anchor = document.createElement("a");
        anchor.className = "media-card";
        anchor.href = safeLink(item.url);
        const media = document.createElement("span");
        media.className = "media-open";
        let image;
        if (item.type === "video") {
          image = document.createElement("video");
          image.src = await resolveMedia(item.image);
          image.muted = true;
          image.loop = true;
          image.autoplay = true;
          image.playsInline = true;
          image.preload = "metadata";
          image.setAttribute("aria-label", item.name);
        } else {
          image = document.createElement("img");
          image.src = await resolveMedia(item.image);
          image.alt = item.name;
          image.loading = "lazy";
        }
        const scrim = document.createElement("span");
        scrim.className = "media-scrim";
        const meta = document.createElement("span");
        meta.className = "media-meta";
        const number = document.createElement("b");
        number.textContent = String(index + 1).padStart(2, "0");
        const name = document.createElement("small");
        name.textContent = item.name;
        meta.append(number, name);
        media.append(image, scrim, meta);
        anchor.append(media);
        galleryGrid.append(anchor);
      }
    }

    const services = document.querySelector("#servicios .services");
    if (services) {
      services.replaceChildren();
      for (const item of content.services) {
        const article = document.createElement("article");
        article.className = "service";
        if (item.type === "video") {
          const video = document.createElement("video");
          video.autoplay = true;
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.preload = "metadata";
          video.src = await resolveMedia(item.media);
          article.append(video);
        } else {
          const image = document.createElement("img");
          image.src = await resolveMedia(item.media);
          image.alt = item.name;
          image.loading = "lazy";
          article.append(image);
        }
        const overlay = document.createElement("div");
        overlay.className = "overlay";
        const heading = document.createElement("h3");
        heading.textContent = item.name;
        const description = document.createElement("p");
        description.textContent = item.description;
        overlay.append(heading, description);
        article.append(overlay);
        services.append(article);
      }
    }

    const contact = document.querySelector("#contacto");
    if (contact) {
      const heading = contact.querySelector(".section-head h2");
      const description = contact.querySelector(".section-head .muted");
      if (heading) heading.textContent = content.contact.heading;
      if (description) description.textContent = content.contact.description;
      const cards = contact.querySelector(".contact-grid");
      if (cards) {
        cards.replaceChildren();
        content.contact.methods.forEach((method) => {
          const card = document.createElement("div");
          card.className = "contact-card";
          const label = document.createElement("h3");
          label.textContent = method.label;
          const value = document.createElement(method.href ? "a" : "p");
          value.textContent = method.value;
          if (method.href) {
            value.href = safeLink(method.href);
            if (value.href.startsWith("https://")) {
              value.target = "_blank";
              value.rel = "noopener";
            }
          }
          card.append(label, value);
          cards.append(card);
        });
      }
      const actions = contact.querySelector(".actions");
      if (actions) {
        actions.replaceChildren();
        const actionMethods = content.contact.methods.filter((method) => method.href);
        actionMethods.forEach((method, index) => {
          const link = document.createElement("a");
          link.className = `btn${index === 0 ? " primary" : ""}`;
          link.href = safeLink(method.href);
          link.textContent = method.href.startsWith("mailto:") ? "Escribirme ahora" : method.href.includes("wa.me") ? "WhatsApp" : method.label;
          if (link.href.startsWith("https://")) {
            link.target = "_blank";
            link.rel = "noopener";
          }
          actions.append(link);
        });
      }

      const footerContact = document.querySelector(".footer-grid > div:last-child");
      if (footerContact) {
        const heading = footerContact.querySelector("h4");
        footerContact.replaceChildren();
        if (heading) footerContact.append(heading);
        content.contact.methods.slice(0, 3).forEach((method) => {
          const line = document.createElement("p");
          line.textContent = `${method.label}: ${method.value}`;
          footerContact.append(line);
        });
      }
    }

    const albumPath = location.pathname.split("/").pop();
    const album = content.galleries.find((item) => item.url?.split("/").pop() === albumPath);
    if (album) {
      const title = document.querySelector("main .hero h1");
      const description = document.querySelector("main .hero .hero-content > p");
      if (title) title.textContent = album.name;
      if (description && typeof album.description === "string") description.textContent = album.description;
      if (title) document.title = `${album.name} | Ignacio Carrillo — IG-C`;
    }
  }

  window.IGCContent = { defaults, read, write, putMedia, getMedia, allMedia, resolveMedia, renderHome };
  if (document.getElementById("main-content") || document.getElementById("galleryIndex")) renderHome();
})();
