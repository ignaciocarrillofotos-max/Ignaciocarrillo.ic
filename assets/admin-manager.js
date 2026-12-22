(function () {
  const contentApi = window.IGCContent;
  if (!contentApi) return;

  const root = document.getElementById("contentManager");
  const status = document.getElementById("managerStatus");
  let content = contentApi.read();

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function field(parent, label, value, onChange, options = {}) {
    const wrapper = make("label", "admin-field");
    wrapper.append(make("span", "", label));
    const input = options.multiline ? make("textarea") : make("input");
    if (options.type) input.type = options.type;
    if (options.options) {
      const select = make("select");
      options.options.forEach(([optionValue, optionLabel]) => {
        const option = make("option", "", optionLabel);
        option.value = optionValue;
        select.append(option);
      });
      input.replaceWith(select);
      select.value = value || options.options[0][0];
      select.addEventListener("change", () => onChange(select.value));
      wrapper.append(select);
      parent.append(wrapper);
      return select;
    }
    input.value = value || "";
    input.placeholder = options.placeholder || "";
    input.addEventListener("input", () => onChange(input.value));
    wrapper.append(input);
    parent.append(wrapper);
    return input;
  }

  function checkboxField(parent, label, checked, onChange) {
    const wrapper = make("label", "admin-checkbox");
    const input = make("input");
    input.type = "checkbox";
    input.checked = Boolean(checked);
    input.addEventListener("change", () => onChange(input.checked));
    wrapper.append(input, make("span", "", label));
    parent.append(wrapper);
  }

  function priceField(parent, label, value, onChange) {
    const wrapper = make("label", "admin-field");
    wrapper.append(make("span", "", label));
    const input = make("input");
    input.type = "number";
    input.min = "0";
    input.step = "0.01";
    input.value = value ?? "";
    input.placeholder = "Dejar vacío para «A consultar»";
    input.addEventListener("input", () => {
      if (!input.value.trim()) {
        onChange(null);
        return;
      }
      const amount = Number(input.value);
      if (Number.isFinite(amount) && amount >= 0) onChange(amount);
    });
    wrapper.append(input);
    parent.append(wrapper);
  }

  function makeId(prefix) {
    return `${prefix}-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
  }

  function save() {
    try {
      contentApi.write(content);
      status.textContent = "Cambios guardados en este navegador. Abre «Ver cambios» para comprobarlos.";
      status.classList.add("is-success");
    } catch (error) {
      status.textContent = "No se pudieron guardar los cambios. Exporta una copia o reduce las imágenes.";
      status.classList.remove("is-success");
    }
  }

  function updateRecord(collection, index, key, value) {
    content[collection][index][key] = value;
  }

  function uploadField(parent, label, value, onChange, accept) {
    const wrapper = make("div", "admin-field");
    wrapper.append(make("span", "", label));
    const input = make("input");
    input.value = value || "";
    input.placeholder = "Ruta del repositorio o URL";
    input.addEventListener("input", () => onChange(input.value));
    wrapper.append(input);
    const file = make("input");
    file.type = "file";
    file.accept = accept;
    file.addEventListener("change", async () => {
      const selected = file.files?.[0];
      if (!selected) return;
      try {
        const blob = selected.type.startsWith("image/") ? await optimizeImage(selected) : selected;
        if (blob.size > 24 * 1024 * 1024) {
          status.textContent = "El vídeo supera el límite local de 24 MB. Usa un archivo optimizado o una URL.";
          return;
        }
        const id = makeId("upload");
        await contentApi.putMedia(id, blob);
        input.value = `${selected.type.startsWith("video/") ? "igc-media-video" : "igc-media"}:${id}`;
        onChange(input.value);
        status.textContent = `${selected.name} cargado. Guarda los cambios para conservarlo.`;
      } catch (error) {
        status.textContent = `No se pudo cargar el archivo: ${selected.name}`;
      }
    });
    wrapper.append(file);
    parent.append(wrapper);
  }

  function optimizeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("No se pudo leer la imagen"));
        image.onload = () => {
          const ratio = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
          const context = canvas.getContext("2d");
          if (!context) return reject(new Error("Canvas no disponible"));
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("No se pudo optimizar la imagen")), "image/webp", 0.8);
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function renderSimpleList(collection, title, labels, fields, createItem) {
    const section = make("section", "admin-card manager-section");
    section.id = `manager-${collection}`;
    const header = make("div", "manager-title");
    header.append(make("h2", "", title));
    const add = make("button", "admin-btn primary", "Añadir");
    add.type = "button";
    add.addEventListener("click", () => {
      content[collection].push(createItem());
      render();
    });
    header.append(add);
    section.append(header);

    content[collection].forEach((item, index) => {
      const details = make("details", "manager-item");
      const summary = make("summary", "", item[labels[0]] || `Elemento ${index + 1}`);
      details.append(summary);
      const form = make("div", "manager-form");
      fields.forEach((definition) => {
        const [key, label, options] = definition;
        const change = (value) => {
          updateRecord(collection, index, key, value);
          summary.textContent = item[labels[0]] || `Elemento ${index + 1}`;
        };
        if (options?.upload) {
          uploadField(form, label, item[key], change, options.accept);
        } else {
          field(form, label, item[key], change, options || {});
        }
      });
      const actions = make("div", "admin-actions");
      const remove = make("button", "admin-btn danger", "Quitar");
      remove.type = "button";
      remove.addEventListener("click", () => {
        if (!confirm(`¿Quitar «${item[labels[0]] || title}» del sitio?`)) return;
        content[collection].splice(index, 1);
        render();
      });
      actions.append(remove);
      form.append(actions);
      details.append(form);
      section.append(details);
    });
    root.append(section);
  }

  function renderPricing() {
    const formatEuro = (amount) => amount == null
      ? "A consultar"
      : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(amount);
    const section = make("section", "admin-card manager-section");
    section.id = "manager-pricing";
    section.append(make("h2", "", "Precios y presupuestos"));
    section.append(make("p", "admin-hint", "Mantén aquí tus tarifas de referencia: cada pack tiene precio, tiempo y edición incluida; las partidas variables se cobran por hora, día, servicio u otra unidad. Deja el precio vacío para que el cliente vea «A consultar»."));

    const overview = make("div", "pricing-admin-overview");
    const overviewCards = new Map();
    content.pricing.packages.forEach((pack) => {
      const card = make("div", "pricing-admin-stat");
      const name = make("span", "", pack.name || "Pack");
      const price = make("strong", "", formatEuro(pack.price));
      card.append(name, price);
      overview.append(card);
      overviewCards.set(pack.id, { name, price });
    });
    section.append(overview);

    const packagesHeader = make("div", "manager-title pricing-admin-title");
    packagesHeader.append(make("h3", "", "Packs de eventos"));
    const addPackage = make("button", "admin-btn primary", "Añadir pack");
    addPackage.type = "button";
    addPackage.addEventListener("click", () => {
      content.pricing.packages.push({
        id: makeId("pack"),
        name: "Nuevo pack",
        price: null,
        duration: "",
        includesVideoEditing: false,
        description: "",
        includes: []
      });
      render();
    });
    packagesHeader.append(addPackage);
    section.append(packagesHeader);

    content.pricing.packages.forEach((pack, index) => {
      const details = make("details", "manager-item");
      const summary = make("summary", "pricing-admin-summary");
      const summaryName = make("span", "", pack.name || `Pack ${index + 1}`);
      const summaryMeta = make("span", "pricing-admin-meta");
      const updateSummaryMeta = () => {
        summaryMeta.textContent = [
          pack.duration ? `Cobertura ${pack.duration}` : "Duración por definir",
          pack.includesVideoEditing ? "Edición de vídeo incluida" : "Sin edición de vídeo"
        ].join(" · ");
      };
      const summaryPrice = make("strong", "", formatEuro(pack.price));
      updateSummaryMeta();
      summary.append(summaryName, summaryMeta, summaryPrice);
      details.append(summary);
      const form = make("div", "manager-form");
      field(form, "Nombre del pack", pack.name, (value) => {
        pack.name = value;
        summaryName.textContent = value || `Pack ${index + 1}`;
        if (overviewCards.has(pack.id)) overviewCards.get(pack.id).name.textContent = value || "Pack";
      });
      priceField(form, "Precio base orientativo (€)", pack.price, (value) => {
        pack.price = value;
        summaryPrice.textContent = formatEuro(value);
        if (overviewCards.has(pack.id)) overviewCards.get(pack.id).price.textContent = formatEuro(value);
      });
      field(form, "Descripción", pack.description, (value) => { pack.description = value; }, { multiline: true });
      field(form, "Duración de cobertura incluida", pack.duration, (value) => {
        pack.duration = value;
        updateSummaryMeta();
      }, { placeholder: "Ej.: hasta 3 horas; vacío si se acuerda" });
      checkboxField(form, "Incluye edición de vídeo", pack.includesVideoEditing, (value) => {
        pack.includesVideoEditing = value;
        updateSummaryMeta();
      });
      field(form, "Qué incluye (un elemento por línea)", (pack.includes || []).join("\n"), (value) => {
        pack.includes = value.split("\n").map((line) => line.trim()).filter(Boolean);
      }, { multiline: true });
      const removePackage = make("button", "admin-btn danger", "Eliminar pack");
      removePackage.type = "button";
      removePackage.addEventListener("click", () => {
        if (!confirm(`¿Eliminar el pack «${pack.name || `Pack ${index + 1}`}»?`)) return;
        content.pricing.packages.splice(index, 1);
        render();
      });
      form.append(removePackage);
      details.append(form);
      section.append(details);
    });

    priceField(section, "Tarifa base para vídeo corporativo (€)", content.pricing.corporateBasePrice, (value) => {
      content.pricing.corporateBasePrice = value;
    });

    const addOnsHeader = make("div", "manager-title");
    addOnsHeader.append(make("h3", "", "Edición, desplazamiento y otros conceptos"));
    const add = make("button", "admin-btn primary", "Añadir concepto");
    add.type = "button";
    add.addEventListener("click", () => {
      content.pricing.addOns.push({ id: makeId("pricing"), name: "Nuevo concepto", unit: "por servicio", price: null });
      render();
    });
    addOnsHeader.append(add);
    section.append(addOnsHeader);

    content.pricing.addOns.forEach((item, index) => {
      const details = make("details", "manager-item");
      const summary = make("summary", "pricing-admin-summary");
      const summaryName = make("span", "", item.name || `Concepto ${index + 1}`);
      const summaryPrice = make("strong", "", formatEuro(item.price));
      summary.append(summaryName, summaryPrice);
      details.append(summary);
      const form = make("div", "manager-form");
      field(form, "Nombre", item.name, (value) => {
        item.name = value;
        summaryName.textContent = value || `Concepto ${index + 1}`;
      });
      field(form, "Unidad (por hora, por servicio…)", item.unit, (value) => { item.unit = value; }, { placeholder: "por hora, por servicio, por día, por km…" });
      priceField(form, "Precio por unidad (€)", item.price, (value) => {
        item.price = value;
        summaryPrice.textContent = formatEuro(value);
      });
      field(form, "Descripción o condiciones", item.description, (value) => { item.description = value; }, { multiline: true });
      const remove = make("button", "admin-btn danger", "Quitar concepto");
      remove.type = "button";
      remove.addEventListener("click", () => {
        content.pricing.addOns.splice(index, 1);
        render();
      });
      form.append(remove);
      details.append(form);
      section.append(details);
    });

    root.append(section);
  }

  function render() {
    root.replaceChildren();

    const hero = make("section", "admin-card manager-section");
    hero.id = "manager-home";
    hero.append(make("h2", "", "Portada"));
    field(hero, "Texto superior", content.hero.eyebrow, (value) => { content.hero.eyebrow = value; });
    field(hero, "Título principal", content.hero.title, (value) => { content.hero.title = value; }, { multiline: true });
    field(hero, "Descripción", content.hero.description, (value) => { content.hero.description = value; }, { multiline: true });
    root.append(hero);

    const app = make("section", "admin-card manager-section");
    app.id = "manager-app";
    app.append(make("h2", "", "CasoTransfer"));
    field(app, "Nombre de la app", content.app.name, (value) => { content.app.name = value; });
    field(app, "Estado visible", content.app.status, (value) => { content.app.status = value; });
    field(app, "Información", content.app.description, (value) => { content.app.description = value; }, { multiline: true });
    app.append(make("p", "admin-hint", "Configura un único acceso web válido desde móvil, tablet y ordenador, además del futuro enlace de descarga para Android. Cada botón solo se activará al marcarlo disponible y añadir su enlace HTTPS."));
    content.app.downloads.forEach((platform, index) => {
      const details = make("details", "manager-item");
      details.append(make("summary", "", platform.label || `Plataforma ${index + 1}`));
      const form = make("div", "manager-form");
      field(form, "Texto de plataforma", platform.label, (value) => {
        platform.label = value;
        details.querySelector("summary").textContent = value || `Plataforma ${index + 1}`;
      });
      field(form, "Descripción", platform.detail, (value) => { platform.detail = value; }, { multiline: true });
      field(form, "Texto del botón", platform.actionLabel, (value) => { platform.actionLabel = value; });
      field(form, "Enlace oficial de descarga", platform.url, (value) => { platform.url = value; }, { placeholder: "https://…" });
      checkboxField(form, "Enlace disponible para descarga", platform.enabled, (value) => { platform.enabled = value; });
      const remove = make("button", "admin-btn danger", "Quitar plataforma");
      remove.type = "button";
      remove.addEventListener("click", () => {
        content.app.downloads.splice(index, 1);
        render();
      });
      form.append(remove);
      details.append(form);
      app.append(details);
    });
    const addPlatform = make("button", "admin-btn", "Añadir plataforma");
    addPlatform.type = "button";
    addPlatform.addEventListener("click", () => {
      content.app.downloads.push({ id: makeId("platform"), label: "Nueva plataforma", url: "", enabled: false });
      render();
    });
    app.append(addPlatform);
    root.append(app);

    const sectionText = make("section", "admin-card manager-section");
    sectionText.id = "manager-copy";
    sectionText.append(make("h2", "", "Títulos y textos de secciones"));
    [
      ["collaborationsTitle", "Título de colaboraciones"],
      ["collaborationsDescription", "Descripción de colaboraciones"],
      ["galleriesTitle", "Título de galerías"],
      ["galleriesDescription", "Descripción de galerías"],
      ["servicesTitle", "Título de servicios"],
      ["servicesDescription", "Descripción de servicios"]
    ].forEach(([key, label]) => {
      field(sectionText, label, content.sectionText[key], (value) => { content.sectionText[key] = value; }, { multiline: key.endsWith("Description") });
    });
    root.append(sectionText);

    renderSimpleList("collaborations", "Colaboraciones", ["name"], [
      ["name", "Nombre"], ["category", "Texto secundario"],
      ["image", "Imagen principal", { upload: true, accept: "image/*" }],
      ["logo", "Logotipo (opcional)", { upload: true, accept: "image/*" }],
      ["url", "Enlace (opcional)", { placeholder: "https://…" }]
    ], () => ({ id: makeId("collab"), name: "Nueva colaboración", category: "", image: "", logo: "", url: "" }));

    renderSimpleList("galleries", "Galerías y álbumes", ["name"], [
      ["name", "Nombre visible"],
      ["description", "Texto de cabecera del álbum", { multiline: true }],
      ["image", "Imagen de portada o vídeo", { upload: true, accept: "image/*,video/*" }],
      ["type", "Tipo de portada", { options: [["image", "Imagen"], ["video", "Vídeo"]] }],
      ["url", "Ruta o enlace del álbum", { placeholder: "GALERIA/mi-album.html" }]
    ], () => ({ id: makeId("gallery"), name: "Nueva galería", description: "", image: "", type: "image", url: "GALERIA/" }));

    renderSimpleList("services", "Servicios", ["name"], [
      ["name", "Nombre del servicio"], ["description", "Descripción", { multiline: true }],
      ["type", "Tipo de archivo", { options: [["image", "Imagen"], ["video", "Vídeo"]] }],
      ["media", "Foto o vídeo", { upload: true, accept: "image/*,video/*" }]
    ], () => ({ id: makeId("service"), name: "Nuevo servicio", description: "", type: "image", media: "" }));

    renderPricing();

    const contact = make("section", "admin-card manager-section");
    contact.id = "manager-contact";
    contact.append(make("h2", "", "Contacto"));
    field(contact, "Título", content.contact.heading, (value) => { content.contact.heading = value; });
    field(contact, "Texto", content.contact.description, (value) => { content.contact.description = value; }, { multiline: true });
    const contactHeader = make("div", "manager-title");
    contactHeader.append(make("h3", "", "Vías de contacto"));
    const addMethod = make("button", "admin-btn primary", "Añadir contacto");
    addMethod.type = "button";
    addMethod.addEventListener("click", () => {
      content.contact.methods.push({ id: makeId("contact"), label: "Nuevo contacto", value: "", href: "" });
      render();
    });
    contactHeader.append(addMethod);
    contact.append(contactHeader);
    content.contact.methods.forEach((method, index) => {
      const details = make("details", "manager-item");
      details.append(make("summary", "", method.label || `Contacto ${index + 1}`));
      const form = make("div", "manager-form");
      [["label", "Nombre"], ["value", "Texto visible"], ["href", "Enlace (mailto:, tel:, https://…)"]].forEach(([key, label]) => {
        field(form, label, method[key], (value) => {
          method[key] = value;
          details.querySelector("summary").textContent = method.label || `Contacto ${index + 1}`;
        });
      });
      const remove = make("button", "admin-btn danger", "Quitar contacto");
      remove.type = "button";
      remove.addEventListener("click", () => {
        content.contact.methods.splice(index, 1);
        render();
      });
      form.append(remove);
      details.append(form);
      contact.append(details);
    });
    root.append(contact);
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function exportContent() {
    save();
    try {
      const media = await contentApi.allMedia();
      const serializableMedia = {};
      for (const [id, blob] of Object.entries(media)) serializableMedia[id] = await blobToDataUrl(blob);
      const bundle = {
        content,
        media: serializableMedia,
        albumChanges: JSON.parse(localStorage.getItem("igc-site-edits") || "{}")
      };
      downloadJson(bundle);
      status.textContent = "Copia JSON exportada. Incluye textos, elementos y medios cargados.";
    } catch (error) {
      status.textContent = "No se pudo exportar la copia completa.";
    }
  }

  function downloadJson(value) {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "igc-contenido-web.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function dataUrlToBlob(dataUrl) {
    const [header, data] = dataUrl.split(",");
    const mime = header.match(/:(.*?);/)?.[1] || "application/octet-stream";
    const bytes = atob(data);
    const buffer = new Uint8Array(bytes.length);
    for (let index = 0; index < bytes.length; index += 1) buffer[index] = bytes.charCodeAt(index);
    return new Blob([buffer], { type: mime });
  }

  async function importContent(file) {
    try {
      const bundle = JSON.parse(await file.text());
      if (bundle.content && typeof bundle.content === "object") {
        content = bundle.content;
        for (const [id, value] of Object.entries(bundle.media || {})) {
          if (typeof value === "string" && value.startsWith("data:")) await contentApi.putMedia(id, dataUrlToBlob(value));
        }
        contentApi.write(content);
        if (bundle.albumChanges) localStorage.setItem("igc-site-edits", JSON.stringify(bundle.albumChanges));
      } else {
        throw new Error("Formato de copia no válido");
      }
      status.textContent = "Contenido importado. Puedes revisar las secciones y abrir la vista previa.";
      render();
    } catch (error) {
      status.textContent = "No se pudo importar. Comprueba que sea un JSON exportado desde este panel.";
    }
  }

  document.getElementById("saveContent").addEventListener("click", save);
  document.getElementById("exportContent").addEventListener("click", exportContent);
  document.getElementById("importContent").addEventListener("click", () => document.getElementById("contentFile").click());
  document.getElementById("contentFile").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) importContent(file);
  });
  document.getElementById("previewContent").addEventListener("click", () => {
    save();
    window.open("index.html", "_blank", "noopener");
  });
  render();
})();
