// Project pages.
// Each project tile links to #id. Clicking it opens the matching full-screen
// <dialog class="profile"> with a choreographed transition, built from the real
// elements (no snapshots), so everything stays sharp:
//   1. the page grows out of the tile's exact outline (an animated clip-path),
//      while the home page recedes behind it;
//   2. the screenshot (or the app's phone) flies from its place in the tile to its
//      place on the page as a copy that changes its real size, corners and browser
//      bar on the way, so it matches the tile at one end and the page at the other;
//      the app's logo, a plain image, just moves and scales;
//   3. the title rises from behind a mask, and the rest of the page fades in (CSS).
// Closing plays it in reverse: the page turns into the project's colour and
// shrinks back into its tile. "Next project" slides the next page up over the
// current one. With reduced motion on, pages simply appear and disappear.
// The hash stays in the URL without adding history entries, so /#azeol opens
// Azeol directly.

const root = document.documentElement;
const main = document.querySelector("main");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const animated = () => !reduceMotion.matches && typeof Element.prototype.animate === "function";

const EASE = "cubic-bezier(.76, 0, .24, 1)"; // slow start, long settle: gives the move weight
const OPEN_MS = 1000;
const CLOSE_MS = 820;
const FULL = "inset(0px 0px 0px 0px round 0px)";

const pages = new Map([...document.querySelectorAll("dialog.profile")].map((d) => [d.id, d]));
const tiles = new Map(
  [...document.querySelectorAll("a.project[href^='#']")].map((a) => [a.getAttribute("href").slice(1), a])
);

let current = null; // id of the open project page
let busy = false;   // ignore clicks while a transition runs
let recede = null;  // the home page's "step back" animation while a page is open

// The pieces that travel between tile and page. "framed" ones (a browser screenshot, a
// phone) fly as a resizing copy; "scaled" ones (the app logo) just move and scale.
// `clip` is the box that crops the piece in the tile.
function travellers(id) {
  const t = tiles.get(id), p = pages.get(id);
  const list = t.querySelector(".shot")
    ? [{ kind: "framed", tile: t.querySelector(".shot"), clip: t, page: p.querySelector(".p-shot") }]
    : [
        { kind: "scaled", tile: t.querySelector(".app-logo"), page: p.querySelector(".p-app .app-logo") },
        { kind: "framed", tile: t.querySelector(".phone"), clip: t.querySelector(".app-art"), page: p.querySelector(".p-app .phone") },
      ];
  return list.filter((x) => x.tile && x.page);
}

// How a framed piece looks right now: its visible box, corners, borders, shadow and
// browser-bar height. Where its container crops its bottom, the bottom corners and
// border are left out, as they can't be seen.
function look(el, clip) {
  const r = el.getBoundingClientRect();
  const bottom = clip ? Math.min(r.bottom, clip.getBoundingClientRect().bottom) : r.bottom;
  const cut = bottom < r.bottom - 0.5;
  const cs = getComputedStyle(el);
  const bar = getComputedStyle(el, "::before").height;
  const k = {
    left: r.left + "px", top: r.top + "px", width: r.width + "px", height: Math.max(0, bottom - r.top) + "px",
    borderTopLeftRadius: cs.borderTopLeftRadius, borderTopRightRadius: cs.borderTopRightRadius,
    borderBottomLeftRadius: cut ? "0px" : cs.borderBottomLeftRadius,
    borderBottomRightRadius: cut ? "0px" : cs.borderBottomRightRadius,
    borderTopWidth: cs.borderTopWidth, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth,
    borderBottomWidth: cut ? "0px" : cs.borderBottomWidth,
    boxShadow: cs.boxShadow,
  };
  if (bar.endsWith("px")) k["--bar"] = bar;
  return k;
}

// Fly a copy of `el` from one look to another; the real element hides until it lands
function fly(page, el, from, to, opts) {
  const copy = el.cloneNode(true);
  copy.classList.add("flyer");
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.alt = ""; });
  page.append(copy);
  el.classList.add("in-flight");
  return copy.animate([from, to], { ...opts, fill: "forwards" });
}

function land(page) {
  page.querySelectorAll(".flyer").forEach((el) => el.remove());
  page.querySelectorAll(".in-flight, .flying").forEach((el) => el.classList.remove("in-flight", "flying"));
}

// A clip-path that frames `r` inside `box`
const frame = (r, box, radius) =>
  `inset(${Math.max(0, r.top - box.top)}px ${Math.max(0, box.right - r.right)}px ` +
  `${Math.max(0, box.bottom - r.bottom)}px ${Math.max(0, r.left - box.left)}px round ${radius})`;

// The transform that puts an element laid out at `to` where `from` is (transform-origin 0 0)
const place = (from, to) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;

// Where the home page should shrink towards: the tile's centre, relative to <main>
function originAt(tile) {
  const t = tile.getBoundingClientRect(), m = main.getBoundingClientRect();
  return `${t.left + t.width / 2 - m.left}px ${t.top + t.height / 2 - m.top}px`;
}

function setHash(id) {
  history.replaceState(null, "", id ? "#" + id : location.pathname + location.search);
}

function show(id) {
  if (!root.classList.contains("profile-open")) {
    // Keep the page from shifting when its scrollbar goes away
    root.style.setProperty("--sbw", innerWidth - root.clientWidth + "px");
    root.classList.add("profile-open");
  }
  const page = pages.get(id);
  page.showModal();
  page.scrollTop = 0;
  current = id;
  setHash(id);
}

function hide() {
  pages.get(current)?.close();
  root.classList.remove("profile-open");
  current = null;
  setHash("");
}

