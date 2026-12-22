(function () {
  const section = document.querySelector("#packs .container");
  const content = window.IGCContent?.read();
  if (!section || !content?.pricing) return;

  const pricing = content.pricing;
  document.querySelectorAll('a[href="#packs"]').forEach((link) => {
    link.textContent = "Precios";
  });
  const state = {
    kind: "event",
    eventType: "Evento social",
    projectType: "Empresa / marca",
    projectDetails: "",
    packageId: pricing.packages[0]?.id || "",
    addOns: new Map()
  };
  const euro = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function validPrice(value) {
    const price = Number(value);
    return value !== null && value !== "" && Number.isFinite(price) && price >= 0 ? price : null;
  }

  function quantityUnit(item) {
    return ["por hora", "por día", "por km", "por unidad"].includes((item.unit || "").trim().toLowerCase());
  }

  function addOnLabel(item, quantity) {
    return `${item.name}${quantityUnit(item) ? ` (${quantity} ${item.unit})` : ""}`;
  }

  function makeField(labelText, control) {
    const label = element("label", "pricing-field");
    label.append(element("span", "", labelText), control);
    return label;
  }

  function render() {
    section.replaceChildren();

    const heading = element("div", "section-head");
    const headingCopy = element("div");
    headingCopy.append(element("div", "eyebrow", "05 / Precios"));
    headingCopy.append(element("h2", "", "Configura tu presupuesto"));
    heading.append(headingCopy, element("p", "muted", "Elige el tipo de proyecto y los servicios que necesitas. El presupuesto final se confirma según fecha, duración y desplazamiento."));
    section.append(heading);

    const layout = element("div", "pricing-layout");
    const form = element("div", "pricing-form");
    form.setAttribute("aria-label", "Configurador de presupuesto");
    const kind = element("select");
    kind.id = "pricing-kind";
    [
      ["event", "Fotografía y vídeo para eventos"],
      ["corporate", "Vídeo corporativo o de demostración"]
    ].forEach(([value, label]) => {
      const option = element("option", "", label);
      option.value = value;
      kind.append(option);
    });
    kind.value = state.kind;
    kind.addEventListener("change", () => {
      state.kind = kind.value;
      renderOptions();
      updateSummary();
    });
    form.append(makeField("¿Qué necesitas?", kind));

    const options = element("div", "pricing-options");
    form.append(options);
    layout.append(form);

    const summary = element("aside", "pricing-summary");
    summary.setAttribute("aria-live", "polite");
    layout.append(summary);
    section.append(layout);

    const note = element("p", "pricing-note", "Precios orientativos en euros. Los conceptos marcados «A consultar» no están incluidos en el importe calculado. El presupuesto definitivo se prepara al confirmar los detalles del proyecto.");
    section.append(note);

    function renderOptions() {
      options.replaceChildren();
      if (state.kind === "event") {
        const eventType = element("select");
        eventType.id = "pricing-event-type";
        ["Evento social", "Boda", "Evento deportivo", "Evento DJ / musical", "Evento de empresa", "Otro evento"].forEach((label) => {
          const option = element("option", "", label);
          eventType.append(option);
        });
        eventType.value = state.eventType;
        eventType.addEventListener("change", () => {
          state.eventType = eventType.value;
          updateSummary();
        });
        options.append(makeField("Tipo de evento", eventType));
        options.append(element("h3", "pricing-subheading", "Elige una cobertura"));
        const packageList = element("div", "pricing-packages");
        pricing.packages.forEach((pack) => {
          const card = element("label", `pricing-package${pack.id === state.packageId ? " is-selected" : ""}`);
          const radio = element("input");
          radio.type = "radio";
          radio.name = "pricing-package";
          radio.value = pack.id;
          radio.checked = pack.id === state.packageId;
          radio.addEventListener("change", () => {
            state.packageId = pack.id;
            packageList.querySelectorAll(".pricing-package").forEach((item) => item.classList.remove("is-selected"));
            card.classList.add("is-selected");
            updateSummary();
          });
          const copy = element("span", "pricing-package-copy");
          copy.append(element("strong", "", pack.name));
          copy.append(element("span", "", pack.description || ""));
          const price = validPrice(pack.price);
          copy.append(element("b", "pricing-package-price", price === null ? "A consultar" : `${euro.format(price)} · desde`));
          const meta = [
            pack.duration ? `Cobertura: ${pack.duration}` : "",
            pack.includesVideoEditing ? "Edición de vídeo incluida" : "Sin edición de vídeo"
          ].filter(Boolean);
          copy.append(element("small", "pricing-package-meta", meta.join(" · ")));
          card.append(radio, copy);
          packageList.append(card);
        });
        options.append(packageList);
        const includedDetails = element("details", "pricing-includes");
        const includedTitle = element("summary", "", "Ver qué incluye el pack seleccionado");
        const includedList = element("ul");
        includedDetails.append(includedTitle, includedList);
        options.append(includedDetails);
        function showIncludedItems() {
          includedList.replaceChildren();
          const selectedPack = pricing.packages.find((pack) => pack.id === state.packageId);
          (selectedPack?.includes || []).forEach((item) => includedList.append(element("li", "", item)));
        }
        showIncludedItems();
        packageList.addEventListener("change", showIncludedItems);
      } else {
        const projectType = element("select");
        projectType.id = "pricing-project-type";
        ["Empresa / marca", "Campo y agricultura (castañas, trigo)", "Fábrica / proceso industrial", "Producto o servicio", "Instalaciones y equipo", "Otro proyecto"].forEach((label) => {
          const option = element("option", "", label);
          projectType.append(option);
        });
        projectType.value = state.projectType;
        projectType.addEventListener("change", () => {
          state.projectType = projectType.value;
          updateSummary();
        });
        options.append(makeField("Tipo de vídeo", projectType));

        const details = element("textarea");
        details.id = "pricing-project-details";
        details.rows = 3;
        details.maxLength = 500;
        details.placeholder = "Cuéntame qué quieres mostrar, dónde y para qué se usará el vídeo.";
        details.value = state.projectDetails;
        details.addEventListener("input", () => {
          state.projectDetails = details.value;
          updateSummary();
        });
        options.append(makeField("¿Qué quieres mostrar?", details));
        options.append(element("p", "pricing-custom-note", "Los vídeos corporativos y de demostración se presupuestan a medida según la localización, el tiempo de grabación y el montaje. Puedes añadir aquí las partidas que te interesen."));
      }

      const addOnsHeading = element("h3", "pricing-subheading", "Edición, desplazamiento y otros conceptos");
      options.append(addOnsHeading);
      const addOns = element("div", "pricing-addons");
      pricing.addOns.forEach((item) => {
        const row = element("label", "pricing-addon");
        const checkbox = element("input");
        checkbox.type = "checkbox";
        checkbox.checked = state.addOns.has(item.id);
        row.classList.toggle("is-selected", checkbox.checked);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) state.addOns.set(item.id, state.addOns.get(item.id) || 1);
          else state.addOns.delete(item.id);
          row.classList.toggle("is-selected", checkbox.checked);
          updateSummary();
        });
        const copy = element("span", "pricing-addon-copy");
        copy.append(element("strong", "", item.name));
        copy.append(element("small", "", [item.unit, item.description].filter(Boolean).join(" · ")));
        const price = validPrice(item.price);
        copy.append(element("b", "", price === null ? "A consultar" : `${euro.format(price)}${item.unit ? ` / ${item.unit}` : ""}`));
        row.append(checkbox, copy);

        if (quantityUnit(item)) {
          const quantity = element("input", "pricing-quantity");
          quantity.type = "number";
          quantity.min = "1";
          quantity.step = item.unit.trim().toLowerCase() === "por hora" ? "0.5" : "1";
          quantity.value = String(state.addOns.get(item.id) || 1);
          quantity.setAttribute("aria-label", `Cantidad ${item.unit} de ${item.name}`);
          quantity.addEventListener("input", () => {
            const step = Number(quantity.step);
            const amount = Math.max(1, Math.ceil((Number(quantity.value) || 1) / step) * step);
            quantity.value = String(amount);
            state.addOns.set(item.id, amount);
            if (checkbox.checked) updateSummary();
          });
          row.append(quantity);
        }
        addOns.append(row);
      });
      if (!pricing.addOns.length) addOns.append(element("p", "muted", "No hay extras configurados."));
      options.append(addOns);
    }

    function updateSummary() {
      summary.replaceChildren();
      summary.append(element("div", "eyebrow", "Desglose orientativo"));
      summary.append(element("h3", "", state.kind === "event" ? "Tu evento" : "Tu vídeo"));

      const lines = element("ul", "pricing-breakdown");
      let total = 0;
      let needsQuote = false;
      if (state.kind === "event") {
        const pack = pricing.packages.find((item) => item.id === state.packageId);
        const price = validPrice(pack?.price);
        lines.append(breakdownLine(pack?.name || "Cobertura", price === null ? "A consultar" : euro.format(price)));
        lines.append(breakdownLine("Tipo de evento", state.eventType));
        lines.append(breakdownLine("Duración incluida", pack?.duration || "A confirmar"));
        lines.append(breakdownLine("Edición de vídeo", pack?.includesVideoEditing ? "Incluida" : "No incluida"));
        if (price === null) needsQuote = true;
        else total += price;
      } else {
        const basePrice = validPrice(pricing.corporateBasePrice);
        lines.append(breakdownLine("Vídeo de empresa / demostración", basePrice === null ? "Presupuesto a medida" : `${euro.format(basePrice)} · desde`));
        lines.append(breakdownLine("Proyecto", state.projectType));
        if (basePrice === null) needsQuote = true;
        else total += basePrice;
      }

      const selectedNames = [];
      pricing.addOns.filter((item) => state.addOns.has(item.id)).forEach((item) => {
        const price = validPrice(item.price);
        const quantity = state.addOns.get(item.id) || 1;
        const lineAmount = price === null ? null : price * quantity;
        const label = addOnLabel(item, quantity);
        lines.append(breakdownLine(label, lineAmount === null ? "A consultar" : euro.format(lineAmount)));
        selectedNames.push(label);
        if (lineAmount === null) needsQuote = true;
        else total += lineAmount;
      });
      summary.append(lines);

      const totalLabel = state.kind === "corporate" && validPrice(pricing.corporateBasePrice) === null
        ? "Presupuesto personalizado"
        : needsQuote ? `Desde ${euro.format(total)} + conceptos a consultar` : `Desde ${euro.format(total)}`;
      const totalRow = element("div", "pricing-total");
      totalRow.append(element("span", "", "Total orientativo"), element("strong", "", totalLabel));
      summary.append(totalRow);

      const message = [
        "Hola, quiero pedir presupuesto.",
        `Servicio: ${state.kind === "event" ? `Evento (${state.eventType})` : `Vídeo corporativo / demostración (${state.projectType})`}`,
        state.kind === "event" ? `Cobertura: ${pricing.packages.find((item) => item.id === state.packageId)?.name || "por definir"}` : "",
        state.kind === "event" && pricing.packages.find((item) => item.id === state.packageId)?.duration
          ? `Duración incluida: ${pricing.packages.find((item) => item.id === state.packageId).duration}`
          : "",
        selectedNames.length ? `Extras: ${selectedNames.join(", ")}` : "",
        state.kind === "corporate" && state.projectDetails.trim() ? `Proyecto: ${state.projectDetails.trim()}` : "",
        `Orientativo: ${totalLabel}`
      ].filter(Boolean).join("\n");
      const contact = element("a", "btn primary pricing-contact", "Solicitar presupuesto por WhatsApp");
      contact.href = `https://wa.me/34614532168?text=${encodeURIComponent(message)}`;
      contact.target = "_blank";
      contact.rel = "noopener";
      summary.append(contact);
    }

    function breakdownLine(label, value) {
      const line = element("li");
      line.append(element("span", "", label), element("strong", "", value));
      return line;
    }

    renderOptions();
    updateSummary();
  }

  render();
})();
