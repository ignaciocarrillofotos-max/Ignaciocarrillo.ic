(() => {
  const root = document.getElementById("casotransferAdmin");
  if (!root) return;

  const STORAGE_KEY = "ct-landing-content";
  const MEDIA_DB = "casotransfer-media";
  const MEDIA_STORE = "files";
  const MAX_MEDIA_BYTES = 24 * 1024 * 1024;
  const configuredPublisherApi = document.querySelector('meta[name="casotransfer-publish-api"]')?.content.trim() || "";
  let publisherApi = "";
  if (configuredPublisherApi) {
    try {
      const url = new URL(configuredPublisherApi, location.href);
      if (url.protocol === "https:" && !url.username && !url.password) publisherApi = url.href;
    } catch {
      publisherApi = "";
    }
  }
  const defaultsUrl = new URL("../data/casotransfer-content.json", document.currentScript.src);
  const previewUrls = new Map();
  let content;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === "string") element.textContent = text;
    return element;
  }

  function status(message, kind = "") {
    const element = document.getElementById("casotransferAdminStatus");
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("is-success", kind === "success");
    element.classList.toggle("is-error", kind === "error");
  }

  function field(parent, label, value, onChange, { multiline = false, type = "text", placeholder = "" } = {}) {
    const wrapper = make("label", "ct-admin-field");
    wrapper.append(make("span", "", label));
    const input = multiline ? make("textarea") : make("input");
    if (!multiline) input.type = type;
    input.value = typeof value === "string" ? value : "";
    input.placeholder = placeholder;
    input.addEventListener("input", () => {
      onChange(input.value);
      status("Hay cambios sin guardar.");
    });
    wrapper.append(input);
    parent.append(wrapper);
    return input;
  }

  function openMediaDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(MEDIA_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(MEDIA_STORE)) request.result.createObjectStore(MEDIA_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("No se pudo abrir la biblioteca de medios."));
    });
  }

  async function storeMedia(id, blob) {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(MEDIA_STORE, "readwrite").objectStore(MEDIA_STORE).put(blob, id);
      request.onsuccess = () => { db.close(); resolve(); };
      request.onerror = () => { db.close(); reject(request.error || new Error("No se pudo guardar el archivo.")); };
    });
  }

  async function readMedia(id) {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(MEDIA_STORE).objectStore(MEDIA_STORE).get(id);
      request.onsuccess = () => { db.close(); resolve(request.result || null); };
      request.onerror = () => { db.close(); reject(request.error || new Error("No se pudo leer el archivo.")); };
    });
  }

  async function optimizeImage(file) {
    const image = new Image();
    const sourceUrl = URL.createObjectURL(file);
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("No se pudo abrir la imagen."));
        image.src = sourceUrl;
      });
      const scale = Math.min(1, 2200 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("El navegador no permite optimizar la imagen.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error("No se pudo preparar la imagen.")),
          "image/webp",
          0.84
        );
      });
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }

  function previewUrl(source) {
    if (!source) return Promise.resolve("");
    if (!source.startsWith("ct-local:")) {
      try {
        const url = new URL(source, location.href);
        const localDevelopment = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
        if (!url.username && !url.password && (url.protocol === "https:" || localDevelopment)) return Promise.resolve(url.href);
      } catch {
        return Promise.resolve("");
      }
      return Promise.resolve("");
    }
    const id = source.slice("ct-local:".length);
    if (previewUrls.has(id)) return Promise.resolve(previewUrls.get(id));
    return readMedia(id).then((blob) => {
      if (!blob) return "";
      const url = URL.createObjectURL(blob);
      previewUrls.set(id, url);
      return url;
    });
  }

  function mediaEditor(parent, { label, value, accept, onChange, allowVideo = false }) {
    const wrapper = make("div", "ct-admin-media-field");
    const preview = make("div", "ct-admin-media-preview");
    const image = make("img", "ct-admin-media-image");
    image.alt = "";
    image.hidden = true;
    const video = make("video", "ct-admin-media-video");
    video.controls = true;
    video.preload = "metadata";
    video.hidden = true;
    const empty = make("span", "ct-admin-media-empty", "Sin archivo seleccionado");
    preview.append(image, video, empty);
    wrapper.append(make("span", "ct-admin-field-title", label), preview);

    const pathField = make("label", "ct-admin-field");
    pathField.append(make("span", "", "Ruta publicada o enlace HTTPS"));
    const pathInput = make("input");
    pathInput.value = value || "";
    pathInput.placeholder = "assets/casotransfer-media/archivo.webp";
    pathInput.addEventListener("input", () => {
      onChange(pathInput.value.trim());
      status("Hay cambios sin guardar.");
    });
    pathField.append(pathInput);
    wrapper.append(pathField);

    const fileField = make("label", "ct-admin-file-field");
    const fileInput = make("input");
    fileInput.type = "file";
    fileInput.accept = accept;
    const fileLabel = make("span", "ct-admin-file-button", "Elegir archivo");
    const fileName = make("span", "ct-admin-file-name", "Optimiza imágenes automáticamente · máx. 24 MB");
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const validImage = file.type.startsWith("image/");
      const validVideo = file.type.startsWith("video/");
      if (!validImage && !(allowVideo && validVideo)) {
        status("Selecciona un tipo de archivo permitido para este espacio.", "error");
        fileInput.value = "";
        return;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        status("El archivo supera el límite local de 24 MB. Reduce su tamaño o usa una ruta HTTPS.", "error");
        fileInput.value = "";
        return;
      }
      fileName.textContent = "Preparando archivo…";
      try {
        const blob = validImage ? await optimizeImage(file) : file;
        const id = `ct-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
        await storeMedia(id, blob);
        const reference = `ct-local:${id}`;
        onChange(reference, blob.type);
        pathInput.value = reference;
        fileName.textContent = `${file.name} · ${(blob.size / 1024 / 1024).toFixed(1)} MB`;
        await updatePreview();
        status(`${file.name} está listo para la vista previa. Guarda el borrador para conservar los cambios.`, "success");
      } catch (error) {
        fileName.textContent = "No se pudo cargar el archivo";
        status(error.message || "No se pudo guardar el archivo.", "error");
      } finally {
        fileInput.value = "";
      }
    });
    fileField.append(fileInput, fileLabel, fileName);
    wrapper.append(fileField);

    async function updatePreview() {
      const source = pathInput.value.trim();
      const url = await previewUrl(source);
      let isVideo = allowVideo && /\.(mp4|webm|mov)(?:$|[?#])/i.test(source);
      if (allowVideo && source.startsWith("ct-local:")) {
        const blob = await readMedia(source.slice("ct-local:".length));
        isVideo = Boolean(blob?.type.startsWith("video/"));
      }
      image.hidden = !url || isVideo;
      video.hidden = !url || !isVideo;
      empty.hidden = Boolean(url);
      if (url && isVideo) {
        video.src = url;
      } else if (url) {
        image.src = url;
      } else {
        image.removeAttribute("src");
        video.removeAttribute("src");
      }
    }
    pathInput.addEventListener("change", updatePreview);
    updatePreview();
    parent.append(wrapper);
  }

  function textSection(parent, title, description = "") {
    const section = make("details", "ct-admin-group");
    section.open = false;
    section.append(make("summary", "", title));
    if (description) section.append(make("p", "ct-admin-help", description));
    const body = make("div", "ct-admin-group-body");
    section.append(body);
    parent.append(section);
    return body;
  }

  function listSection(parent, { title, key, fields, createItem, itemTitle }) {
    const section = make("section", "ct-admin-list-section");
    const header = make("div", "ct-admin-list-header");
    header.append(make("h3", "", title));
    const add = make("button", "admin-btn", "Añadir");
    add.type = "button";
    add.addEventListener("click", () => {
      content[key].push(createItem());
      render();
      status(`Nuevo elemento añadido en «${title}». Guarda el borrador para conservarlo.`);
    });
    header.append(add);
    section.append(header);

    content[key].forEach((item, index) => {
      const details = make("details", "ct-admin-record");
      const titleText = itemTitle(item, index);
      details.append(make("summary", "", titleText));
      const body = make("div", "ct-admin-record-body");
      fields.forEach((definition) => {
        if (definition.type === "media") {
          mediaEditor(body, {
            label: definition.label,
            value: item[definition.key],
            accept: definition.accept,
            allowVideo: definition.allowVideo,
            onChange: (value, mime) => {
              item[definition.key] = value;
              if (mime?.startsWith("video/")) item.kind = "video";
              else if (mime?.startsWith("image/")) item.kind = "image";
              const kindSelect = body.querySelector("[data-content-kind]");
              if (kindSelect) kindSelect.value = item.kind;
            }
          });
        } else if (definition.type === "select") {
          const wrap = make("label", "ct-admin-field");
          wrap.append(make("span", "", definition.label));
          const select = make("select");
          if (definition.key === "kind") select.dataset.contentKind = "";
          definition.options.forEach(([value, label]) => {
            const option = make("option", "", label);
            option.value = value;
            select.append(option);
          });
          select.value = item[definition.key] || definition.options[0][0];
          select.addEventListener("change", () => {
            item[definition.key] = select.value;
            status("Hay cambios sin guardar.");
          });
          wrap.append(select);
          body.append(wrap);
        } else {
          field(body, definition.label, item[definition.key], (value) => {
            item[definition.key] = value;
            if (definition.key === "title" || definition.key === "question") {
              details.querySelector("summary").textContent = value || `Elemento ${index + 1}`;
            }
          }, { multiline: definition.multiline });
        }
      });
      const actions = make("div", "ct-admin-record-actions");
      const up = make("button", "admin-btn", "Subir");
      up.type = "button";
      up.disabled = index === 0;
      up.addEventListener("click", () => {
        [content[key][index - 1], content[key][index]] = [content[key][index], content[key][index - 1]];
        render();
      });
      const down = make("button", "admin-btn", "Bajar");
      down.type = "button";
      down.disabled = index === content[key].length - 1;
      down.addEventListener("click", () => {
        [content[key][index + 1], content[key][index]] = [content[key][index], content[key][index + 1]];
        render();
      });
      const remove = make("button", "admin-btn danger", "Eliminar");
      remove.type = "button";
      remove.addEventListener("click", () => {
        if (!confirm(`¿Eliminar «${titleText}»?`)) return;
        content[key].splice(index, 1);
        render();
        status("Elemento eliminado. Guarda el borrador para conservarlo.");
      });
      actions.append(up, down, remove);
      body.append(actions);
      details.append(body);
      section.append(details);
    });
    parent.append(section);
  }

  function render() {
    root.replaceChildren();
    const section = make("section", "admin-card ct-admin-editor");
    section.id = "casotransferEditor";
    const header = make("div", "ct-admin-editor-heading");
    header.append(make("p", "ct-admin-kicker", "PÁGINA Y CONTENIDO"));
    header.append(make("h2", "", "Editar CasoTransfer"));
    header.append(make("p", "admin-hint", "Añade imágenes o vídeos, cambia los textos y comprueba el resultado antes de publicarlo. El borrador se guarda en este navegador."));
    const actions = make("div", "admin-actions ct-admin-actions");
    const saveButton = make("button", "admin-btn primary", "Guardar borrador");
    saveButton.type = "button";
    saveButton.addEventListener("click", saveDraft);
    const publishPassword = make("input");
    publishPassword.type = "password";
    publishPassword.autocomplete = "current-password";
    publishPassword.placeholder = "Contraseña de publicación";
    publishPassword.setAttribute("aria-label", "Contraseña de publicación");
    publishPassword.disabled = !publisherApi;
    publishPassword.className = "ct-admin-publish-password";
    const publishButton = make("button", "admin-btn primary", "Publicar ahora");
    publishButton.type = "button";
    publishButton.disabled = !publisherApi;
    publishButton.title = publisherApi ? "" : "La publicación automática todavía no está configurada.";
    publishButton.addEventListener("click", () => publishContent(publishPassword, publishButton));
    const previewButton = make("a", "admin-btn", "Vista previa");
    previewButton.href = "casotransfer.html?preview=1";
    previewButton.target = "_blank";
    previewButton.rel = "noopener";
    previewButton.addEventListener("click", saveDraft);
    const packageButton = make("button", "admin-btn", "Descargar paquete para publicar");
    packageButton.type = "button";
    packageButton.addEventListener("click", exportPublishPackage);
    const backupButton = make("button", "admin-btn", "Descargar copia");
    backupButton.type = "button";
    backupButton.addEventListener("click", exportBackup);
    const importButton = make("button", "admin-btn", "Importar copia");
    importButton.type = "button";
    const importInput = make("input");
    importInput.type = "file";
    importInput.accept = "application/json,.json";
    importInput.hidden = true;
    importInput.addEventListener("change", () => {
      const file = importInput.files?.[0];
      if (file) importBackup(file);
      importInput.value = "";
    });
    importButton.addEventListener("click", () => importInput.click());
    actions.append(saveButton, publishPassword, publishButton, previewButton, packageButton, backupButton, importButton, importInput);
    section.append(actions);

    const branding = textSection(section, "Logotipo e icono de la aplicación", "El logotipo aparece en la cabecera y en la presentación principal. El icono aparece en la ilustración y en la pestaña del navegador. Puedes sustituir ambos desde tu dispositivo.");
    field(branding, "Nombre de marca", content.branding.name, (value) => { content.branding.name = value; });
    mediaEditor(branding, {
      label: "Logotipo horizontal",
      value: content.branding.logoUrl,
      accept: "image/*",
      onChange: (value) => { content.branding.logoUrl = value; }
    });
    mediaEditor(branding, {
      label: "Icono de la aplicación",
      value: content.branding.markUrl,
      accept: "image/*",
      onChange: (value) => { content.branding.markUrl = value; }
    });

    const copy = textSection(section, "Textos de la página", "Edita las frases que se muestran en cada apartado.");
    const copyFields = [
      ["hero.status", "Estado del proyecto"],
      ["hero.description", "Presentación principal", true],
      ["project.title", "Título del proyecto"],
      ["project.description", "Descripción del proyecto", true],
      ["project.disclosure", "Nota de contexto", true],
      ["audience.title", "Título de audiencias"],
      ["audience.description", "Descripción de audiencias", true],
      ["showcase.title", "Título de contenidos"],
      ["showcase.description", "Descripción de contenidos", true],
      ["updates.title", "Título de novedades"],
      ["updates.description", "Texto de novedades", true],
      ["community.title", "Título de participación"],
      ["community.description", "Texto de participación", true],
      ["faq.title", "Título de preguntas frecuentes"]
    ];
    copyFields.forEach(([key, label, multiline]) => {
      field(copy, label, content.copy[key], (value) => { content.copy[key] = value; }, { multiline: Boolean(multiline) });
    });

    listSection(section, {
      title: "Audiencias",
      key: "audiences",
      createItem: () => ({ title: "Nueva audiencia", description: "" }),
      itemTitle: (item, index) => item.title || `Audiencia ${index + 1}`,
      fields: [
        { key: "title", label: "Nombre" },
        { key: "description", label: "Descripción", multiline: true }
      ]
    });

    listSection(section, {
      title: "Fotos, vídeos y demostraciones",
      key: "showcase",
      createItem: () => ({ kind: "image", title: "Nuevo contenido", description: "", label: "IMAGEN", src: "", alt: "" }),
      itemTitle: (item, index) => item.title || `Contenido ${index + 1}`,
      fields: [
        { key: "kind", label: "Tipo de contenido", type: "select", options: [["image", "Imagen"], ["video", "Vídeo"], ["presenter", "Presentador virtual"]] },
        { key: "title", label: "Título" },
        { key: "description", label: "Descripción", multiline: true },
        { key: "label", label: "Etiqueta visible" },
        { key: "alt", label: "Texto alternativo para imágenes" },
        { key: "src", label: "Imagen o vídeo", type: "media", accept: "image/*,video/*", allowVideo: true }
      ]
    });

    listSection(section, {
      title: "Novedades",
      key: "news",
      createItem: () => ({ date: "", title: "Nueva novedad", description: "" }),
      itemTitle: (item, index) => item.title || `Novedad ${index + 1}`,
      fields: [
        { key: "date", label: "Fecha (opcional)" },
        { key: "title", label: "Título" },
        { key: "description", label: "Descripción", multiline: true }
      ]
    });

    listSection(section, {
      title: "Preguntas frecuentes",
      key: "faq",
      createItem: () => ({ question: "Nueva pregunta", answer: "" }),
      itemTitle: (item, index) => item.question || `Pregunta ${index + 1}`,
      fields: [
        { key: "question", label: "Pregunta" },
        { key: "answer", label: "Respuesta", multiline: true }
      ]
    });

    root.append(section);
    root.append(make("p", "admin-hint ct-admin-publish-note", publisherApi
      ? "Publicar ahora envía los cambios a GitHub de forma segura; la contraseña no se guarda en este navegador. GitHub Pages actualizará la página tras el despliegue. También puedes descargar un paquete como copia."
      : "La publicación automática aún no está configurada. Guardar y previsualizar solo afecta a este navegador; descarga el paquete y súbelo al repositorio para publicarlo."));
  }

  async function publishContent(passwordInput, publishButton) {
    if (!publisherApi) {
      status("La publicación automática no está configurada. Descarga el paquete para publicar los cambios.", "error");
      return;
    }
    if (!passwordInput.value) {
      status("Introduce la contraseña de publicación configurada en Cloudflare.", "error");
      passwordInput.focus();
      return;
    }

    publishButton.disabled = true;
    status("Publicando contenido en GitHub…");
    try {
      saveDraft();
      const body = new FormData();
      body.append("content", JSON.stringify(content));
      for (const id of referencedIds(content)) {
        const blob = await readMedia(id);
        if (!blob) throw new Error(`No se encontró el archivo ${id}. Vuelve a seleccionarlo desde el editor.`);
        body.append(`media:${id}`, blob, `${id}.${mediaExtension(blob)}`);
      }

      const response = await fetch(publisherApi, {
        method: "POST",
        headers: { Authorization: `Bearer ${passwordInput.value}` },
        body
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Error HTTP ${response.status} al publicar.`);
      status("Cambios publicados en GitHub. La página pública se actualizará cuando termine el despliegue.", "success");
    } catch (error) {
      status(`No se pudo publicar: ${error.message}`, "error");
    } finally {
      passwordInput.value = "";
      publishButton.disabled = false;
    }
  }

  function mediaExtension(blob) {
    return {
      "image/webp": "webp",
      "image/png": "png",
      "image/jpeg": "jpg",
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov"
    }[blob.type] || "bin";
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
      status("Borrador de CasoTransfer guardado en este navegador. Abre «Vista previa» para revisarlo.", "success");
    } catch (error) {
      status(`No se pudo guardar el borrador: ${error.message}`, "error");
    }
  }

  function referencesToMediaIds(value) {
    const ids = new Set();
    if (typeof value === "string" && value.startsWith("ct-local:")) ids.add(value.slice("ct-local:".length));
    return ids;
  }

  function referencedIds(state) {
    const ids = new Set([
      ...referencesToMediaIds(state.branding.logoUrl),
      ...referencesToMediaIds(state.branding.markUrl)
    ]);
    state.showcase.forEach((item) => referencesToMediaIds(item.src).forEach((id) => ids.add(id)));
    return ids;
  }

  function base64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error || new Error("No se pudo preparar el archivo."));
      reader.readAsDataURL(blob);
    });
  }

  async function exportBackup() {
    try {
      saveDraft();
      const media = {};
      for (const id of referencedIds(content)) {
        const blob = await readMedia(id);
        if (blob) media[id] = await base64(blob);
      }
      downloadFile(
        JSON.stringify({ version: 1, content, media }, null, 2),
        "application/json",
        "casotransfer-copia.json"
      );
      status("Copia descargada con el contenido y los archivos locales.", "success");
    } catch (error) {
      status(`No se pudo crear la copia: ${error.message}`, "error");
    }
  }

  function crc32(bytes) {
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ -1) >>> 0;
  }

  function zipArchive(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach(({ name, data }) => {
      const nameBytes = encoder.encode(name);
      const bytes = typeof data === "string" ? encoder.encode(data) : data;
      const checksum = crc32(bytes);
      const local = new Uint8Array(30 + nameBytes.length);
      const localView = new DataView(local.buffer);
      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint32(14, checksum, true);
      localView.setUint32(18, bytes.length, true);
      localView.setUint32(22, bytes.length, true);
      localView.setUint16(26, nameBytes.length, true);
      local.set(nameBytes, 30);
      localParts.push(local, bytes);

      const central = new Uint8Array(46 + nameBytes.length);
      const centralView = new DataView(central.buffer);
      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint32(16, checksum, true);
      centralView.setUint32(20, bytes.length, true);
      centralView.setUint32(24, bytes.length, true);
      centralView.setUint16(28, nameBytes.length, true);
      centralView.setUint32(42, offset, true);
      central.set(nameBytes, 46);
      centralParts.push(central);
      offset += local.length + bytes.length;
    });

    const centralSize = centralParts.reduce((total, part) => total + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, offset, true);
    return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
  }

  function mediaExtension(blob) {
    const extensions = {
      "image/webp": "webp",
      "image/png": "png",
      "image/jpeg": "jpg",
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov"
    };
    return extensions[blob.type] || "bin";
  }

  async function exportPublishPackage() {
    try {
      saveDraft();
      const packageContent = structuredClone(content);
      const files = [];
      for (const id of referencedIds(packageContent)) {
        const blob = await readMedia(id);
        if (!blob) throw new Error(`No se encontró el archivo ${id}. Vuelve a seleccionarlo desde el editor.`);
        const path = `assets/casotransfer-media/${id}.${mediaExtension(blob)}`;
        files.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
        const publishedPath = path.replace(/^\//, "");
        if (packageContent.branding.logoUrl === `ct-local:${id}`) packageContent.branding.logoUrl = publishedPath;
        if (packageContent.branding.markUrl === `ct-local:${id}`) packageContent.branding.markUrl = publishedPath;
        packageContent.showcase.forEach((item) => {
          if (item.src === `ct-local:${id}`) item.src = publishedPath;
        });
      }
      files.push({
        name: "data/casotransfer-content.json",
        data: JSON.stringify(packageContent, null, 2)
      });
      files.push({
        name: "LEEME-casotransfer.txt",
        data: "Paquete de contenido CasoTransfer.\n\nExtrae este paquete en la raíz del repositorio Ignaciocarrillo.ic y revisa los archivos antes de publicarlos. Las imágenes y vídeos se guardan en assets/casotransfer-media/. GitHub Pages no publica estos cambios automáticamente.\n"
      });
      const archive = zipArchive(files);
      downloadFile(archive, "application/zip", "casotransfer-paquete-publicacion.zip");
      status(`Paquete listo: ${files.length - 1} archivos. Extráelo en la raíz del repositorio y revisa los cambios antes de publicarlos.`, "success");
    } catch (error) {
      status(`No se pudo preparar el paquete: ${error.message}`, "error");
    }
  }

  function downloadFile(data, type, filename) {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parseDataUrl(value) {
    const match = /^data:([^;,]+);base64,([\s\S]+)$/.exec(value);
    if (!match) throw new Error("La copia contiene un archivo con formato no válido.");
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: match[1] });
  }

  async function importBackup(file) {
    try {
      const bundle = JSON.parse(await file.text());
      const imported = bundle.content && typeof bundle.content === "object" ? bundle.content : bundle;
      if (!imported.branding || !imported.copy || !Array.isArray(imported.showcase)) {
        throw new Error("El archivo no parece una copia de CasoTransfer.");
      }
      if (bundle.media && typeof bundle.media === "object") {
        for (const [id, dataUrl] of Object.entries(bundle.media)) {
          if (!/^[\w-]{1,100}$/.test(id) || typeof dataUrl !== "string") continue;
          await storeMedia(id, parseDataUrl(dataUrl));
        }
      }
      content = imported;
      saveDraft();
      render();
      status("Copia importada. Revisa el contenido y guárdalo para conservar este borrador.", "success");
    } catch (error) {
      status(`No se pudo importar la copia: ${error.message}`, "error");
    }
  }

  async function initialize() {
    try {
      const response = await fetch(defaultsUrl, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`No se pudo cargar el contenido inicial (HTTP ${response.status}).`);
      const defaults = await response.json();
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : {};
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("El borrador guardado no es válido.");
      content = {
        ...defaults,
        ...parsed,
        branding: { ...defaults.branding, ...parsed.branding },
        copy: { ...defaults.copy, ...parsed.copy }
      };
      ["audiences", "showcase", "news", "faq"].forEach((key) => {
        if (!Array.isArray(content[key])) content[key] = defaults[key] || [];
      });
      status(saved ? "Borrador local cargado. Puedes continuar editándolo." : "Editor listo. Los cambios se guardan en este navegador hasta que publiques el paquete.");
      render();
    } catch (error) {
      status(`No se pudo abrir el editor de CasoTransfer: ${error.message}`, "error");
    }
  }

  window.addEventListener("pagehide", () => {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, { once: true });

  initialize();
})();
