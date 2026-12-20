(() => {
  "use strict";

  const CFG = window.FEEDBACK_CONFIG;
  const LIKERT = ["სრულიად არ ვეთანხმები", "არ ვეთანხმები", "ნეიტრალური", "ვეთანხმები", "სრულიად ვეთანხმები"];
  const TEXT_MAX = 1500;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const DRAFT_KEY = `${CFG.storageKey}:draft`;
  const DONE_KEY = `${CFG.storageKey}:submitted`;
  const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';

  const $ = (id) => document.getElementById(id);
  const form = $("feedback-form");
  const list = $("questions");
  const submitBtn = $("submit-btn");
  const statusEl = $("status");
  const thanks = $("thanks");
  const progress = $("progress");

  /* ---------- პატარა დამხმარე: ელემენტის შექმნა (ტექსტი ყოველთვის textContent-ით) ---------- */
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs || {})) {
      if (val === null || val === undefined || val === false) continue;
      if (key === "class") node.className = val;
      else if (key === "html") node.innerHTML = val; // მხოლოდ ჩვენი სტატიკური SVG-სთვის
      else node.setAttribute(key, val === true ? "" : val);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  /* ---------- კითხვების აწყობა ---------- */
  function radioGroup(q, variant, options) {
    return h("div", {
      class: `options options-${variant}`,
      role: "radiogroup",
      "aria-labelledby": `q-${q.id}-t`,
      "aria-required": q.required ? "true" : null,
      "aria-describedby": q.required ? `q-${q.id}-err` : null,
      "data-group": q.id,
      "data-column": q.column,
      "data-required": q.required ? "1" : null,
    }, options.map((o) =>
      h("label", { class: "opt", title: o.title || null },
        h("input", { type: "radio", name: q.id, value: o.value, "aria-label": o.aria || null }),
        h("span", { class: "opt-face", html: o.html || null }, o.html ? null : o.label)
      )
    ));
  }

  function ends(left, right) {
    return h("div", { class: "ends", "aria-hidden": "true" }, h("span", {}, left), h("span", {}, right));
  }

  function renderQuestion(q) {
    const isText = q.type === "text";
    const head = h(isText ? "label" : "div", { class: "q-head", for: isText ? `in-${q.id}` : null },
      h("span", { class: "q-text", id: `q-${q.id}-t` }, q.text),
      q.required ? null : h("span", { class: "tag" }, "არასავალდებულო")
    );
    const card = h("li", { class: "card q", id: `q-${q.id}` }, head);

    switch (q.type) {
      case "likert": {
        const opts = LIKERT.map((label, i) => ({
          value: i + 1, label: i + 1, title: label, aria: `${i + 1} — ${label}`,
        }));
        card.append(h("div", { class: "scale" }, radioGroup(q, "likert", opts), ends(LIKERT[0], LIKERT[4])));
        break;
      }
      case "choice": {
        card.append(radioGroup(q, "choice", q.options.map((o) => ({ value: o, label: o }))));
        break;
      }
      case "stars": {
        const opts = q.labels.map((label, i) => ({
          value: i + 1, html: STAR_SVG, title: label, aria: `${i + 1} — ${label}`,
        }));
        const group = radioGroup(q, "stars", opts);
        card.append(h("div", { class: "stars-row" }, group, h("span", { class: "stars-label", "aria-hidden": "true" })));
        setupStars(group, q.labels);
        break;
      }
      case "nps": {
        const opts = Array.from({ length: 11 }, (_, i) => ({ value: i, label: i, aria: String(i) }));
        const [lo, hi] = q.ends || ["", ""];
        card.append(h("div", { class: "scale scale-nps" }, radioGroup(q, "nps", opts), ends(`0 — ${lo}`, `10 — ${hi}`)));
        break;
      }
      case "text": {
        const counter = h("p", { class: "counter", "aria-hidden": "true" }, `0 / ${TEXT_MAX}`);
        const area = h("textarea", {
          id: `in-${q.id}`, name: q.id, rows: 4, maxlength: TEXT_MAX,
          placeholder: q.placeholder || null, "data-column": q.column,
        });
        area.addEventListener("input", () => { counter.textContent = `${area.value.length} / ${TEXT_MAX}`; });
        card.append(area, counter);
        break;
      }
      default:
        console.warn("უცნობი კითხვის ტიპი:", q.type);
    }

    if (q.required) {
      card.append(h("p", { class: "q-error", id: `q-${q.id}-err` }, "გთხოვ, უპასუხე ამ კითხვას."));
    }
    return card;
  }

  /* ვარსკვლავები: არჩეულამდე ყველა ანთია, მაუსის მიტანისას — წინასწარი ჩვენება */
  function setupStars(group, labels) {
    const items = [...group.querySelectorAll(".opt")];
    const caption = () => group.parentElement.querySelector(".stars-label");
    const paint = () => {
      const checked = group.querySelector("input:checked");
      const value = checked ? Number(checked.value) : 0;
      items.forEach((it, i) => it.classList.toggle("on", i < value));
      caption().textContent = value ? labels[value - 1] : "";
    };
    items.forEach((it, i) => {
      it.addEventListener("mouseenter", () => {
        group.classList.add("is-previewing");
        items.forEach((x, j) => x.classList.toggle("preview", j <= i));
        caption().textContent = labels[i];
      });
    });
    group.addEventListener("mouseleave", () => {
      group.classList.remove("is-previewing");
      items.forEach((x) => x.classList.remove("preview"));
      paint();
    });
    group.addEventListener("change", paint);
    group.paint = paint;
  }

  /* ---------- პროგრესი ---------- */
  function requiredGroups() {
    return [...form.querySelectorAll("[data-group][data-required]")];
  }

  function updateProgress() {
    const groups = requiredGroups();
    const done = groups.filter((g) => g.querySelector("input:checked")).length;
    $("progress-bar").style.width = `${groups.length ? (done / groups.length) * 100 : 0}%`;
    $("progress-text").textContent = `${done} / ${groups.length}`;
  }

  /* ---------- მონახაზის შენახვა (გვერდის განახლებისას პასუხები არ იკარგება) ---------- */
  function saveDraft() {
    if (form.hidden) return; // გაგზავნის შემდეგ (ველის blur-ზე) მონახაზი თავიდან აღარ შეინახოს
    const data = {};
    for (const el of form.elements) {
      if (!el.name || el.name === "website" || el.name === "email") continue; // ელფოსტას არ ვინახავთ
      if (el.type === "radio") { if (el.checked) data[el.name] = el.value; }
      else if (el.tagName === "TEXTAREA") { if (el.value) data[el.name] = el.value; }
    }
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch { /* პრივატული რეჟიმი */ }
  }

  function restoreDraft() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { /* ignore */ }
    if (!data) return;
    for (const [name, value] of Object.entries(data)) {
      const field = form.elements.namedItem(name);
      if (!field) continue;
      field.value = value; // RadioNodeList-ზეც მუშაობს: შესაბამის ვარიანტს მონიშნავს
      if (field.tagName === "TEXTAREA") field.dispatchEvent(new Event("input"));
    }
    repaintStars();
  }

  function repaintStars() {
    form.querySelectorAll(".options-stars").forEach((g) => g.paint && g.paint());
  }

  /* ---------- შემოწმება ---------- */
  function validate() {
    let first = null;
    for (const g of requiredGroups()) {
      const ok = Boolean(g.querySelector("input:checked"));
      g.closest(".card").classList.toggle("is-missing", !ok);
      if (!ok && !first) first = g.querySelector("input");
    }
    const email = form.elements.email;
    const value = email.value.trim();
    const emailOk = !value || EMAIL_RE.test(value);
    email.closest(".card").classList.toggle("is-missing", !emailOk);
    email.setAttribute("aria-invalid", emailOk ? "false" : "true");
    if (!emailOk && !first) first = email;
    return first;
  }

  function collect() {
    const answers = {};
    for (const node of form.querySelectorAll("[data-column]")) {
      if (node.dataset.group) {
        const checked = node.querySelector("input:checked");
        const v = checked ? checked.value : "";
        answers[node.dataset.column] = /^\d+$/.test(v) ? Number(v) : v;
      } else {
        answers[node.dataset.column] = node.value.trim();
      }
    }
    return answers;
  }

  /* ---------- გაგზავნა ---------- */
  function setSending(on) {
    submitBtn.disabled = on;
    submitBtn.replaceChildren(...(on
      ? [h("span", { class: "spinner", "aria-hidden": "true" }), "იგზავნება…"]
      : ["შეფასების გაგზავნა"]));
  }

  function showStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = `status${kind ? ` ${kind}` : ""}`;
  }

  /* რამდენი კითხვა დარჩა უპასუხო — ტექსტი ღილაკის ქვეშ ახლდება ყოველ პასუხზე */
  function refreshMissingStatus() {
    const left = form.querySelectorAll(".card.is-missing:not(#q-email)").length;
    const badEmail = $("q-email").classList.contains("is-missing");
    if (left) showStatus(left === 1 ? "დარჩა 1 კითხვა, რომელსაც პასუხი სჭირდება." : `დარჩა ${left} კითხვა, რომელსაც პასუხი სჭირდება.`, "error");
    else if (badEmail) showStatus("შეასწორე ელფოსტა ან დატოვე ცარიელი.", "error");
    else showStatus("");
  }

  async function send(payload) {
    if (!CFG.endpoint) {
      await new Promise((r) => setTimeout(r, 600));
      console.info("[დემო რეჟიმი] გასაგზავნი პასუხები:", payload);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      // text/plain — „მარტივი“ მოთხოვნაა, ამიტომ Google Apps Script CORS-ზე არ ჩავარდება
      const res = await fetch(CFG.endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out || out.ok !== true) {
        throw new Error((out && out.error) || `HTTP ${res.status}`);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  let sending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    showStatus("");

    // ბოტმა შეავსო უჩინარი ველი — ვაჩვენებთ „მადლობას“, მაგრამ არაფერს ვაგზავნით
    if (form.elements.website.value) { showThanks(false); return; }

    const firstMissing = validate();
    if (firstMissing) {
      refreshMissingStatus();
      firstMissing.closest(".card").scrollIntoView({ behavior: "smooth", block: "center" });
      firstMissing.focus({ preventScroll: true });
      return;
    }

    sending = true;
    setSending(true);
    try {
      await send({ answers: collect() });
      try {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.setItem(DONE_KEY, new Date().toISOString());
      } catch { /* ignore */ }
      showThanks(false);
    } catch (err) {
      console.error("გაგზავნის შეცდომა:", err);
      showStatus("გაგზავნა ვერ მოხერხდა. შეამოწმე ინტერნეტ-კავშირი და სცადე ხელახლა — პასუხები შენახულია.", "error");
    } finally {
      sending = false;
      setSending(false);
    }
  });

  /* პასუხის არჩევისას შეცდომის აღნიშვნა ქრება */
  form.addEventListener("change", (event) => {
    const card = event.target.closest(".card");
    if (card && card.classList.contains("is-missing") && event.target.type === "radio") {
      card.classList.remove("is-missing");
      refreshMissingStatus();
    }
    updateProgress();
    saveDraft();
  });
  form.addEventListener("input", (event) => {
    if (event.target.tagName === "TEXTAREA") saveDraft();
    if (event.target.name === "email") {
      const card = event.target.closest(".card");
      const value = event.target.value.trim();
      if (card.classList.contains("is-missing") && (!value || EMAIL_RE.test(value))) {
        card.classList.remove("is-missing");
        event.target.setAttribute("aria-invalid", "false");
        refreshMissingStatus();
      }
    }
  });

  /* ---------- მადლობის ეკრანი ---------- */
  function showThanks(returning) {
    form.hidden = true;
    progress.hidden = true;
    thanks.hidden = false;
    $("thanks-text").textContent = returning
      ? "ამ მოწყობილობიდან შეფასება უკვე გაგზავნილია. მადლობა!"
      : "შენი შეფასება მიღებულია. ძალიან მეხმარება.";
    $("thanks-demo").hidden = Boolean(CFG.endpoint) || returning;
    window.scrollTo({ top: 0 });
    $("thanks-title").focus({ preventScroll: true });
  }

  $("again-btn").addEventListener("click", () => {
    try { localStorage.removeItem(DONE_KEY); localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    form.reset();
    form.querySelectorAll(".card.is-missing").forEach((c) => c.classList.remove("is-missing"));
    form.querySelectorAll("textarea").forEach((t) => t.dispatchEvent(new Event("input")));
    repaintStars();
    showStatus("");
    thanks.hidden = true;
    form.hidden = false;
    progress.hidden = false;
    updateProgress();
    window.scrollTo({ top: 0 });
  });

  /* ---------- გაშვება ---------- */
  CFG.questions.forEach((q) => list.append(renderQuestion(q)));
  $("demo-banner").hidden = Boolean(CFG.endpoint);
  restoreDraft();
  updateProgress();

  let alreadySent = false;
  try { alreadySent = Boolean(localStorage.getItem(DONE_KEY)); } catch { /* ignore */ }
  if (alreadySent) showThanks(true);
})();
