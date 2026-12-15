/* ==========================================================
   BloodLink – Home
   Part 1 is shared by every page. Page features start at "PAGE".
   ========================================================== */

/* ---------- PART 1: shared helpers ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// TODO: replace YOUR_FORM_ID in the form's action="" with the ID from your Formspree dashboard
const FORMSPREE_PLACEHOLDER = "YOUR_FORM_ID";

/* Mobile menu (hamburger) */
const menuToggle = $("#menuToggle");
const nav = $("#nav");
if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", open);
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$(".nav__link", nav).forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}

/* Header shadow when the page is scrolled */
const header = $("#header");
const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* Fade sections in as they scroll into view */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$(".reveal").forEach(el => io.observe(el));
} else {
  $$(".reveal").forEach(el => el.classList.add("is-visible"));
}

/* Current year in the footer */
$$(".js-year").forEach(el => (el.textContent = new Date().getFullYear()));

/* Small pop-up message at the bottom of the screen */
let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

/* Count-up numbers (any element with data-count) */
function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  const start = performance.now();
  const duration = 1600;
  function tick(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString() + suffix;
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
const counters = $$("[data-count]");
if ("IntersectionObserver" in window) {
  const co = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
  }, { threshold: 0.5 });
  counters.forEach(c => co.observe(c));
} else {
  counters.forEach(c => (c.textContent = Number(c.dataset.count).toLocaleString() + (c.dataset.suffix || "")));
}

/* Popups (modals): open, close with ×, Esc key or clicking outside */
let lastFocus = null;
function openModal(modal) {
  lastFocus = document.activeElement;
  modal.hidden = false;
  document.body.classList.add("no-scroll");
  const closeBtn = $(".modal__close", modal);
  if (closeBtn) closeBtn.focus();
}
function closeModal(modal) {
  modal.hidden = true;
  document.body.classList.remove("no-scroll");
  if (lastFocus) lastFocus.focus();
}
$$(".modal").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal || e.target.closest("[data-close-modal]")) closeModal(modal);
  });
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") $$(".modal:not([hidden])").forEach(closeModal);
});

/* If a photo is missing, show the initials behind it instead */
$$("img[data-fallback]").forEach(img => {
  const fail = () => img.classList.add("is-missing");
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener("error", fail);
});

/* ---------- Form validation helpers ---------- */
const RULES = {
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Please enter a valid email address.",
  // Sierra Leone numbers: 0XX XXX XXX or +232 XX XXX XXX
  phone: v => /^(\+?232|0)?\d{8}$/.test(v.replace(/[\s-]/g, "")) || "Please enter a valid Sierra Leone phone number.",
  name: v => v.trim().length >= 3 || "Please enter your full name.",
  future: v => { const d = new Date(v + "T00:00"); const t = new Date(); t.setHours(0,0,0,0); return d > t || "Please choose a date from tomorrow onwards."; },
  today: v => { const d = new Date(v + "T00:00"); const t = new Date(); t.setHours(0,0,0,0); return d >= t || "Please choose today or a later date."; },
  past: v => new Date(v + "T00:00") <= new Date() || "This date can't be in the future.",
  minlength: (v, el) => v.trim().length >= Number(el.dataset.min || 0) || `Please write at least ${el.dataset.min} characters.`,
};

function setError(field, message) {
  const wrap = field.closest(".field");
  if (!wrap) return;
  wrap.classList.toggle("has-error", !!message);
  const msg = $(".error-msg", wrap);
  if (msg) msg.textContent = message || "";
  if (field.setAttribute) field.setAttribute("aria-invalid", message ? "true" : "false");
}

function validateField(field) {
  let message = "";
  const value = field.type === "checkbox" ? field.checked : field.value.trim();
  if (field.required && !value) {
    message = field.type === "checkbox" ? "Please tick this box to continue." : "This field is required.";
  } else if (value && field.dataset.validate) {
    for (const rule of field.dataset.validate.split(" ")) {
      const result = RULES[rule] ? RULES[rule](field.value, field) : true;
      if (result !== true) { message = result; break; }
    }
  }
  setError(field, message);
  return !message;
}

/* Checks every field inside `scope` (a form, or one step of a form) */
function validateForm(scope) {
  let firstBad = null;
  $$("input, select, textarea", scope).forEach(f => {
    if (f.type === "radio" || f.type === "hidden" || f.disabled || f.closest("[hidden]")) return;
    if (!validateField(f) && !firstBad) firstBad = f;
  });
  $$("[data-required-group]", scope).forEach(group => {
    if (group.closest("[hidden]")) return;
    const name = group.dataset.requiredGroup;
    const chosen = $(`input[name="${name}"]:checked`, scope);
    setError(group, chosen ? "" : "Please choose one option.");
    if (!chosen && !firstBad) firstBad = $("input", group);
  });
  if (firstBad) firstBad.focus();
  return !firstBad;
}

/* Live checking: once a field has been touched, re-check it as the user types */
function liveValidate(form) {
  $$("input, select, textarea", form).forEach(f => {
    if (f.type === "radio") {
      f.addEventListener("change", () => setError(f.closest("[data-required-group]"), ""));
      return;
    }
    f.addEventListener("change", () => (f.value || f.closest(".has-error")) && validateField(f));
    f.addEventListener("input", () => f.closest(".has-error") && validateField(f));
  });
}

/* Send a form to Formspree. While the ID is still the placeholder,
   it pretends to send so the page can be demonstrated. */
