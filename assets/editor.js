(function () {
  const STORAGE_KEY = "igc-site-edits";
  const params = new URLSearchParams(location.search);
  const editing = params.get("edit") === "1";
  let edits = {};

  try {
    edits = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch (_) {
    edits = {};
  }

  function applyEdits() {
    document.querySelectorAll("[data-edit-text]").forEach((element) => {
      const key = element.dataset.editText;
      if (typeof edits.text?.[key] === "string") element.innerHTML = edits.text[key];
    });
    document.querySelectorAll("[data-edit-image]").forEach((element) => {
      const key = element.dataset.editImage;
      if (typeof edits.images?.[key] === "string") element.src = edits.images[key];
    });
  }

  function toast(message) {
    const node = document.createElement("div");
    node.className = "editor-toast";
    node.textContent = message;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 2200);
  }

  function save() {
    edits.text = edits.text || {};
    document.querySelectorAll("[data-edit-text]").forEach((element) => {
      edits.text[element.dataset.editText] = element.innerHTML;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
    } catch (error) {
      toast("No hay espacio suficiente; exporta los cambios y reduce el tamaño de las imágenes");
      return false;
    }
    toast("Cambios guardados");
    return true;
  }

  async function exportJson() {
    if (!save()) return;
    try {
      const media = window.IGCContent ? await window.IGCContent.allMedia() : {};
      const serializableMedia = {};
      for (const [id, blob] of Object.entries(media)) {
        serializableMedia[id] = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }
      const bundle = {
        content: JSON.parse(localStorage.getItem("igc-site-content") || "{}"),
        albumChanges: edits,
        media: serializableMedia
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "igc-contenido-web.json";
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      toast("No se pudo exportar la copia con los archivos multimedia");
    }
  }

  function enableImageEditing() {
    document.querySelectorAll("[data-edit-image]").forEach((element) => {
      element.title = "Haz clic para cambiar esta imagen";
      element.addEventListener("click", (event) => {
        event.preventDefault();
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.addEventListener("change", () => {
          const file = input.files?.[0];
          if (!file) return;
          if (file.size > 8 * 1024 * 1024) {
            toast("Selecciona una imagen de menos de 8 MB");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            edits.images = edits.images || {};
            edits.images[element.dataset.editImage] = String(reader.result);
            element.src = String(reader.result);
            toast("Imagen cargada; pulsa Guardar");
          };
          reader.readAsDataURL(file);
        });
        input.click();
      });
    });
  }

  applyEdits();

  if (!editing) return;

  document.body.classList.add("editor-active");
  const bar = document.createElement("div");
  bar.className = "editor-bar";
  bar.innerHTML = `
    <strong>Modo edición IG-C</strong>
    <div class="editor-actions">
      <a href="admin.html">Panel</a>
      <button type="button" id="editorReset">Restablecer</button>
      <button type="button" class="save" id="editorSave">Guardar</button>
      <button type="button" id="editorExport">Exportar JSON</button>
      <a href="${location.pathname}">Salir</a>
    </div>`;
  document.body.prepend(bar);

  document.querySelectorAll("[data-edit-text]").forEach((element) => {
    element.contentEditable = "true";
    element.spellcheck = true;
  });

  enableImageEditing();
  const galleryEditor = window.IGCGalleryEditor;
  if (galleryEditor) {
    const addPhotos = document.createElement("button");
    addPhotos.type = "button";
    addPhotos.textContent = "Añadir foto/vídeo";
    addPhotos.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*,video/*";
      input.multiple = true;
      input.addEventListener("change", async () => {
        const files = Array.from(input.files || []);
        if (!files.length) return;
        const newImages = [];
        for (const file of files) {
          if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) continue;
          try {
            if (file.type.startsWith("video/")) {
              if (!window.IGCContent) throw new Error("La carga de vídeo no está disponible");
              if (file.size > 24 * 1024 * 1024) {
                toast("El vídeo supera el límite local de 24 MB");
                return;
              }
              const id = `album-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
              await window.IGCContent.putMedia(id, file);
              newImages.push(`igc-media-video:${id}`);
            } else {
              newImages.push(await optimizeImage(file));
            }
          } catch (error) {
            toast(`No se pudo procesar ${file.name}`);
            return;
          }
        }
        if (!newImages.length) return;
        const next = galleryEditor.getImages().concat(newImages);
        edits.galleries = edits.galleries || {};
        edits.galleries[galleryEditor.key] = next;
        galleryEditor.setImages(next);
        addRemoveControls();
        toast(`${newImages.length} archivo(s) multimedia añadido(s); pulsa Guardar`);
      });
      input.click();
    });
    bar.querySelector(".editor-actions").prepend(addPhotos);
    addRemoveControls();
  }
  document.getElementById("editorSave").addEventListener("click", save);
  document.getElementById("editorExport").addEventListener("click", exportJson);
  document.getElementById("editorReset").addEventListener("click", () => {
    if (!confirm("¿Restablecer todos los cambios locales?")) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });

  function addRemoveControls() {
    if (!galleryEditor) return;
    document.querySelectorAll("#galleryGrid .media-card").forEach((card, index) => {
      if (card.querySelector(".gallery-remove")) return;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "gallery-remove";
      remove.textContent = "Quitar";
      remove.setAttribute("aria-label", `Quitar foto ${index + 1} del álbum`);
      remove.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const next = galleryEditor.getImages();
        next.splice(index, 1);
        edits.galleries = edits.galleries || {};
        edits.galleries[galleryEditor.key] = next;
        galleryEditor.setImages(next);
        addRemoveControls();
      });
      card.appendChild(remove);
    });
  }

  function optimizeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const image = new Image();
        image.onerror = reject;
        image.onload = () => {
          const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) return reject(new Error("Canvas no disponible"));
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/webp", 0.78));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
})();
