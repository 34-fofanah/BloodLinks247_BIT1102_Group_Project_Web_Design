/* ==========================================================
   BloodLink – Log In
   Part 1 is shared by every page. Page features start at "PAGE".
   ========================================================== */

/* ---------- PART 1: shared helpers ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// Every form sends to Formspree using the address in its action="" (https://formspree.io/f/mdegvvbw)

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
  if (!field) return;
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

/* Send a form to Formspree (https://formspree.io). Each submission is emailed
   to the BloodLink Formspree account. The page shows a message if it fails
   (for example when there is no internet connection). */
async function sendToFormspree(form) {
  const action = form.getAttribute("action") || "";
  try {
    const res = await fetch(action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    if (res.ok) return { ok: true };   // Formspree accepted it – the message will arrive by email
    const data = await res.json().catch(() => ({}));
    const msg = data.errors ? data.errors.map(e => e.message).join(" ") : "";
    return { ok: false, error: msg ? "Sorry, the form could not be sent: " + msg : "Sorry, the form could not be sent. Please try again." };
  } catch (e) {
    return { ok: false, error: "Could not send – please check your internet connection and try again." };
  }
}

/* Makes text typed by visitors safe to show on the page */
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Accounts (Sign up / Log in) ----------
   Accounts are saved in this browser with localStorage. Passwords are never saved
   as typed: they are turned into a SHA-256 "fingerprint" (hash) first. */
const ACCOUNTS_KEY = "bloodlink-accounts";
const SESSION_KEY = "bloodlink-session";
function readStore(store, key, fallback) {
  try { const v = JSON.parse(store.getItem(key)); return v ?? fallback; } catch (e) { return fallback; }
}
function writeStore(store, key, value) {
  try { store.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
/* ---------- Website address used by the QR codes ----------
   On the live site (Vercel) the QR codes use the real address automatically.
   When the site is opened from your computer (file or Live Server, which phones can't reach),
   they use LIVE_SITE instead – put your Vercel address here after deploying. */
const LIVE_SITE = "https://YOUR-SITE-NAME.vercel.app/";
function siteBase() {
  const local = !location.protocol.startsWith("http") || /^(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0)/.test(location.hostname);
  return local ? LIVE_SITE : location.href.replace(/[^/]*$/, "");
}

/* ---------- Email links ----------
   Many laptops have no email app set up, so a plain "mailto:" link does nothing.
   Clicking an email address opens a small menu: Gmail, email app, or copy the address. */
(function emailMenu() {
  let menu = null, openedAt = 0;
  const close = () => { if (menu) { menu.remove(); menu = null; } };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const t = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (err) {}
      t.remove(); return ok;
    }
  }
  document.addEventListener("click", e => {
    const link = e.target.closest('a[href^="mailto:"]');
    if (!link) { if (menu && !e.target.closest(".mail-menu")) close(); return; }
    e.preventDefault();
    close();
    const address = decodeURIComponent(link.getAttribute("href").slice(7).split("?")[0]);
    menu = document.createElement("div");
    menu.className = "mail-menu";
    menu.setAttribute("role", "menu");
    menu.innerHTML = `
      <p class="mail-menu__to">${escapeHTML(address)}</p>
      <a role="menuitem" href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}" target="_blank" rel="noopener">✉️ Open in Gmail</a>
      <a role="menuitem" href="mailto:${encodeURIComponent(address)}" data-plain>📨 Open email app</a>
      <button type="button" role="menuitem" data-copy>📋 Copy address</button>`;
    document.body.append(menu);
    openedAt = scrollY;
    const r = link.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    let top = r.bottom + 8, left = Math.min(Math.max(12, r.left), innerWidth - w - 12);
    if (top + h > innerHeight - 12) top = Math.max(12, r.top - h - 8);
    menu.style.top = top + "px"; menu.style.left = left + "px";
    menu.querySelector("a").focus();
    menu.addEventListener("click", async ev => {
      if (ev.target.closest("[data-copy]")) {
        showToast(await copy(address) ? "Email address copied: " + address : "Couldn't copy – the address is " + address);
        close();
      } else if (ev.target.closest("a")) {
        if (ev.target.closest("[data-plain]")) { ev.preventDefault(); location.href = "mailto:" + address; }
        setTimeout(close, 50);
      }
    });
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu) { e.stopPropagation(); close(); } }, true);
  addEventListener("scroll", () => { if (menu && Math.abs(scrollY - openedAt) > 80) close(); }, { passive: true });
  addEventListener("resize", close);
})();