function reset(page) {
  page.classList.remove("closing");
  page.querySelector(".p-veil")?.remove();
  land(page);
  page.getAnimations({ subtree: true }).forEach((a) => { if (!a.animationName) a.cancel(); });
}

// Tile → page
async function expand(id) {
  const page = pages.get(id), tile = tiles.get(id);
  const from = tile.getBoundingClientRect();
  const legs = travellers(id).map((x) => ({ ...x, from: x.kind === "framed" ? look(x.tile, x.clip) : x.tile.getBoundingClientRect() }));
  const radius = getComputedStyle(tile).borderRadius;

  show(id);
  if (!animated()) return;

  const box = page.getBoundingClientRect();
  const opts = { duration: OPEN_MS, easing: EASE };

  main.style.transformOrigin = originAt(tile);
  recede = main.animate({ transform: ["none", "scale(.94)"] }, { ...opts, fill: "forwards" });

  page.animate({ opacity: [0, 1] }, { duration: 220, easing: "ease-out" });
  const grow = page.animate({ clipPath: [frame(from, box, radius), FULL] }, opts);
  const hero = page.querySelector(".p-hero");
  const flights = legs.map((x) => x.kind === "framed"
    ? fly(page, x.page, x.from, look(x.page, hero), opts)
    : x.page.animate({ transform: [place(x.from, x.page.getBoundingClientRect()), "none"] }, opts));

  await Promise.all([grow.finished, ...flights.map((f) => f.finished)]);
  land(page);
}

// Page → tile
async function collapse() {
  const id = current, page = pages.get(id), tile = tiles.get(id);
  if (!animated()) { hide(); tile.focus({ preventScroll: true }); return; }

  // The page covers everything, so the home page can be put back and scrolled
  // to the tile without anyone seeing it.
  recede?.cancel(); recede = null;
  tile.scrollIntoView({ block: "center", behavior: "instant" });
  const to = tile.getBoundingClientRect();
  const box = page.getBoundingClientRect();
  const radius = getComputedStyle(tile).borderRadius;
  const opts = { duration: CLOSE_MS, easing: EASE, fill: "forwards" };

  // Cover the page in the project's colour, so it becomes the tile's surface
  const veil = document.createElement("div");
  veil.className = "p-veil " + id;
  page.append(veil);
  page.classList.add("closing");
  veil.animate({ opacity: [0, 1] }, { duration: 260, easing: "ease-out", fill: "forwards" });

  // Fly the screenshot back into the tile if it's on screen
  const hero = page.querySelector(".p-hero");
  travellers(id).forEach((x) => {
    const r = x.page.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    if (x.kind === "framed") {
      fly(page, x.page, look(x.page, hero), look(x.tile, x.clip), opts);
    } else {
      x.page.classList.add("flying");
      x.page.animate({ transform: ["none", place(x.tile.getBoundingClientRect(), r)] }, opts);
    }
  });

  main.style.transformOrigin = originAt(tile);
  main.animate({ transform: ["scale(.94)", "none"] }, { duration: CLOSE_MS, easing: EASE });
  await page.animate({ clipPath: [FULL, frame(to, box, radius)] }, opts).finished;

  // Hand over to the real tile underneath
  await page.animate({ opacity: [1, 0] }, { duration: 160, easing: "ease-in", fill: "forwards" }).finished;
  hide();
  reset(page);
  tile.focus({ preventScroll: true });
}

// Page → next page
async function slideTo(id) {
  const from = pages.get(current), to = pages.get(id);
  show(id);
  if (animated()) {
    const opts = { duration: 900, easing: EASE };
    from.animate(
      { transform: ["none", "translateY(-4%) scale(.94)"], filter: ["brightness(1)", "brightness(.45)"] },
      { ...opts, fill: "forwards" }
    );
    await to.animate(
      { transform: ["translateY(100%)", "none"], borderRadius: ["32px 32px 0 0", "0px 0px 0 0"] },
      opts
    ).finished;
  }
  from.close();
  reset(from);
  to.querySelector(".p-close").focus({ preventScroll: true });
}

async function guarded(fn) {
  if (busy) return;
  busy = true;
  try { await fn(); } finally { busy = false; }
}

const openProject = (id) => {
  if (!pages.has(id) || id === current) return;
  guarded(() => (current ? slideTo(id) : expand(id)));
};
const closeProject = () => { if (current) guarded(collapse); };

// Tiles and "Next project" links
document.querySelectorAll("a[href^='#']").forEach((a) => {
  const id = a.getAttribute("href").slice(1);
  if (!pages.has(id)) return;
  a.addEventListener("click", (e) => { e.preventDefault(); openProject(id); });
});

pages.forEach((page) => {
  page.querySelector(".p-close").addEventListener("click", closeProject);
  // Escape: run the closing transition instead of the dialog's instant close
  page.addEventListener("cancel", (e) => { e.preventDefault(); closeProject(); });
});

// Deep links and manual hash edits open the page directly, without the tile transition
function syncWithHash() {
  if (busy) return;
  const id = location.hash.slice(1);
  if (pages.has(id) && id !== current) {
    if (current) pages.get(current).close();
    show(id);
  } else if (!pages.has(id) && current) {
    hide();
  }
}
window.addEventListener("hashchange", syncWithHash);
syncWithHash();

// Fetch the project pages' images once the home page has loaded, so they're ready to fly
addEventListener("load", () => {
  const warm = () => document.querySelectorAll("dialog.profile img[loading='lazy']").forEach((img) => { img.loading = "eager"; });
  "requestIdleCallback" in window ? requestIdleCallback(warm) : setTimeout(warm, 1500);
});

document.getElementById("year").textContent = new Date().getFullYear();
