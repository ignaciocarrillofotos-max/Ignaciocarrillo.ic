document.addEventListener("DOMContentLoaded", () => {
  const story = document.querySelector("#about .story");
  if (!story) return;

  const paragraphs = [...story.querySelectorAll(":scope > p")];
  if (paragraphs.length < 2) return;

  const milestones = [
    "Los primeros pasos",
    "Aprender a mirar",
    "Una nueva oportunidad",
    "Construir algo propio",
    "Dar el paso",
    "Mi primera cámara",
    "Experiencias reales",
    "Lo que quiero transmitir",
    "Una historia que continúa"
  ];
  const lead = document.createElement("p");
  lead.className = "about-lead";
  lead.textContent = "Empecé con un móvil, buscando historias en el campo. Hoy las cuento con fotografía y vídeo para personas, eventos, deporte y marcas.";

  const focus = document.createElement("ul");
  focus.className = "about-focus";
  focus.setAttribute("aria-label", "Ámbitos de trabajo");
  ["Eventos", "Deporte", "Empresas", "Naturaleza"].forEach((label) => {
    const item = document.createElement("li");
    item.textContent = label;
    focus.append(item);
  });

  const details = document.createElement("details");
  details.className = "about-story-details";
  const summary = document.createElement("summary");
  summary.append(document.createElement("span"), document.createElement("span"));
  summary.firstElementChild.textContent = "Mi camino, paso a paso";
  summary.lastElementChild.className = "about-story-toggle";

  const timeline = document.createElement("div");
  timeline.className = "about-timeline";
  paragraphs.forEach((paragraph, index) => {
    const milestone = document.createElement("article");
    milestone.className = "about-milestone";
    const marker = document.createElement("span");
    marker.className = "about-milestone-marker";
    marker.setAttribute("aria-hidden", "true");
    const copy = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = milestones[index] || "Mi historia";
    copy.append(heading, paragraph);
    milestone.append(marker, copy);
    timeline.append(milestone);
  });
  details.append(summary, timeline);
  summary.lastElementChild.textContent = "Leer mi historia";
  story.replaceChildren(lead, focus, details);

  const updateToggleLabel = () => {
    summary.lastElementChild.textContent = details.open ? "Cerrar historia" : "Leer mi historia";
  };
  details.addEventListener("toggle", updateToggleLabel);
  updateToggleLabel();
});
