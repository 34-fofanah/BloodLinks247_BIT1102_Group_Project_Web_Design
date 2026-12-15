/* ==========================================================
   BloodLink – Donation Centres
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
   PAGE: Donation Centres
   ========================================================== */
/* ---------- 1. Centre data ----------
   days: 0 = Sunday … 6 = Saturday. open/close are 24-hour times. */
const CENTRES = [
  { name: "Connaught Hospital Blood Bank", area: "Central Freetown", days: [1,2,3,4,5,6], open: 8, close: 17, hours: "Mon–Sat · 8:00am – 5:00pm", map: "Connaught Hospital, Freetown" },
  { name: "Princess Christian Maternity Hospital", area: "Fourah Bay Road", days: [1,2,3,4,5], open: 8, close: 16, hours: "Mon–Fri · 8:00am – 4:00pm", map: "Princess Christian Maternity Hospital, Freetown" },
  { name: "Ola During Children's Hospital", area: "Fourah Bay Road", days: [1,2,3,4,5], open: 8, close: 16, hours: "Mon–Fri · 8:00am – 4:00pm", map: "Ola During Children's Hospital, Freetown" },
  { name: "34 Military Hospital", area: "Wilberforce", days: [1,2,3,4,5], open: 9, close: 15, hours: "Mon–Fri · 9:00am – 3:00pm", map: "34 Military Hospital, Wilberforce, Freetown" },
  { name: "Lumley Government Hospital", area: "Lumley", days: [1,2,3,4,5], open: 9, close: 15, hours: "Mon–Fri · 9:00am – 3:00pm", map: "Lumley Government Hospital, Freetown" },
];

const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

/* Open now / closes soon / closed – worked out from the current time */
function status(c) {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  if (!c.days.includes(now.getDay()) || h < c.open || h >= c.close) return { key: "closed", label: "Closed now", cls: "tag--grey" };
  if (c.close - h <= 1) return { key: "open", label: "Closes soon", cls: "tag--amber" };
  return { key: "open", label: "Open now", cls: "tag--green" };
}

const list = $("#centreList");
const countEl = $("#resultCount");
const emptyEl = $("#centreEmpty");
const search = $("#searchInput");
const filter = $("#filterSelect");
const mapFrame = $("#centreMap");
let selected = CENTRES[0].name;

function render() {
  const q = search.value.trim().toLowerCase();
  const f = filter.value;
  const shown = CENTRES.filter(c =>
    (!q || c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q)) &&
    (f === "all" || (f === "open" && status(c).key === "open") || (f === "saturday" && c.days.includes(6)))
  );
  list.innerHTML = shown.map(c => {
    const s = status(c);
    return `
      <article class="card card--hover centre-card${c.name === selected ? " is-selected" : ""}" data-name="${c.name}" tabindex="0">
        <span class="icon-box">${PIN}</span>
        <div class="centre-card__body">
          <div class="centre-card__top">
            <h3 class="centre-card__name">${c.name}</h3>
            <span class="tag tag--dot ${s.cls}">${s.label}</span>
          </div>
          <p class="meta">${PIN}${c.area}, Freetown</p>
          <p class="meta">${CLOCK}${c.hours}</p>
          <div class="centre-card__actions">
            <a class="btn btn--outline btn--sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.map)}" target="_blank" rel="noopener">Get directions</a>
            <button class="btn btn--primary btn--sm" type="button" data-book="${c.name}">Book a visit</button>
          </div>
        </div>
      </article>`;
  }).join("");
  emptyEl.hidden = shown.length > 0;
  countEl.textContent = `Showing ${shown.length} of ${CENTRES.length} centres`;
}

/* ---------- 2. Select a centre → move the map ---------- */
function selectCentre(name) {
  selected = name;
  const c = CENTRES.find(x => x.name === name);
  mapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(c.map)}&z=15&output=embed`;
  $$(".centre-card").forEach(card => card.classList.toggle("is-selected", card.dataset.name === name));
}
list.addEventListener("click", e => {
  const book = e.target.closest("[data-book]");
  if (book) { openBooking("visit", book.dataset.book); return; }
  if (e.target.closest("a")) return;
  const card = e.target.closest(".centre-card");
  if (card) selectCentre(card.dataset.name);
});
list.addEventListener("keydown", e => {
  const card = e.target.closest(".centre-card");
  if (card && e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selectCentre(card.dataset.name); }
});
search.addEventListener("input", render);
filter.addEventListener("change", render);
$("#centreSearch").addEventListener("submit", e => { e.preventDefault(); render(); list.scrollIntoView({ behavior: "smooth", block: "start" }); });

/* ---------- 3. Booking popup (visit or blood drive) ---------- */
const modal = $("#bookingModal");
const bookingForm = $("#bookingForm");
let booking = null; // { type, name, card }
$("#bDate").min = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
liveValidate(bookingForm);

function openBooking(type, name, card = null) {
  booking = { type, name, card };
  const visit = type === "visit";
  $("#modalTitle").textContent = visit ? "Book a visit" : "Reserve a spot";
  $("#modalSub").textContent = visit ? `at ${name}` : `${name} – we'll text you a reminder the day before.`;
  $$(".js-visit-only", bookingForm).forEach(el => {
    el.hidden = !visit;
    $$("input, select", el).forEach(i => (i.disabled = !visit));
  });
  bookingForm.reset();
  $$(".has-error", bookingForm).forEach(f => f.classList.remove("has-error"));
  openModal(modal);
}

$$("[data-reserve]").forEach(btn => btn.addEventListener("click", () => {
  const card = btn.closest(".drive");
  openBooking("drive", card.dataset.drive, card);
}));

bookingForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!validateForm(bookingForm)) return;
  const first = $("#bName").value.trim().split(" ")[0];
  if (booking.type === "drive" && booking.card) {
    const card = booking.card;
    const spots = Math.max(0, Number(card.dataset.spots) - 1);
    card.dataset.spots = spots;
    $(".js-spots", card).textContent = `${spots} spots left`;
    $(".drive__bar span", card).style.width = Math.min(100, spots) + "%";
    const btn = $("[data-reserve]", card);
    btn.textContent = "✓ Spot reserved";
    btn.disabled = true;
    showToast(`Thanks ${first}! Your spot at ${booking.name} is reserved.`);
  } else {
    showToast(`Thanks ${first}! Your visit to ${booking.name} is booked.`);
  }
  closeModal(modal);
});

render();