/* Activity log for the live demo wall (this browser only; first name + initial only) */
const ACTIVITY_KEY = "bloodlink-activity";
function shortName(full) {
  const p = String(full || "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "Someone";
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toUpperCase()}.` : p[0];
}
function getActivity() { const l = readStore(localStorage, ACTIVITY_KEY, []); return Array.isArray(l) ? l : []; }
function logActivity(type, info) {
  const list = getActivity();
  list.unshift({ type, ...info, at: Date.now() });
  writeStore(localStorage, ACTIVITY_KEY, list.slice(0, 200));
}

/* New donors registered on Become a Donor (saved in this browser) */
const NEW_DONORS_KEY = "bloodlink-new-donors";
function getNewDonors() { const l = readStore(localStorage, NEW_DONORS_KEY, []); return Array.isArray(l) ? l.filter(d => d && d.id && d.name && d.group) : []; }
function addNewDonor(d) { const l = getNewDonors().filter(x => x.id !== d.id); l.unshift(d); return writeStore(localStorage, NEW_DONORS_KEY, l.slice(0, 100)); }
function removeNewDonor(id) { return writeStore(localStorage, NEW_DONORS_KEY, getNewDonors().filter(x => x.id !== id)); }
function getAccounts() { return readStore(localStorage, ACCOUNTS_KEY, []); }
function saveAccounts(list) { return writeStore(localStorage, ACCOUNTS_KEY, list); }
function currentUser() { return readStore(localStorage, SESSION_KEY, null) || readStore(sessionStorage, SESSION_KEY, null); }
function startSession(user, remember) {
  const { passwordHash, ...session } = user;   // everything except the password code
  session.since = user.created;
  writeStore(remember ? localStorage : sessionStorage, SESSION_KEY, session);
}
/* Save changes to the logged-in person's account and session */
function updateAccount(email, changes) {
  const accounts = getAccounts();
  const i = accounts.findIndex(a => a.email === email);
  if (i < 0) return null;
  accounts[i] = { ...accounts[i], ...changes };
  if (!saveAccounts(accounts)) return null;
  const store = readStore(localStorage, SESSION_KEY, null) ? localStorage : sessionStorage;
  const { passwordHash, ...session } = accounts[i];
  session.since = accounts[i].created;
  writeStore(store, SESSION_KEY, session);
  return accounts[i];
}
function endSession() {
  try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* storage blocked */ }
}
async function hashPassword(password, email) {
  const text = email.trim().toLowerCase() + ":" + password;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;   // simple fallback for very old browsers
  return "h" + (h >>> 0).toString(16);
}

/* Logged in? Fill in name, phone and email on this page's forms (only empty fields) */
(function prefillForms() {
  const u = currentUser();
  if (!u) return;
  const fill = (ids, value) => ids.forEach(id => { const el = document.getElementById(id); if (el && !el.value && value) el.value = value; });
  fill(["cName", "dName", "fullName", "contactName"], u.name);
  fill(["cEmail", "dEmail", "email"], u.email);
  fill(["cPhone", "dPhone", "phone", "contactPhone"], u.phone);
  if (u.bloodGroup && !new URLSearchParams(location.search).get("type")) {
    const radio = document.querySelector(`input[name="bloodGroup"][value="${u.bloodGroup}"]`);
    if (radio && !document.querySelector('input[name="bloodGroup"]:checked')) radio.checked = true;
  }
})();

/* Header: show "Log in", or the person's first name when they are logged in */
/* ---------- Dark mode switch ---------- */
(function themeSwitch() {
  const btn = $("#themeToggle");
  if (!btn) return;
  const sync = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    btn.title = dark ? "Light mode" : "Dark mode";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#120D24" : "#E8264A";
  };
  sync();
  btn.addEventListener("click", () => {
    const root = document.documentElement;
    root.classList.add("theme-anim");
    const dark = root.dataset.theme !== "dark";
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    try { localStorage.setItem("bloodlink-theme", dark ? "dark" : "light"); } catch (e) {}
    sync();
    setTimeout(() => root.classList.remove("theme-anim"), 450);
  });
})();

function refreshAccountLink() {
  const link = $("#navAccount");
  if (!link) return;
  const user = currentUser();
  const text = $(".nav__account-text", link), icon = $("svg", link);
  let pic = $(".nav__avatar", link);
  if (user) {
    const first = user.name.split(" ")[0];
    text.textContent = "Hi, " + first;
    link.setAttribute("aria-label", "My account – logged in as " + first);
    link.classList.add("is-in");
    if (user.photo) {
      if (!pic) { pic = document.createElement("img"); pic.className = "nav__avatar"; pic.alt = ""; link.prepend(pic); }
      pic.src = user.photo;
      if (icon) icon.style.display = "none";
    } else if (pic) { pic.remove(); if (icon) icon.style.display = ""; }
  } else {
    text.textContent = "Log in";
    link.setAttribute("aria-label", "Log in or sign up");
    link.classList.remove("is-in");
    if (pic) pic.remove();
    if (icon) icon.style.display = "";
  }
}
refreshAccountLink();

/* ---------- Back and close buttons ----------
   We remember the pages opened in this tab. If the visitor came from another BloodLink
   page, Back takes them there (same scroll position). If they opened the page directly,
   Back goes to the page's parent instead (the link's href). Esc also closes detail pages. */
const PAGE_TRAIL_KEY = "bloodlink-trail";
function updatePageTrail() {
  const here = location.pathname + location.search;
  let trail = readStore(sessionStorage, PAGE_TRAIL_KEY, []);
  if (!Array.isArray(trail)) trail = [];
  let cameBack = false;
  if (trail.length > 1 && trail[trail.length - 2] === here) { trail.pop(); cameBack = true; }   // came back
  else if (trail[trail.length - 1] !== here) trail.push(here);                                    // new page
  writeStore(sessionStorage, PAGE_TRAIL_KEY, trail.slice(-30));
  return cameBack;
}
(function () {
  const here = location.pathname + location.search;
  const cameBack = updatePageTrail();
  /* Some browsers keep the page in memory and show it again on Back without reloading */
  window.addEventListener("pageshow", e => { if (e.persisted) updatePageTrail(); });

  /* Remember how far down the page the visitor was, and put them back there when they return */
  const scrollKey = "bloodlink-scroll:" + here;
  window.addEventListener("pagehide", () => { try { sessionStorage.setItem(scrollKey, String(Math.round(scrollY))); } catch (e) {} });
  if (cameBack) {
    let y = 0;
    try { y = Number(sessionStorage.getItem(scrollKey)) || 0; } catch (e) {}
    if (y > 0) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      const restore = () => window.scrollTo({ top: y, behavior: "instant" });
      restore();
      window.addEventListener("load", () => { restore(); setTimeout(restore, 150); });
    }
  }
})();
function goBack(fallback) {
  const trail = readStore(sessionStorage, PAGE_TRAIL_KEY, []);
  if (Array.isArray(trail) && trail.length > 1 && history.length > 1) history.back();
  else location.href = fallback;
}
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-back]");
  if (!btn) return;
  e.preventDefault();
  goBack(btn.getAttribute("href"));
});
document.addEventListener("keydown", e => {
  const close = document.querySelector(".close-btn");
  if (e.key === "Escape" && close && !document.body.classList.contains("no-scroll")) goBack(close.getAttribute("href"));
});

/* Short booking / request reference, e.g. BL-7KQ2-418 */
function makeRef(prefix = "BL") {
  return prefix + "-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + String(Date.now()).slice(-3);
}

/* ==========================================================
   PAGE: Log In
   ========================================================== */

/* ==========================================================
   BloodBot – answers common questions with the website's own facts.
   It looks for keywords in what you type; no internet service is used.
   ========================================================== */
(function bloodBot() {
  if (document.body.classList.contains("live")) return;
  const DROP_SVG = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1S2 12 2 18a10 10 0 0 0 20 0C22 12 12 1 12 1z"/></svg>';
  const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" class="stroke"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" class="stroke"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></svg>';
  const MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" class="stroke"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const SPEAKER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" class="stroke"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="bot__waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="bot__mute" d="M17 9l5 6M22 9l-5 6"/></svg>';
  const SEND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" class="stroke"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>';
  const PHONE = "+232 34821518";
  const STORE = "bloodlink-bot";

  /* ---------- Blood group matching (who can give to whom) ---------- */
  const CAN_GIVE = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"], "O+": ["O+", "A+", "B+", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"], "A+": ["A+", "AB+"], "B-": ["B-", "B+", "AB-", "AB+"], "B+": ["B+", "AB+"],
    "AB-": ["AB-", "AB+"], "AB+": ["AB+"],
  };
  const nice = g => g.replace("-", "−");
  const list = a => a.map(nice).join(", ");
  /* ---------- Language: English or Krio ----------
     The KRIO / ENG switch sets the language. If someone writes in Krio, BloodBot answers in Krio.
     All Krio text is in the "kr" lines below, so a Krio speaker can easily check or improve it. */
  let lang = "en";
  try { lang = localStorage.getItem(STORE + "-lang") === "kr" ? "kr" : "en"; } catch (e) {}
  const KRIO_WORDS = /\b(kushe|kushɛ|wetin|usai|wusai|blod|tenki|tenkey|bele|fiba|chop|moni|aw di bodi|aw lon|pikin|ospitul|sabi|una|na mi|a de|a nid|a kin|a go|fo gi|fo get|yu kin|yu fo|kwik kwik|dem|wan|ep mi|lek)\b/;
  const T = (en, kr, useKr) => (useKr ? kr : en);

  function groupAnswer(g, text, kr) {
    const receive = Object.keys(CAN_GIVE).filter(k => CAN_GIVE[k].includes(g));
    const wantsReceive = /receive|get|need|from|accept|take|tek|frum|from/.test(text) && !/give to|donate to|gi to/.test(text);
    const extra = g === "O-" ? T(" O− is the <strong>universal donor</strong> – it can be given to anyone in an emergency.", " O− na di <strong>donor fo enibodi</strong> – dem kin gi am to eni pesent if na emergency.", kr)
                : g === "AB+" ? T(" AB+ is the <strong>universal receiver</strong> – it can receive from every group.", " AB+ kin tek blod from <strong>eni grup</strong>.", kr) : "";
    return wantsReceive
      ? T(`<strong>${nice(g)}</strong> can receive blood from: <strong>${list(receive)}</strong>.${extra} Try the <a href="index.html#checker">blood type checker</a>.`,
          `<strong>${nice(g)}</strong> kin tek blod from: <strong>${list(receive)}</strong>.${extra} Tray di <a href="index.html#checker">blod tayp checker</a>.`, kr)
      : T(`<strong>${nice(g)}</strong> can give blood to: <strong>${list(CAN_GIVE[g])}</strong>, and can receive from: <strong>${list(receive)}</strong>.${extra}`,
          `<strong>${nice(g)}</strong> kin gi blod to: <strong>${list(CAN_GIVE[g])}</strong>, en i kin tek blod from: <strong>${list(receive)}</strong>.${extra}`, kr);
  }

  /* ---------- What BloodBot knows (keywords → answer in English "a" and Krio "kr") ---------- */
  const ANSWERS = [
    { k: /\b(hi|hello|hey|kushe|good (morning|afternoon|evening)|how di bodi|aw di bodi|howdy|adu)\b/,
      a: "Kushe! 👋 I'm <strong>BloodBot</strong>. Ask me about giving blood, blood types, donation centres or how to get blood in an emergency.",
      kr: "Kushe! 👋 Na mi na <strong>BloodBot</strong>. Aks mi bot fo gi blod, blod tayp dem, usai fo gi blod, or aw fo get blod if na emergency.",
      chips: ["Can I donate?", "Where can I donate?", "I need blood urgently"], chipsKr: ["A kin gi blod?", "Usai a kin gi blod?", "A nid blod kwik kwik"] },
    { k: /(urgent|emergency|emejensi|need(s)? blood|nid blod|need blod|kwik kwik|patient|pesent|request|bleeding|hospital need)/,
      a: `For an emergency, <strong>call or WhatsApp our 24/7 line: <a href="tel:+23234821518">${PHONE}</a></strong>. You can also send a <a href="request-blood.html">blood request</a> – the BloodLink team will contact matching donors for you.`,
      kr: `If na emergency, <strong>kol or WhatsApp wi 24/7 lain: <a href="tel:+23234821518">${PHONE}</a></strong>. Yu kin sen <a href="request-blood.html">blod rikwest</a> bak – di BloodLink tim go kol donors we get di rayt blod fo yu.`,
      chips: ["Which blood types match?", "Where can I donate?"], chipsKr: ["Wich blod tayp dem mach?", "Usai a kin gi blod?"] },
    { k: /(malaria|fever|fiba|sick|ill\b)/,
      a: "If you've had malaria or a fever, wait until you've fully recovered and had <strong>no fever for at least 2 weeks</strong>. The staff at the centre will check you on the day.",
      kr: "If yu bin get malaria or fiba, wet te yu wel fayn, en yu no get fiba fo <strong>at lis 2 wik</strong>. Di staf dem na di senta go chek yu da de de." },
    { k: /(pregnan|breastfeed|breast feed|baby|bele|belle|bobi)/,
      a: "Pregnant and breastfeeding women <strong>should not give blood</strong>. You can still <a href=\"become-a-donor.html\">register now</a> and donate later when you're ready.",
      kr: "Uman dem we get bele, or we de gi bobi bres, <strong>no fo gi blod</strong>. Yu kin <a href=\"become-a-donor.html\">rejista naw</a> en gi blod leta we yu redi." },
    { k: /(how often|how many times|again|next donation|wait between|3 months|three months|3 mont|aw mos tem|egen)/,
      a: "You need to wait <strong>at least 3 months</strong> between whole-blood donations. Log in to see your next donation date in <a href=\"login.html\">My account</a>.",
      kr: "Yu fo wet <strong>at lis 3 mont</strong> bitwin wan blod donashon en di nekst wan. Log in fo si di de we yu kin gi blod bak, na <a href=\"login.html\">My account</a>." },
    { k: /(hurt|pain|needle|afraid|scared|fear|\bat\b|\bpen\b|nidul|fred)/,
      a: "You'll feel a quick pinch when the needle goes in – like a blood test. Most donors say it's much easier than they expected. 💪 Read <a href=\"guide.html?topic=the-donation\">what happens on the day</a>.",
      kr: "Yu go fil smol pinch we di nidul de go insay – lek blod tes. Boku donors se i izi pas aw dem bin tink. 💪 Rid <a href=\"guide.html?topic=the-donation\">wetin de apin da de de</a>.",
      chips: ["How long does it take?", "Is it safe?"], chipsKr: ["Aw lon i de tek?", "I sef?"] },
    { k: /(safe|\bsef\b|infection|hiv|disease|clean|sterile)/,
      a: "Yes, it's safe. Every needle and bag is <strong>new, sealed and used only once</strong>, then thrown away. You cannot catch an infection from giving blood.",
      kr: "Yes, i sef. Evri nidul en bag na <strong>nyu, dem sil am, en dem kin yuz am wan tem nomo</strong>, den dem trowe am. Yu no go ketch eni sik bikos yu gi blod." },
    { k: /(how long|aw lon|minutes|minit|time does it|\btakes?\b long)/,
      a: "The whole visit takes about <strong>45 minutes</strong>: registration, a quick health check, the donation itself (<strong>8–10 minutes</strong>) and a short rest with a drink and snack.",
      kr: "Di wol visit de tek bot <strong>45 minit</strong>: rejistreshon, smol helt chek, di donashon (<strong>8–10 minit</strong>), en smol rest wit drink en snak." },
    { k: /(how much blood|aw mos blod|\bml\b|litre|liter|\bunits?\b)/,
      a: "About one unit – roughly <strong>450 ml</strong>. An adult has around 5 litres of blood, and your body replaces what you give within a few weeks.",
      kr: "Bot wan yunit – lek <strong>450 ml</strong>. Big posin get bot 5 lita blod, en yu bodi go mek di wan we yu gi bak insay sm wik." },
    { k: /(\beat\b|\bdrink|chop|before|after|bifo|afta|prepare|weak|tired|dizzy|wik\b)/,
      a: "Before: eat a good meal and drink plenty of water. After: rest for a few minutes, drink extra fluids for a day and avoid heavy lifting for the rest of the day.",
      kr: "Bifo: it gud chop en drink boku wata. Afta: rest smol, drink boku wata fo wan de, en no lift ebi tin da de de." },
    { k: /(where|usai|wusai|centre|center|senta|location|near me|blood bank|address|ospitul)/,
      a: "You can donate at:<ul><li>Connaught Hospital – National Blood Bank, Freetown</li><li>Princess Christian Maternity Hospital (PCMH), Freetown</li><li>Ola During Children's Hospital, Freetown</li><li>National Blood Transfusion Centres in Makeni and Bo</li></ul>Please call ahead before you go. See maps on <a href=\"centers.html\">Donation Centres</a> or <a href=\"donation.html\">book a donation</a>.",
      kr: "Yu kin gi blod na:<ul><li>Connaught Hospital – National Blood Bank, Freetown</li><li>Princess Christian Maternity Hospital (PCMH), Freetown</li><li>Ola During Children's Hospital, Freetown</li><li>National Blood Transfusion Centres na Makeni en Bo</li></ul>Duya kol bifo yu go. Si di map dem na <a href=\"centers.html\">Donation Centres</a>, or <a href=\"donation.html\">buk donashon</a>." },
    { k: /(can i (give|donate)|a kin gi|a go gi|kin gi blod|eligib|who can|udat kin|qualif|allowed|\bage\b|old enough|weigh|wej|\bkg\b)/,
      a: "Most healthy people aged <strong>18–65</strong> who weigh <strong>at least 50 kg</strong> can donate, if it's been 3 months since your last donation. <ul><li>Not pregnant or breastfeeding</li><li>No malaria or fever in the last 2 weeks</li></ul>Take the <a href=\"index.html#quiz\">1-minute eligibility quiz</a>.",
      kr: "Boku pipul we wel, we de bitwin <strong>18 en 65</strong> ia, en we wej <strong>at lis 50 kg</strong>, kin gi blod, if i don pas 3 mont sins yu las gi. <ul><li>Yu no get bele, en yu no de gi bobi bres</li><li>No malaria or fiba insay di las 2 wik</li></ul>Tek di <a href=\"index.html#quiz\">1-minit kwiz</a>.",
      chips: ["Register as a donor", "Where can I donate?"], chipsKr: ["Aw a go rejista?", "Usai a kin gi blod?"] },
    { k: /(card|kad|share|sher|status|tiktok|instagram|badge)/,
      a: "Make your free <a href=\"donor-card.html\">BloodLink donor card</a> with your photo and blood group, then share it with <strong>#EveryDropCounts</strong>! 🎉",
      kr: "Mek yu fri <a href=\"donor-card.html\">BloodLink donor kad</a> wit yu foto en yu blod grup, den sher am wit <strong>#EveryDropCounts</strong>! 🎉" },
    { k: /(register|rejista|sign ?up|become|join|jojn|volunteer|start)/,
      a: "Great choice! ❤️ <a href=\"become-a-donor.html\">Register as a donor</a> in 3 quick steps (about 2 minutes). You can also <a href=\"signup.html\">create an account</a> so forms fill in for you.",
      kr: "Gud disizhon! ❤️ <a href=\"become-a-donor.html\">Rejista as donor</a> insay 3 izi step (bot 2 minit). Yu kin <a href=\"signup.html\">mek akawnt</a> bak, so di fom dem go fil densef.",
      chips: ["Can I donate?", "Make a donor card"], chipsKr: ["A kin gi blod?", "Mek donor kad"] },
    { k: /(pay|\bpe\b|money|moni|cost|\bkos\b|free|\bfri\b|price|sell|sel\b|buy|\bbay\b|charge)/,
      a: "BloodLink is <strong>completely free</strong>. Donors give blood voluntarily and must never ask for money, and patients never pay us.",
      kr: "BloodLink na <strong>fri</strong>. Donors de gi blod wit dem gud at, dem no fo aks fo moni, en pesent no de pe wi notin." },
    { k: /(privacy|privasi|phone number|fon nomba|my data|private|share my)/,
      a: "Donors' phone numbers and emails are <strong>never shown</strong> on the website. The BloodLink team contacts donors and they decide whether to help. Read our <a href=\"privacy-policy.html\">privacy policy</a>.",
      kr: "Wi <strong>no de sho</strong> donors dem fon nomba or imel na di websayt. Di BloodLink tim de kol di donor, en di donor go disayd if i go ep. Rid wi <a href=\"privacy-policy.html\">privasi polisi</a>." },
    { k: /(contact|\bcall\b|\bkol\b|whatsapp|talk to|tok to|human|real person|email)/,
      a: `Talk to the BloodLink team any time: <a href="tel:+23234821518">${PHONE}</a> (call or WhatsApp) or <a href="mailto:bloodlinks247@gmail.com">bloodlinks247@gmail.com</a>. Or use the <a href="contact.html">contact form</a>.`,
      kr: `Tok to di BloodLink tim eni tem: <a href="tel:+23234821518">${PHONE}</a> (kol or WhatsApp) or <a href="mailto:bloodlinks247@gmail.com">bloodlinks247@gmail.com</a>. Or yuz di <a href="contact.html">kontak fom</a>.` },
    { k: /(who (made|built|created)|udat mek|\bteam\b|\btim\b|about (you|bloodlink|the team)|student|stiudent|limkokwing)/,
      a: "BloodLink was built by six students at Limkokwing University Sierra Leone. <a href=\"about.html#team\">Meet the team</a>!",
      kr: "Siks stiudent dem na Limkokwing University Sierra Leone bil BloodLink. <a href=\"about.html#team\">Mit di tim</a>!" },
    { k: /(type|tayp|group|grup|universal|match|\bmach\b|compatib)/,
      a: "There are 8 blood groups: A+, A−, B+, B−, AB+, AB−, O+ and O−. <strong>O−</strong> can give to everyone; <strong>AB+</strong> can receive from everyone. Tell me your group (for example \"O+\") and I'll show who you can help.",
      kr: "Blod grup dem na 8: A+, A−, B+, B−, AB+, AB−, O+ en O−. <strong>O−</strong> kin gi enibodi; <strong>AB+</strong> kin tek from enibodi. Tel mi yu grup (lek \"O+\"), en a go sho yu udat yu kin ep.",
      chips: ["O+", "A+", "B+", "O−"], chipsKr: ["O+", "A+", "B+", "O−"] },
    { k: /(thank|tenki|tenkey|\bnice\b|\bgreat\b|\bcool\b|^ok\b|okay|fayn)/,
      a: "You're welcome! 🙏 Every drop counts.",
      kr: "Yu welkom! 🙏 Evri drop kont." },
  ];
  const START_CHIPS = ["Can I donate?", "Where can I donate?", "I need blood urgently", "Which blood types match?", "Make a donor card"];
  const START_CHIPS_KR = ["A kin gi blod?", "Usai a kin gi blod?", "A nid blod kwik kwik", "Wich blod tayp dem mach?", "Mek donor kad"];
  const startChips = () => (lang === "kr" ? START_CHIPS_KR : START_CHIPS);
  const CHIP_TEXT = { "Register as a donor": "How do I register?", "Make a donor card": "How do I make a donor card?", "O−": "O-", "Mek donor kad": "Aw a go mek donor kad?" };

  function reply(raw) {
    const text = raw.toLowerCase().replace(/−/g, "-").replace(/ɛ/g, "e").replace(/ɔ/g, "o").replace(/ŋ/g, "ng");
    const kr = lang === "kr" || KRIO_WORDS.test(text);
    const g = text.match(/\b(ab|a|b|o)\s?(\+|-|positive|negative|pos|neg|positiv|negativ)(?=\s|$|[?.!,])/);
    if (g) {
      const group = g[1].toUpperCase() + (/^(\+|positive|pos|positiv)$/.test(g[2]) ? "+" : "-");
      return { a: groupAnswer(group, text, kr), chips: kr ? ["A kin gi blod?", "Aw a go rejista?"] : ["Can I donate?", "Register as a donor"], kr };
    }
    for (const item of ANSWERS) if (item.k.test(text))
      return { a: kr ? item.kr : item.a, chips: kr ? (item.chipsKr || START_CHIPS_KR) : (item.chips || START_CHIPS), kr };
    return kr
      ? { a: `Sori, a no shor bot dat wan. 🤔 Tray wan pan di kweshon dem don ya, luk wi <a href="faq.html">FAQ</a>, or kol wi na <a href="tel:+23234821518">${PHONE}</a>.`, chips: START_CHIPS_KR, kr }
      : { a: `Sorry, I'm not sure about that one. 🤔 Try one of the questions below, see our <a href="faq.html">FAQ</a>, or call us on <a href="tel:+23234821518">${PHONE}</a>.`, chips: START_CHIPS, kr };
  }

  /* ---------- Build the chat window ---------- */
  const fab = document.createElement("button");
  fab.type = "button"; fab.className = "bot-fab"; fab.setAttribute("aria-label", "Open BloodBot chat helper");
  fab.innerHTML = `<span class="bot-fab__face">${DROP_SVG}</span><span class="bot-fab__dot"></span><span class="bot-fab__text">Ask BloodBot</span>`;
  const box = document.createElement("section");
  box.className = "bot"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "BloodBot chat helper");
  box.innerHTML = `
    <div class="bot__head">
      <span class="bot__avatar">${DROP_SVG}</span>
      <div><div class="bot__name">BloodBot</div><div class="bot__status">Online · replies instantly</div></div>
      <div class="bot__head-btns">
        <button type="button" class="bot__lang" data-bot-lang aria-label="Switch language" title="English or Krio"><span data-l="en">ENG</span><span data-l="kr">KRIO</span></button>
        <button type="button" class="bot__icon-btn bot__speak-btn" data-bot-voice aria-pressed="false" aria-label="Read answers aloud" title="Read answers aloud">${SPEAKER_SVG}</button>
        <button type="button" class="bot__icon-btn" data-bot-reset aria-label="Start a new chat" title="New chat">${RESET_SVG}</button>
        <button type="button" class="bot__icon-btn" data-bot-close aria-label="Close chat" title="Close">${X_SVG}</button>
      </div>
    </div>
    <div class="bot__log" aria-live="polite"></div>
    <div class="bot__chips"></div>
    <form class="bot__form" autocomplete="off">
      <label class="sr-only" for="botInput">Type your question</label>
      <input class="bot__input" id="botInput" type="text" maxlength="200" placeholder="Ask about giving blood…">
      <button class="bot__mic" type="button" data-bot-mic aria-label="Ask by voice" title="Ask by voice" hidden>${MIC_SVG}</button>
      <button class="bot__send" type="submit" aria-label="Send">${SEND_SVG}</button>
    </form>`;
  document.body.append(fab, box);
  const log = $(".bot__log", box), chips = $(".bot__chips", box), input = $(".bot__input", box);

  /* the chat is kept while the visitor moves between pages */
  let history = readStore(sessionStorage, STORE, []);
  if (!Array.isArray(history)) history = [];
  const save = () => writeStore(sessionStorage, STORE, history.slice(-40));

  function addMsg(who, html, keep = true) {
    const el = document.createElement("div");
    el.className = "msg msg--" + who;
    el.innerHTML = html;
    log.append(el);
    log.scrollTop = log.scrollHeight;
    if (keep) { history.push({ who, html }); save(); }
  }
  function setChips(list) {
    chips.innerHTML = list.map(c => `<button type="button" class="bot__chip">${escapeHTML(c)}</button>`).join("");
  }
  /* ---------- KRIO / ENG switch ---------- */
  const langBtn = $("[data-bot-lang]", box);
  function syncLang() {
    langBtn.dataset.lang = lang;
    langBtn.setAttribute("aria-label", lang === "kr" ? "BloodBot de tok Krio. Switch to English" : "BloodBot speaks English. Switch to Krio");
    $(".bot__status", box).textContent = lang === "kr" ? "I de ya · i de ansa kwik" : "Online · replies instantly";
    input.placeholder = lang === "kr" ? "Aks bot fo gi blod…" : "Ask about giving blood…";
  }
  langBtn.addEventListener("click", () => {
    lang = lang === "kr" ? "en" : "kr";
    try { localStorage.setItem(STORE + "-lang", lang); } catch (e) {}
    syncLang();
    const msg = lang === "kr" ? "Okay! A go tok Krio naw. 🇸🇱 Wetin yu want sabi bot blod?" : "Okay! I'll speak English now. What would you like to know?";
    addMsg("bot", msg);
    setChips(startChips());
    if (voiceOn) say(msg, lang === "kr");
  });

  function ask(question) {
    const q = question.trim();
    if (!q) return;
    addMsg("me", escapeHTML(q));
    input.value = "";
    const typing = document.createElement("div");
    typing.className = "msg msg--bot msg--typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    log.append(typing); log.scrollTop = log.scrollHeight;
    const r = reply(q);
    const spokenQuestion = viaVoice;
    viaVoice = false;
    setTimeout(() => {
      typing.remove();
      addMsg("bot", r.a);
      setChips(r.chips || startChips());
      if (voiceOn || spokenQuestion) say(r.a, r.kr);
    }, 450 + Math.min(700, r.a.length * 3));
  }

  /* ---------- Voice: speak answers aloud and ask by voice ----------
     Uses the browser's built-in speech features (Web Speech API) – free, no AI service. */
  const synth = window.speechSynthesis;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let voiceOn = false, viaVoice = false, listening = false, rec = null;
  try { voiceOn = localStorage.getItem(STORE + "-voice") === "1"; } catch (e) {}
  function forSpeech(html, krio) {
    const div = document.createElement("div");
    div.innerHTML = html.replace(/<li>/g, "<li>. ").replace(/<\/ul>/g, ". </ul>");
    return div.textContent
      .replace(/\b(AB|A|B|O)\s?−/g, "$1 negative").replace(/\b(AB|A|B|O)\s?-(?=[\s,.)]|$)/g, "$1 negative")
      .replace(/\b(AB|A|B|O)\+/g, "$1 positive")
      .replace(/\+232 ?34821518/g, "plus 2 3 2, 3 4 8, 2 1 5 1 8")
      .replace(/24\/7/g, "24 hour")
      .replace(/(\d)\s?[–-]\s?(\d)/g, krio ? "$1 to $2" : "$1 to $2")
      .replace(/[–—]/g, ", ").replace(/[👋💪🤔🙏❤️🎉]/gu, "").replace(/\s+/g, " ").trim();
  }
  function pickVoice() {
    const voices = synth ? synth.getVoices() : [];
    return voices.find(v => /en[-_]GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
  }
  function say(html, krio) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(forSpeech(html, krio));
    const v = pickVoice(); if (v) u.voice = v;
    u.lang = v ? v.lang : "en-GB";
    u.rate = krio ? 0.92 : 1; u.pitch = 1.05;   // Krio is read a little slower (no browser has a Krio voice yet)
    synth.speak(u);
  }
  const speakBtn = $("[data-bot-voice]", box);
  function syncSpeaker() {
    speakBtn.setAttribute("aria-pressed", voiceOn);
    speakBtn.classList.toggle("is-on", voiceOn);
    speakBtn.title = voiceOn ? "Stop reading answers aloud" : "Read answers aloud";
  }
  if (!synth) speakBtn.hidden = true;
  syncSpeaker();
  speakBtn.addEventListener("click", () => {
    voiceOn = !voiceOn;
    try { localStorage.setItem(STORE + "-voice", voiceOn ? "1" : "0"); } catch (e) {}
    syncSpeaker();
    if (voiceOn) say(lang === "kr" ? "Okay! A go rid mi ansa dem lawd." : "Okay! I will read my answers out loud.", lang === "kr"); else if (synth) synth.cancel();
  });

  const micBtn = $("[data-bot-mic]", box);
  if (Recognition) {
    micBtn.hidden = false;
    micBtn.addEventListener("click", () => {
      if (listening) { rec && rec.stop(); return; }
      if (synth) synth.cancel();
      rec = new Recognition();
      rec.lang = "en-GB";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let finalText = "";
      rec.onstart = () => { listening = true; micBtn.classList.add("is-listening"); micBtn.setAttribute("aria-label", "Stop listening"); input.value = ""; input.placeholder = "Listening… speak now"; };
      rec.onresult = e => {
        let text = "";
        for (const res of e.results) { text += res[0].transcript; if (res.isFinal) finalText = text; }
        input.value = text;
      };
      rec.onerror = e => {
        const msg = e.error === "not-allowed" || e.error === "service-not-allowed" ? "Please allow the microphone to talk to BloodBot."
          : e.error === "no-speech" ? "I didn't hear anything. Tap the microphone and try again."
          : e.error === "network" ? "Voice needs an internet connection. You can still type your question." : "";
        if (msg) showToast(msg);
      };
      rec.onend = () => {
        listening = false;
        micBtn.classList.remove("is-listening");
        micBtn.setAttribute("aria-label", "Ask by voice");
        input.placeholder = "Ask about giving blood…";
        const q = (finalText || input.value).trim();
        if (q) { viaVoice = true; ask(q); }
      };
      try { rec.start(); } catch (e) { showToast("Voice isn't available right now. Please type your question."); }
    });
  }
  function welcome() {
    if (lang === "kr") {
      log.innerHTML = ""; history = [];
      addMsg("bot", "Kushe! 👋 Na mi na <strong>BloodBot</strong>, BloodLink in elpa. Wetin yu want sabi?");
      setChips(START_CHIPS_KR);
      return;
    }
    log.innerHTML = "";
    history = [];
    addMsg("bot", "Hi! 👋 I'm <strong>BloodBot</strong>, BloodLink's helper. What would you like to know?");
    setChips(START_CHIPS);
  }
  syncLang();
  if (history.length) { history.forEach(m => addMsg(m.who, m.html, false)); setChips(startChips()); } else welcome();

  function open() {
    box.classList.add("is-open");
    document.documentElement.classList.add("bot-open");
    try { sessionStorage.setItem(STORE + "-open", "1"); } catch (e) {}
    setTimeout(() => input.focus(), 250);
  }
  function close() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (rec && listening) rec.stop();
    box.classList.remove("is-open");
    document.documentElement.classList.remove("bot-open");
    try { sessionStorage.removeItem(STORE + "-open"); } catch (e) {}
    fab.focus();
  }
  fab.addEventListener("click", open);
  $("[data-bot-close]", box).addEventListener("click", close);
  $("[data-bot-reset]", box).addEventListener("click", welcome);
  chips.addEventListener("click", e => { const c = e.target.closest(".bot__chip"); if (c) ask(CHIP_TEXT[c.textContent] || c.textContent); });
  $(".bot__form", box).addEventListener("submit", e => { e.preventDefault(); ask(input.value); });
  /* Esc closes the chat (and only the chat, not the page) */
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && box.classList.contains("is-open")) { e.stopPropagation(); close(); }
  }, true);
  /* links inside answers keep the chat open on the next page */
  log.addEventListener("click", e => { if (e.target.closest("a[href$='.html'], a[href*='.html?'], a[href*='.html#']")) try { sessionStorage.setItem(STORE + "-open", "1"); } catch (err) {} });
  try { if (sessionStorage.getItem(STORE + "-open")) open(); } catch (e) {}
})();
/* Show / hide password */
$$("[data-toggle]").forEach(btn => btn.addEventListener("click", () => {
  const input = $("#" + btn.dataset.toggle);
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  btn.setAttribute("aria-pressed", show);
  btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
}));

