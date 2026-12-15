/* ==========================================================
   BloodLink – Become a Donor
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
   PAGE: Become a Donor
   ========================================================== */
const form = $("#donorForm");
const steps = $$(".form-step", form);
const stepperItems = $$(".stepper__item");
const submitBtn = $("#donorSubmit");
let current = 0;

/* ---------- 1. Extra checks for this form ---------- */
RULES.age = v => {
  const dob = new Date(v + "T00:00");
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now < new Date(now.getFullYear(), dob.getMonth(), dob.getDate())) age--;
  if (age < 18) return "You must be at least 18 years old to donate.";
  if (age > 65) return "Donors must be 65 or younger.";
  return true;
};
RULES.weight = v => Number(v) >= 50 || "Donors must weigh at least 50 kg.";
$("#dob").max = new Date().toISOString().slice(0, 10);
$("#lastDonation").max = new Date().toISOString().slice(0, 10);
liveValidate(form);

/* ---------- 2. Multi-step form ---------- */
function goTo(index) {
  steps.forEach((s, i) => (s.hidden = i !== index));
  stepperItems.forEach((item, i) => {
    item.classList.toggle("is-active", i === index);
    item.classList.toggle("is-done", i < index);
  });
  current = index;
  if (index === 2) buildSummary();
  $("#donorCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

function buildSummary() {
  const d = new FormData(form);
  const rows = [
    ["Name", d.get("fullName")],
    ["Phone", d.get("phone")],
    ["Email", d.get("email") || "—"],
    ["Blood group", (d.get("bloodGroup") || "").replace("-", "−")],
    ["Gender", d.get("gender")],
    ["Area", d.get("area")],
    ["Weight", d.get("weight") + " kg"],
    ["Last donation", d.get("lastDonation") || "Never"],
  ];
  $("#donorSummary").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
}

$$("[data-next]", form).forEach(btn => btn.addEventListener("click", () => {
  if (validateForm(steps[current])) goTo(current + 1);
  else showToast("Please fix the highlighted fields.");
}));
$$("[data-back]", form).forEach(btn => btn.addEventListener("click", () => goTo(current - 1)));

/* ---------- 3. Submit ---------- */
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!validateForm(steps[2])) return;
  const ref = makeRef("DN");
  $("#donorRef").value = ref;
  submitBtn.disabled = true;
  submitBtn.textContent = "Registering…";
  try {
    const result = await sendToFormspree(form);
    if (!result.ok) throw new Error("Formspree error");
    const d = new FormData(form);
    $("#welcomeName").textContent = d.get("fullName").trim().split(" ")[0];
    $("#welcomeGroup").textContent = d.get("bloodGroup").replace("-", "−");
    $("#donorRefShow").textContent = "Donor ID: " + ref;
    form.hidden = true;
    $("#donorStepper").hidden = true;
    $("#donorSuccess").hidden = false;
    $("#donorSuccess").focus();
    showToast(result.demo ? "Demo mode: add your Formspree ID to receive registrations." : "You're registered – thank you!");
  } catch (err) {
    showToast("Sorry, something went wrong. Please try again.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Register as a donor";
  }
});

/* ---------- 4. Pre-select a blood group from the link, e.g. become-a-donor.html?type=O%2D ---------- */
const typeParam = new URLSearchParams(location.search).get("type");
if (typeParam) {
  const radio = $(`input[name="bloodGroup"][value="${CSS.escape(typeParam)}"]`);
  if (radio) radio.checked = true;
}
