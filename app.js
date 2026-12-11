(function () {
  "use strict";

  var STORAGE_KEY = "craftquote-draft-v1";
  var today = new Date();
  var dateValue = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  var defaultQuote = {
    businessName: "",
    tagline: "",
    projectName: "",
    clientName: "",
    projectNotes: "",
    quoteNumber: "CQ-1001",
    currency: "USD",
    issueDate: dateValue,
    validUntil: "",
    discount: 0,
    tax: 0,
    deposit: 0,
    paymentTerms: "",
    items: [{ description: "", quantity: 1, rate: 0 }]
  };
  var fields = ["businessName", "tagline", "projectName", "clientName", "projectNotes", "quoteNumber", "currency", "issueDate", "validUntil", "discount", "tax", "deposit", "paymentTerms"];
  var form = document.getElementById("quote-form");
  var itemsContainer = document.getElementById("line-items");
  var saveStatus = document.getElementById("save-status");
  var workspace = document.getElementById("workspace");
  var saveTimer;

  function copyQuote(quote) {
    var copied = {};
    fields.forEach(function (key) {
      copied[key] = quote[key] === undefined || quote[key] === null ? defaultQuote[key] : quote[key];
    });
    copied.items = Array.isArray(quote.items) && quote.items.length ? quote.items.map(function (item) {
      return {
        description: String(item.description || ""),
        quantity: item.quantity === undefined ? 1 : item.quantity,
        rate: item.rate === undefined ? 0 : item.rate
      };
    }) : [{ description: "", quantity: 1, rate: 0 }];
    return copied;
  }

  function readDraft() {
    var saved;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      setStatus("Browser storage is unavailable");
      return copyQuote(defaultQuote);
    }
    if (!saved) return copyQuote(defaultQuote);
    try {
      return copyQuote(JSON.parse(saved));
    } catch (error) {
      saveStatus.textContent = "Saved draft could not be read";
      return copyQuote(defaultQuote);
    }
  }

  function setStatus(message) {
    saveStatus.textContent = message;
  }

  function setFieldValues(quote) {
    fields.forEach(function (key) {
      var field = form.elements.namedItem(key);
      if (field) field.value = quote[key];
    });
  }

  function readFieldValues() {
    var quote = {};
    fields.forEach(function (key) {
      var field = form.elements.namedItem(key);
      quote[key] = field ? field.value : defaultQuote[key];
    });
    quote.items = Array.prototype.map.call(itemsContainer.querySelectorAll(".line-item"), function (row) {
      return {
        description: row.querySelector("[data-item-description]").value,
        quantity: row.querySelector("[data-item-quantity]").value,
        rate: row.querySelector("[data-item-rate]").value
      };
    });
    return quote;
  }

  function formatMoney(value, currency) {
    var amount = Number(value);
    if (!Number.isFinite(amount)) amount = 0;
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 2
      }).format(amount);
    } catch (error) {
      return currency + " " + amount.toFixed(2);
    }
  }

  function formatDate(value) {
    if (!value) return "—";
    var parts = value.split("-").map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return "—";
    return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" })
      .format(new Date(parts[0], parts[1] - 1, parts[2]));
  }

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function renderItems(quote) {
    itemsContainer.replaceChildren();
    quote.items.forEach(function (item, index) {
      var row = document.createElement("div");
      row.className = "line-item";

      var top = document.createElement("div");
      top.className = "line-item-top";
      var descriptionWrap = document.createElement("div");
      var descriptionLabel = document.createElement("label");
      descriptionLabel.textContent = "Description";
      var description = document.createElement("input");
      description.type = "text";
      description.maxLength = 120;
      description.placeholder = "What are you providing?";
      description.value = item.description || "";
      description.dataset.itemDescription = "";
      description.setAttribute("aria-label", "Line item " + (index + 1) + " description");
      description.addEventListener("input", updatePreview);
      descriptionWrap.append(descriptionLabel, description);
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-item";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove line item " + (index + 1));
      remove.addEventListener("click", function () {
        row.remove();
        if (!itemsContainer.children.length) {
          renderItems({ items: [{ description: "", quantity: 1, rate: 0 }] });
        }
        updatePreview();
      });
      top.append(descriptionWrap, remove);

      var numbers = document.createElement("div");
      numbers.className = "line-item-numbers";
      var quantityLabel = document.createElement("label");
      quantityLabel.textContent = "Quantity";
      var quantity = document.createElement("input");
      quantity.type = "number";
      quantity.min = "0";
      quantity.step = "any";
      quantity.inputMode = "decimal";
      quantity.value = item.quantity === undefined ? 1 : item.quantity;
      quantity.dataset.itemQuantity = "";
      quantity.setAttribute("aria-label", "Line item " + (index + 1) + " quantity");
      quantity.addEventListener("input", updatePreview);
      quantityLabel.appendChild(quantity);

      var rateLabel = document.createElement("label");
      rateLabel.textContent = "Rate";
      var rate = document.createElement("input");
      rate.type = "number";
      rate.min = "0";
      rate.step = "0.01";
      rate.inputMode = "decimal";
      rate.value = item.rate === undefined ? 0 : item.rate;
      rate.dataset.itemRate = "";
      rate.setAttribute("aria-label", "Line item " + (index + 1) + " rate");
      rate.addEventListener("input", updatePreview);
      rateLabel.appendChild(rate);
      numbers.append(quantityLabel, rateLabel);
      row.append(top, numbers);
      itemsContainer.appendChild(row);
    });
  }

  function addItem() {
    var quote = readFieldValues();
    quote.items.push({ description: "", quantity: 1, rate: 0 });
    renderItems(quote);
    updatePreview();
    var inputs = itemsContainer.querySelectorAll("[data-item-description]");
    inputs[inputs.length - 1].focus();
  }

  function updatePreview() {
    var quote = readFieldValues();
    var currency = quote.currency || "USD";
    var math = window.CraftQuoteMath.calculateQuote(quote.items, quote.discount, quote.tax, quote.deposit, currency);
    setText("preview-business", (quote.businessName || "Your Studio").trim() || "Your Studio");
    setText("preview-tagline", quote.tagline);
    setText("preview-number", quote.quoteNumber || "—");
    setText("preview-client", quote.clientName || "Your client");
    setText("preview-project", quote.projectName || "New project");
    setText("preview-notes", quote.projectNotes);
    setText("preview-date", formatDate(quote.issueDate));
    setText("preview-valid", formatDate(quote.validUntil));
    setText("preview-subtotal", formatMoney(math.subtotal, currency));
    setText("preview-discount-label", "Discount (" + (Number(quote.discount) || 0) + "%)");
    setText("preview-discount", "−" + formatMoney(math.discount, currency));
    setText("preview-tax-label", "Tax (" + (Number(quote.tax) || 0) + "%)");
    setText("preview-tax", formatMoney(math.tax, currency));
    setText("preview-total", formatMoney(math.total, currency));
    setText("preview-deposit-label", "Deposit (" + (Number(quote.deposit) || 0) + "%)");
    setText("preview-deposit", formatMoney(math.deposit, currency));
    setText("preview-balance", formatMoney(math.balance, currency));
    setText("preview-terms", quote.paymentTerms);
    document.getElementById("discount-row").hidden = math.discount === 0;
    document.getElementById("tax-row").hidden = math.tax === 0;
    document.getElementById("deposit-row").hidden = math.deposit === 0;
    document.getElementById("balance-row").hidden = math.deposit === 0;
    document.getElementById("terms-section").hidden = !quote.paymentTerms.trim();

    var previewItems = document.getElementById("preview-items");
    previewItems.replaceChildren();
    quote.items.forEach(function (item, index) {
      var row = document.createElement("tr");
      [item.description || "—", String(Number(item.quantity) || 0), formatMoney(Number(item.rate) || 0, currency), formatMoney(math.lineItems[index].amount, currency)].forEach(function (value, cellIndex) {
        var cell = document.createElement("td");
        cell.textContent = value;
        if (cellIndex > 0) cell.className = "number-cell";
        row.appendChild(cell);
      });
      previewItems.appendChild(row);
    });

    window.clearTimeout(saveTimer);
    setStatus("Saving on this device…");
    saveTimer = window.setTimeout(function () {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(quote));
        setStatus("Saved on this device");
      } catch (error) {
        setStatus("Could not save this draft");
      }
    }, 200);
  }

  function startFresh() {
    if (!window.confirm("Start a fresh estimate? This replaces the draft saved in this browser.")) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      setStatus("Could not clear the saved draft");
      return;
    }
    var fresh = copyQuote(defaultQuote);
    setFieldValues(fresh);
    renderItems(fresh);
    updatePreview();
    document.getElementById("client-name").focus();
  }

  function loadSample() {
    var current = readFieldValues();
    var hasWorkInProgress = [current.businessName, current.tagline, current.projectName, current.clientName, current.projectNotes, current.paymentTerms]
      .some(function (value) { return value.trim(); }) ||
      current.items.some(function (item) { return item.description.trim() || Number(item.rate) > 0; });
    if (hasWorkInProgress && !window.confirm("Load the sample estimate? This replaces the current draft.")) return;

    var sample = copyQuote({
      businessName: "Moss & Make",
      tagline: "Thoughtful spaces, made by hand",
      projectName: "Willow Street Reading Nook",
      clientName: "Jamie Rivera",
      projectNotes: "A cozy built-in reading nook with custom shelving, a window seat, and a fresh coat of low-VOC paint.",
      quoteNumber: "MM-024",
      currency: "USD",
      issueDate: dateValue,
      validUntil: "",
      discount: 5,
      tax: 8.25,
      deposit: 40,
      paymentTerms: "40% deposit to reserve the project start date. Remaining balance due on completion.",
      items: [
        { description: "Design & measured plans", quantity: 1, rate: 450 },
        { description: "Custom oak shelving and seat", quantity: 1, rate: 1850 },
        { description: "Materials & installation", quantity: 1, rate: 720 }
      ]
    });
    setFieldValues(sample);
    renderItems(sample);
    updatePreview();
  }

  var initialQuote = readDraft();
  setFieldValues(initialQuote);
  renderItems(initialQuote);
  updatePreview();
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);
  document.getElementById("add-item").addEventListener("click", addItem);
  document.getElementById("sample-button").addEventListener("click", loadSample);
  document.getElementById("new-button").addEventListener("click", startFresh);
  document.getElementById("begin-button").addEventListener("click", function () {
    workspace.classList.remove("mobile-preview");
    Array.prototype.forEach.call(document.querySelectorAll(".mobile-tab"), function (tab) {
      var active = tab.dataset.view === "edit";
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", active ? "true" : "false");
    });
    document.getElementById("business-name").focus();
  });
  document.getElementById("print-button").addEventListener("click", function () { window.print(); });
  Array.prototype.forEach.call(document.querySelectorAll(".mobile-tab"), function (tab) {
    tab.addEventListener("click", function () {
      var showPreview = tab.dataset.view === "preview";
      workspace.classList.toggle("mobile-preview", showPreview);
      Array.prototype.forEach.call(document.querySelectorAll(".mobile-tab"), function (otherTab) {
        var active = otherTab === tab;
        otherTab.classList.toggle("is-active", active);
        otherTab.setAttribute("aria-pressed", active ? "true" : "false");
      });
    });
  });
}());
