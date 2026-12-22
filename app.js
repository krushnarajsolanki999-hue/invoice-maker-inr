"use strict";

const GST_RATES = [0, 5, 12, 18, 28];
const STORAGE_KEY = "invoice-maker-inr.draft.v1";
const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2
});
const quantityFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit", month: "short", year: "numeric"
});

function number(value, max = 1000000000) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(0, parsed)) : 0;
}

function round(value) {
  return Math.round(value + Number.EPSILON * value);
}

function calculate(items, discountValue, gstEnabled, gstValue) {
  const discountRate = number(discountValue, 100);
  const gstRate = gstEnabled && GST_RATES.includes(Number(gstValue)) ? Number(gstValue) : 0;
  const amounts = items.map(item => round(number(item.qty, 100000) * number(item.rate) * 100));
  const subtotal = amounts.reduce((sum, amount) => sum + amount, 0);
  const discount = round(subtotal * discountRate / 100);
  const taxable = subtotal - discount;
  const tax = round(taxable * gstRate / 100);
  const cgst = Math.floor(tax / 2);
  const sgst = tax - cgst;
  return { amounts, subtotal, discountRate, discount, taxable, gstRate, tax, cgst, sgst, total: taxable + tax };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculate };
}

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const form = $("invoice-form");
  const rows = $("items");
  const textFields = [
    "number", "date", "due", "businessName", "businessAddress", "businessPhone",
    "businessEmail", "businessGstin", "clientName", "clientAddress", "clientPhone",
    "clientEmail", "clientGstin"
  ];
  let logo = "";
  let uploadVersion = 0;

  function localDate(date) {
    const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
    return parts.map(value => String(value).padStart(2, "0")).join("-");
  }

  function defaultDraft() {
    const today = new Date();
    const due = new Date(today);
    due.setDate(due.getDate() + 14);
    return {
      number: "INV-001", date: localDate(today), due: localDate(due),
      discount: "0", gstRate: "18", gstEnabled: false,
      items: [{ description: "", qty: "1", rate: "0" }], logo: ""
    };
  }

  function field(name) {
    return form.elements.namedItem(name);
  }

  function setText(id, value) {
    $(id).textContent = value;
  }

  function show(id, visible) {
    $(id).hidden = !visible;
  }

  function report(message) {
    setText("status", message);
  }

  function formatMoney(paise) {
    return money.format(paise / 100);
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value + "T00:00:00");
    return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "—";
  }

  function makeField(label, key, type, value) {
    const wrapper = document.createElement("label");
    wrapper.className = key === "description" ? "description" : "";
    wrapper.append(label);
    const input = document.createElement("input");
    input.type = type;
    input.dataset.key = key;
    input.value = value ?? "";
    if (type === "number") {
      input.min = "0";
      input.max = key === "qty" ? "100000" : "1000000000";
      input.step = key === "qty" ? "0.001" : "0.01";
      input.inputMode = "decimal";
    } else {
      input.placeholder = "Product or service";
    }
    wrapper.append(input);
    return wrapper;
  }

  function addItem(item = { description: "", qty: "1", rate: "0" }) {
    const row = document.createElement("div");
    row.className = "item-row";
    row.append(
      makeField("Description", "description", "text", item.description),
      makeField("Qty", "qty", "number", item.qty),
      makeField("Rate (₹)", "rate", "number", item.rate)
    );
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-item";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Delete line item");
    remove.addEventListener("click", () => {
      row.remove();
      render();
    });
    row.append(remove);
    rows.append(row);
    return row;
  }

  function readDraft() {
    const draft = Object.fromEntries(textFields.map(name => [name, field(name).value]));
    draft.discount = field("discount").value;
    draft.gstRate = field("gstRate").value;
    draft.gstEnabled = field("gstEnabled").checked;
    draft.items = [...rows.children].map(row =>
      Object.fromEntries([...row.querySelectorAll("input")].map(input => [input.dataset.key, input.value]))
    );
    draft.logo = logo;
    return draft;
  }

  function validLogo(value) {
    return typeof value === "string" && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value);
  }

  function applyDraft(draft) {
    uploadVersion++;
    for (const name of textFields) field(name).value = typeof draft[name] === "string" ? draft[name] : "";
    field("discount").value = number(draft.discount, 100);
    field("gstRate").value = GST_RATES.includes(Number(draft.gstRate)) ? String(draft.gstRate) : "0";
    field("gstEnabled").checked = draft.gstEnabled === true;
    logo = validLogo(draft.logo) ? draft.logo : "";
    $("logo-upload").value = "";
    rows.replaceChildren();
    if (Array.isArray(draft.items)) {
      for (const item of draft.items) {
        if (item && typeof item === "object") addItem(item);
      }
    } else {
      addItem();
    }
    render();
  }

  function appendCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }

  function render() {
    const draft = readDraft();
    const totals = calculate(draft.items, draft.discount, draft.gstEnabled, draft.gstRate);
    for (const name of textFields) {
      let value = draft[name].trim();
      if (name === "date" || name === "due") value = formatDate(value);
      if (name === "businessName") value ||= "Your business";
      if (name === "clientName") value ||= "Client name";
      if (name.endsWith("Gstin") && value) value = "GSTIN: " + value.toUpperCase();
      setText("p-" + name, value);
    }
    const previewLogo = $("preview-logo");
    if (logo && previewLogo.getAttribute("src") !== logo) previewLogo.src = logo;
    if (!logo) previewLogo.removeAttribute("src");
    show("preview-logo", Boolean(logo));
    show("remove-logo", Boolean(logo));

    const body = $("preview-items");
    body.replaceChildren();
    draft.items.forEach((item, index) => {
      const row = document.createElement("tr");
      appendCell(row, item.description || "Item");
      appendCell(row, quantityFormat.format(number(item.qty, 100000)));
      appendCell(row, money.format(number(item.rate)));
      appendCell(row, formatMoney(totals.amounts[index]));
      body.append(row);
    });
    if (draft.items.length === 0) {
      const row = document.createElement("tr");
      appendCell(row, "No items");
      row.firstChild.colSpan = 4;
      body.append(row);
    }

    field("gstRate").disabled = !draft.gstEnabled;
    setText("subtotal", formatMoney(totals.subtotal));
    show("discount-row", totals.discountRate > 0);
    setText("discount-label", "Discount (" + totals.discountRate + "%)");
    setText("discount-total", "−" + formatMoney(totals.discount));
    show("taxable-row", totals.discountRate > 0 || draft.gstEnabled);
    setText("taxable", formatMoney(totals.taxable));
    for (const id of ["cgst", "sgst", "tax"]) {
      show(id + "-row", draft.gstEnabled);
      setText(id, formatMoney(totals[id]));
    }
    setText("cgst-label", "CGST (" + totals.gstRate / 2 + "%)");
    setText("sgst-label", "SGST (" + totals.gstRate / 2 + "%)");
    setText("grand-total", formatMoney(totals.total));
  }

  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  $("add-item").addEventListener("click", () => {
    addItem().querySelector("input").focus();
    render();
  });

  $("logo-upload").addEventListener("change", event => {
    const file = event.target.files[0];
    const version = ++uploadVersion;
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      report("Choose a PNG, JPEG, WebP or GIF under 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (version !== uploadVersion) return;
      if (validLogo(reader.result)) {
        logo = reader.result;
        render();
        report("Logo added. Save your draft to keep it.");
      } else {
        report("Unable to read this image.");
      }
    });
    reader.addEventListener("error", () => {
      if (version === uploadVersion) report("Unable to read this image.");
    });
    reader.readAsDataURL(file);
  });

  $("remove-logo").addEventListener("click", () => {
    uploadVersion++;
    logo = "";
    $("logo-upload").value = "";
    render();
  });

  $("save").addEventListener("click", () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readDraft()));
      report("Draft saved on this device.");
    } catch {
      report("Could not save draft. Browser storage may be full or unavailable.");
    }
  });

  $("load").addEventListener("click", () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        report("No saved draft found.");
        return;
      }
      const draft = JSON.parse(saved);
      if (!draft || typeof draft !== "object" || !Array.isArray(draft.items)) throw new Error("Invalid draft");
      applyDraft(draft);
      report("Draft loaded.");
    } catch {
      report("Could not load the saved draft.");
    }
  });

  $("reset").addEventListener("click", () => {
    if (!window.confirm("Clear the invoice and delete the saved draft?")) return;
    applyDraft(defaultDraft());
    try {
      localStorage.removeItem(STORAGE_KEY);
      report("Invoice reset.");
    } catch {
      report("Invoice reset. Saved draft could not be deleted.");
    }
  });

  $("print").addEventListener("click", () => window.print());
  applyDraft(defaultDraft());
}
