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
    edits.text = {};
    document.querySelectorAll("[data-edit-text]").forEach((element) => {
      edits.text[element.dataset.editText] = element.innerHTML;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
    toast("Cambios guardados");
  }

  function exportJson() {
    save();
    const blob = new Blob([JSON.stringify(edits, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "igc-site-content.json";
    link.click();
    URL.revokeObjectURL(link.href);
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
  document.getElementById("editorSave").addEventListener("click", save);
  document.getElementById("editorExport").addEventListener("click", exportJson);
  document.getElementById("editorReset").addEventListener("click", () => {
    if (!confirm("¿Restablecer todos los cambios locales?")) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });
})();