async function sendToFormspree(form) {
  const action = form.getAttribute("action") || "";
  if (action.includes(FORMSPREE_PLACEHOLDER)) {
    await new Promise(r => setTimeout(r, 900));
    return { ok: true, demo: true };
  }
  const res = await fetch(action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
  return { ok: res.ok, demo: false };
}

/* Short booking / request reference, e.g. BL-7KQ2-418 */
function makeRef(prefix = "BL") {
  return prefix + "-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + String(Date.now()).slice(-3);
}

/* ==========================================================
   PAGE: Home
   ========================================================== */
/* ---------- 1. Blood type checker ---------- */
const COMPAT = {
  "O-":  { name: "O Negative",  to: ["O-","O+","A-","A+","B-","B+","AB-","AB+"], from: ["O-"], note: "Universal donor – you can give to everyone!" },
  "O+":  { name: "O Positive",  to: ["O+","A+","B+","AB+"], from: ["O-","O+"], note: "The most common blood group." },
  "A-":  { name: "A Negative",  to: ["A-","A+","AB-","AB+"], from: ["O-","A-"], note: "" },
  "A+":  { name: "A Positive",  to: ["A+","AB+"], from: ["O-","O+","A-","A+"], note: "" },
  "B-":  { name: "B Negative",  to: ["B-","B+","AB-","AB+"], from: ["O-","B-"], note: "A rare blood group." },
  "B+":  { name: "B Positive",  to: ["B+","AB+"], from: ["O-","O+","B-","B+"], note: "" },
  "AB-": { name: "AB Negative", to: ["AB-","AB+"], from: ["O-","A-","B-","AB-"], note: "The rarest blood group." },
  "AB+": { name: "AB Positive", to: ["AB+"], from: ["O-","O+","A-","A+","B-","B+","AB-","AB+"], note: "Universal receiver – you can receive from everyone!" },
};
const pretty = g => g.replace("-", "−");
const typeBtns = $$(".type-btn");

function showType(type) {
  const t = COMPAT[type];
  typeBtns.forEach(b => {
    const on = b.dataset.type === type;
    b.classList.toggle("is-selected", on);
    b.setAttribute("aria-checked", on);
  });
  $("#resultBadge").textContent = pretty(type);
  $("#resultName").textContent = t.name;
  $("#resultNote").textContent = t.note;
  $("#donateTo").innerHTML = t.to.map(g => `<li>${pretty(g)}</li>`).join("");
  $("#receiveFrom").innerHTML = t.from.map(g => `<li>${pretty(g)}</li>`).join("");
  const cta = $("#checkerCta");
  cta.textContent = `Register as a ${pretty(type)} donor`;
  cta.href = `become-a-donor.html?type=${encodeURIComponent(type)}`;
}
typeBtns.forEach(b => b.addEventListener("click", () => showType(b.dataset.type)));
showType("B+");

/* ---------- 2. Eligibility quiz ---------- */
const QUESTIONS = [
  { q: "Are you aged between 18 and 65?", good: "yes", why: "Donors must be aged 18 to 65." },
  { q: "Do you weigh at least 50 kg?", good: "yes", why: "Donors must weigh at least 50 kg." },
  { q: "Are you feeling healthy and well today?", good: "yes", why: "Please wait until you feel completely well." },
  { q: "Have you given blood in the last 3 months?", good: "no", why: "You need to wait 3 months between donations." },
  { q: "Have you had malaria or a fever in the last 2 weeks?", good: "no", why: "Please wait 2 weeks after malaria or a fever." },
  { q: "Are you pregnant or breastfeeding?", good: "no", why: "Pregnant and breastfeeding women should not donate." },
];
let qIndex = 0;
const problems = [];
const quizBody = $("#quizBody");
const quizResult = $("#quizResult");

function showQuestion() {
  const pct = Math.round((qIndex / QUESTIONS.length) * 100);
  $("#quizStep").textContent = `Question ${qIndex + 1} of ${QUESTIONS.length}`;
  $("#quizPercent").textContent = pct + "%";
  $("#quizBar").style.width = pct + "%";
  const qEl = $("#quizQuestion");
  qEl.textContent = QUESTIONS[qIndex].q;
  qEl.style.animation = "none"; void qEl.offsetWidth; qEl.style.animation = "";
}

function showResult() {
  $("#quizBar").style.width = "100%";
  quizBody.hidden = true;
  quizResult.hidden = false;
  if (problems.length === 0) {
    quizResult.innerHTML = `
      <div class="result-box__icon result-box__icon--yes">✓</div>
      <h3>Great news – you can donate!</h3>
      <p>You meet the basic requirements. Register now or book a time at a centre near you.</p>
      <a href="become-a-donor.html" class="btn btn--primary btn--block">Register as a donor</a>
      <a href="donation.html" class="btn btn--outline btn--block">Book a donation</a>`;
  } else {
    quizResult.innerHTML = `
      <div class="result-box__icon result-box__icon--no">!</div>
      <h3>Not just yet</h3>
      <p>${problems.join(" ")} You can still register and we'll remind you when you're ready.</p>
      <a href="become-a-donor.html" class="btn btn--primary btn--block">Register for later</a>`;
  }
  quizResult.insertAdjacentHTML("beforeend", '<button type="button" class="btn btn--outline btn--block" id="quizRestart">Take the quiz again</button>');
  $("#quizRestart").addEventListener("click", () => {
    qIndex = 0; problems.length = 0;
    quizResult.hidden = true; quizBody.hidden = false;
    showQuestion();
  });
}

$$("[data-answer]").forEach(btn => btn.addEventListener("click", () => {
  const q = QUESTIONS[qIndex];
  if (btn.dataset.answer !== q.good) problems.push(q.why);
  qIndex++;
  if (qIndex < QUESTIONS.length) showQuestion(); else showResult();
}));
showQuestion();