const loginBox = $("#loginBox"), forgotBox = $("#forgotBox"), accountBox = $("#accountBox");
const form = $("#loginForm");
const submitBtn = $("#liSubmit");
const lockMsg = $("#lockMsg");
liveValidate(form);

function show(box) {
  [loginBox, forgotBox, accountBox].forEach(b => (b.hidden = b !== box));
}

/* ---------- 1. My account view ---------- */
const profileForm = $("#profileForm");
RULES.age = RULES.age || (v => {
  const age = (Date.now() - new Date(v + "T00:00")) / 31557600000;
  return (age >= 16 && age < 100) || "Please check your date of birth.";
});
liveValidate(profileForm);

const fmtDate = (d, opts) => new Date(d + "T00:00").toLocaleDateString("en-GB", opts || { day: "numeric", month: "short", year: "numeric" });
function initialsOf(name) {
  const p = name.trim().split(/\s+/);
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
/* Same person always gets the same donor id, made from their email */
function memberId(email) {
  let h = 0;
  for (const ch of email) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return "m-" + h.toString(36);
}

function showAccount() {
  const u = currentUser();
  if (!u) { show(loginBox); return; }
  $("#acInitials").textContent = initialsOf(u.name);
  $("#acPhoto").hidden = !u.photo;
  if (u.photo) $("#acPhoto").src = u.photo;
  $("#acPhotoRemove").hidden = !u.photo;
  $("#acName").textContent = u.name;
  $("#acEmail").textContent = u.email;

  /* Summary: blood group, area, member since, when they can donate next */
  let next = "Add your last donation below";
  if (u.lastDonation) {
    const d = new Date(u.lastDonation + "T00:00"); d.setMonth(d.getMonth() + 3);
    next = d <= new Date() ? "You can donate now" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  } else if (u.bloodGroup) next = "You can donate now";
  $("#acSummary").innerHTML = [
    ["Blood group", u.bloodGroup ? u.bloodGroup.replace("-", "−") : "Not known yet"],
    ["Area", u.area || "—"],
    ["Member since", u.since ? fmtDate(u.since, { month: "long", year: "numeric" }) : "—"],
    ["Next donation", next],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`).join("");

  /* Fill the edit form */
  $("#pfName").value = u.name;
  $("#pfPhone").value = u.phone || "";
  $("#pfGroup").value = u.bloodGroup || "";
  $("#pfArea").value = u.area || "";
  $("#pfGender").value = u.gender || "";
  $("#pfDob").value = u.dob || "";
  $("#pfLast").value = u.lastDonation || "";
  $("#pfAbout").value = u.about || "";
  $("#pfListed").checked = !!u.listed;
  show(accountBox);
}

/* Put the member on (or take them off) the Find Donors page */
function syncDonorListing(u) {
  const id = memberId(u.email);
  if (!u.listed) { removeNewDonor(id); return; }
  const last = u.lastDonation ? new Date(u.lastDonation + "T00:00") : null;
  addNewDonor({
    id, name: u.name, group: u.bloodGroup, area: u.area, photo: u.photo || "", isNew: true,
    age: u.dob ? Math.floor((Date.now() - new Date(u.dob + "T00:00")) / 31557600000) : "—",
    donations: last ? 1 : 0,
    last: last ? last.toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "Not yet",
    status: last && (Date.now() - last) < 90 * 864e5 ? "waiting" : "available",
    bio: u.about || `${u.name.split(" ")[0]} is a ${u.bloodGroup.replace("-", "−")} blood donor with BloodLink and lives in ${u.area}, Freetown.`,
  });
}

function saveChanges(changes, message) {
  const u = currentUser();
  const updated = updateAccount(u.email, changes);
  if (!updated) { showToast("Sorry, your browser couldn't save that. Please allow site data and try again."); return false; }
  syncDonorListing(updated);
  refreshAccountLink();
  showAccount();
  if (message) showToast(message);
  return true;
}

/* ---------- Profile photo: cropped to a square and made small so it saves quickly ---------- */
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose a photo (JPG or PNG)."));
    if (file.size > 10 * 1024 * 1024) return reject(new Error("That photo is too big. Please choose one under 10 MB."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("We couldn't read that file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("We couldn't open that photo. Please try another one."));
      img.onload = () => {
        const side = Math.min(img.width, img.height), SIZE = 256;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SIZE;
        /* centre left-to-right, a little higher than centre top-to-bottom (keeps faces in) */
        canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) * 0.25, side, side, 0, 0, SIZE, SIZE);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
$("#acPhotoInput").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try { saveChanges({ photo: await resizePhoto(file) }, "Profile photo updated."); }
  catch (err) { showToast(err.message); }
});
$("#acPhotoRemove").addEventListener("click", () => saveChanges({ photo: "" }, "Profile photo removed."));

/* ---------- Save my details ---------- */
profileForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!validateForm(profileForm)) { showToast("Please fix the highlighted fields."); return; }
  const listed = $("#pfListed").checked;
  if (listed && (!$("#pfGroup").value || !$("#pfArea").value)) {
    showToast("To appear on Find Donors, please choose your blood group and area.");
    (!$("#pfGroup").value ? $("#pfGroup") : $("#pfArea")).focus();
    return;
  }
  saveChanges({
    name: $("#pfName").value.trim().replace(/\s+/g, " "),
    phone: $("#pfPhone").value.trim(),
    bloodGroup: $("#pfGroup").value,
    area: $("#pfArea").value,
    gender: $("#pfGender").value,
    dob: $("#pfDob").value,
    lastDonation: $("#pfLast").value,
    about: $("#pfAbout").value.trim(),
    listed,
  }, listed ? "Saved. You're now on the Find Donors page." : "Your details have been saved.");
});

/* ---------- Log out / delete account ---------- */
$("#logoutBtn").addEventListener("click", () => {
  endSession();
  refreshAccountLink();
  form.reset();
  show(loginBox);
  showToast("You've been logged out.");
});
$("#deleteBtn").addEventListener("click", () => {
  const u = currentUser();
  if (!u || !confirm("Delete your BloodLink account? This removes your details and photo from this device.")) return;
  saveAccounts(getAccounts().filter(a => a.email !== u.email));
  removeNewDonor(memberId(u.email));
  endSession();
  refreshAccountLink();
  form.reset();
  show(loginBox);
  showToast("Your account has been deleted.");
});

/* ---------- 2. Log in, with a short lock after 5 wrong tries ---------- */
let attempts = 0, lockedUntil = 0;
function lockCountdown() {
  const left = Math.ceil((lockedUntil - Date.now()) / 1000);
  if (left > 0) {
    lockMsg.hidden = false;
    lockMsg.textContent = `Too many tries. Please wait ${left} seconds and try again.`;
    submitBtn.disabled = true;
    setTimeout(lockCountdown, 1000);
  } else {
    lockMsg.hidden = true;
    submitBtn.disabled = false;
    attempts = 0;
  }
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (Date.now() < lockedUntil) return;
  if (!validateForm(form)) return;
  const email = $("#liEmail").value.trim().toLowerCase();
  const user = getAccounts().find(a => a.email === email);
  const pwInput = $("#liPassword");
  if (!user) {
    setError($("#liEmail"), "There's no account with this email. Check it, or create an account.");
    return;
  }
  if (user.passwordHash !== await hashPassword(pwInput.value, email)) {
    attempts++;
    setError(pwInput, attempts >= 5 ? "Wrong password." : `Wrong password. ${5 - attempts} tries left.`);
    if (attempts >= 5) { lockedUntil = Date.now() + 30000; lockCountdown(); }
    return;
  }
  startSession(user, $("#liRemember").checked);
  refreshAccountLink();
  showToast(`Welcome back, ${user.name.split(" ")[0]}!`);
  /* Go back to the page that sent them here, e.g. login.html?next=donation.html */
  const next = new URLSearchParams(location.search).get("next");
  if (next && /^[a-z-]+\.html$/.test(next)) setTimeout(() => (location.href = next), 700);
  else showAccount();
});

/* ---------- 3. Forgot password → request sent to the BloodLink team ---------- */
const forgotForm = $("#forgotForm");
liveValidate(forgotForm);
$("#forgotBtn").addEventListener("click", () => { $("#fgEmail").value = $("#liEmail").value; show(forgotBox); });
$("#backToLogin").addEventListener("click", () => show(loginBox));
forgotForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!validateForm(forgotForm)) return;
  const btn = $("#fgSubmit");
  btn.disabled = true; btn.textContent = "Sending…";
  const result = await sendToFormspree(forgotForm);
  btn.disabled = false; btn.textContent = "Send request";
  if (!result.ok) { showToast(result.error); return; }
  forgotForm.reset();
  show(loginBox);
  showToast("Request sent. The BloodLink team will contact you to reset your password.");
});

showAccount();
