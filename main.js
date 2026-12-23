import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/700.css";
import "./style.css";
import {
  createIcons,
  ArrowRight,
  ArrowUpRight,
  Globe,
  Menu,
  MapPin,
  Activity,
  ArrowLeft,
  Image as Photo,
  Users,
  CalendarDays,
} from "lucide";
import { records, esc as e, teams, colors, codes, image } from "./data";
const app = document.querySelector("#app"),
  modal = document.querySelector("dialog");
const fr = localStorage.lang === "fr",
  t = (a, b) => (fr ? b : a),
  lang = t("en", "fr");
document.documentElement.lang = lang;
const txt = (r, k = "title") => e((fr && r.data[k + "_fr"]) || r.data[k]);
const icon = (k) => `<i data-lucide="${k}"></i>`;
const icons = () =>
  createIcons({
    icons: {
      ArrowRight,
      ArrowUpRight,
      Globe,
      Menu,
      MapPin,
      Activity,
      ArrowLeft,
      Photo,
      Users,
      CalendarDays,
    },
  });
const base = import.meta.env.BASE_URL;
const [page = "", slug] = location.pathname
  .slice(base.length)
  .split("/")
  .filter(Boolean);
const nav = {
  "": t("Home", "Accueil"),
  about: t("About", "À propos"),
  committees: t("Committees", "Comités"),
  events: t("Events", "Événements"),
  people: t("People", "Équipe"),
  gallery: t("Gallery", "Galerie"),
  contact: "Contact",
};
const link = (path, label, cls = "link") =>
  `<a class="${cls}" href="${base}${path}">${label} ${icon("arrow-right")}</a>`;
const links = Object.entries(nav)
  .map(
    ([p, n]) =>
      `<a href="${base}${p}" class="${page === p ? "active" : ""}">${n}</a>`,
  )
  .join("");
const labels = {
  history: ["Our history", "Notre histoire"],
  mission: ["Our mission", "Notre mission"],
  vision: ["Our vision", "Notre vision"],
  values: ["Our values", "Nos valeurs"],
  affiliation: ["Our link with IFMSA", "Notre lien avec l’IFMSA"],
  structure: ["Our structure", "Notre structure"],
  objectives: ["Objectives", "Objectifs"],
  areas: ["Areas of work", "Domaines"],
  activities: ["Activities and highlights", "Activités et temps forts"],
};
const prose = (r, keys, hide = false) =>
  keys
    .map((k) =>
      hide && !txt(r, k)
        ? ""
        : `<article><h3>${t(...labels[k])}</h3><p>${txt(r, k) || t("Awaiting the Executive Board’s official text.", "En attente du texte officiel du bureau exécutif.")}</p></article>`,
    )
    .join("");
const social = (d) =>
  [d.instagram, ...(d.socials || "").split("\n")]
    .filter((x) => /^https:\/\/[^\s]+/.test(x))
    .map(
      (x) =>
        `<a class="link" href="${e(x)}">${x === d.instagram ? "Instagram" : e(x.replace("https://", ""))} ${icon("arrow-up-right")}</a>`,
    )
    .join(" ") +
  (d.email
    ? ` <a class="link" href="mailto:${e(d.email)}">${e(d.email)}</a>`
    : "");
const heading = (title, sub = "") =>
  `<h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ""}`;
const section = (name, content, path = "", action = "") =>
  `<section><div class="row"><h2>${name}</h2>${path ? link(path, action || t("View all", "Tout voir")) : ""}</div>${content}</section>`;
const empty = (k) =>
  `<p class="empty">${icon(k === "events" ? "calendar-days" : k === "people" ? "users" : "photo")}${t("No published results for", "Aucun résultat publié pour")} ${nav[k].toLowerCase()}.</p>`;
const date = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString(lang, { dateStyle: "long" });
const meta = (r) =>
  `<b style="color:${colors[r.committee]}">${e(r.committee.toUpperCase())}</b> · ${date(r.start_date)}${r.end_date ? " – " + date(r.end_date) : ""}`;
function cards(rows, k) {
  return rows.length
    ? `<div class="grid">${rows.map((r) => (k === "events" ? `<a href="${base}events/${e(r.slug)}">${image(r.data.cover, txt(r), "cover")}<small>${meta(r)}</small><h3>${txt(r)} ↗</h3><p>${txt(r, "summary")}</p></a>` : `<article>${image(r.data.cover, r.data.title, "portrait")}<small>${t(...teams[r.team])} ${e(r.committee?.toUpperCase())}</small><h3>${txt(r)}</h3><strong>${txt(r, "position")}</strong> ${e(r.data.year)}<p>${txt(r, "bio")}</p>${social(r.data)}</article>`)).join("")}</div>`
    : empty(k);
}
let photos = [];
function gallery(rows, limit = Infinity) {
  photos = rows
    .flatMap((r) =>
      (r.data.photos || []).map((p) => ({
        ...p,
        title: txt(r),
        label: e((fr && p.caption_fr) || p.caption),
      })),
    )
    .slice(0, limit);
  return photos.length
    ? `<div class="grid photos">${photos.map((p, i) => `<button data-i="${i}" aria-label="${p.title} ${i + 1}">${image(p.file, p.label, "cover")}</button>`).join("")}</div>`
    : empty("gallery");
}
let index = 0;
function show(i) {
  index = (i + photos.length) % photos.length;
  const p = photos[index];
  modal.innerHTML = `<button aria-label="${t("Close", "Fermer")}" id="close">×</button>${image(p.file, p.label)}<div class="row"><button aria-label="${t("Previous", "Précédent")}" id="prev">←</button><div>${p.title} · ${index + 1}/${photos.length}<br>${p.label} ${e(p.credit)}</div><button aria-label="${t("Next", "Suivant")}" id="next">→</button></div>`;
  if (!modal.open) modal.showModal();
}
document.onclick = (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.dataset.i !== undefined) show(+b.dataset.i);
  if (b.id === "close") modal.close();
  if (b.id === "prev") show(index - 1);
  if (b.id === "next") show(index + 1);
  if (b.id === "menu")
    b.setAttribute(
      "aria-expanded",
      document.querySelector("nav").classList.toggle("open"),
    );
  if (b.id === "lang") {
    localStorage.lang = t("fr", "en");
    location.reload();
  }
};
modal.onkeydown = (ev) => {
  if (ev.key === "ArrowLeft") show(index - 1);
  if (ev.key === "ArrowRight") show(index + 1);
};
function catalogue(committees) {
  return committees
    .map(
      (r) =>
        `<a style="--tone:${colors[r.slug]}" class="committee" href="${base}committees/${r.slug}">${image(r.data.logo, r.slug, "logo") || `<strong>${r.slug.toUpperCase()}</strong>`}<div><h3>${txt(r)}</h3><p>${txt(r, "intro")}</p></div><span>${t("Explore", "Découvrir")} ${icon("arrow-right")}</span></a>`,
    )
    .join("");
}
const opts = (name, title, list) =>
  `<select name="${name}" aria-label="${title}"><option value="">${title}</option>${list.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>`;
async function directory() {
  const events = page === "events",
    kind = events ? "event" : "person";
  const rows = await records(kind);
  let filters = events
    ? `<input type="search" name="search" maxlength="80" aria-label="${nav.events}" placeholder="${t("Search events", "Rechercher")}">${opts(
        "year",
        t("All years", "Toutes les années"),
        [...new Set(rows.map((r) => r.start_date.slice(0, 4)))].map((y) => [
          y,
          y,
        ]),
      )}`
    : opts(
        "team",
        t("All roles", "Tous les rôles"),
        Object.entries(teams).map(([k, v]) => [k, t(...v)]),
      );
  return (
    heading(nav[page]) +
    `<form id="filters">${filters}${opts(
      "committee",
      t("All committees", "Tous les comités"),
      codes.map((c) => [c, c.toUpperCase()]),
    )}<button type="reset">${t("Reset", "Réinitialiser")}</button></form><div id="results" aria-live="polite">${cards(rows, page)}</div>`
  );
}
async function body(s, c) {
  const about = `<div class="split"><div><small>${nav.about}</small><h2>${t("Who we are", "Qui sommes-nous")}</h2>${image(s.data.partner, "IFMSA", "logo")}</div><div><p class="lead">${txt(s, "intro")}</p><p>${txt(s, "affiliation")}</p>${link("about", nav.about + " LeSouk")}</div></div>`;
  if (!page) {
    const [events, people, all] = await Promise.all([
      records("event", { featured: true }),
      records("person", { featured: true }),
      records("event"),
    ]);
    return (
      `<div class="hero"><div class="copy"><small>${t("Faculty of Medicine • Batna, Algeria", "Faculté de Médecine • Batna, Algérie")}</small><h1>${txt(s, "headline")} <em>${txt(s, "accent")}</em></h1><p>${txt(s, "summary")}</p><div class="actions">${link("committees", t("Explore Our Committees", "Nos comités"), "btn")}${link("events", t("Discover Our Events", "Nos événements"))}</div></div>${image(s.data.cover, "", "art") || `<img class="art" src="${base}editorial.webp" alt="">`}</div><section class="blue">${about}${["mission", "vision", "values"].some((k) => txt(s, k)) ? prose(s, ["mission", "vision", "values"], true) : ""}</section>` +
      section(nav.committees, catalogue(c), "committees") +
      section(
        t("Featured events", "À la une"),
        cards(events.slice(0, 3), "events"),
        "events",
      ) +
      section(nav.people, cards(people.slice(0, 6), "people"), "people") +
      section(nav.gallery, gallery(all, 6), "gallery") +
      section(t("Follow LeSouk", "Suivre LeSouk"), social(s.data))
    );
  }
  if (page === "about")
    return (
      heading(nav.about + " LeSouk Batna", txt(s, "intro")) +
      image(s.data.partner, "IFMSA", "logo") +
      prose(s, Object.keys(labels).slice(0, 6))
    );
  if (page === "contact")
    return (
      heading("Contact", txt(s, "location")) +
      social(s.data) +
      (!s.data.email
        ? `<p>${t("Official email pending confirmation.", "Adresse officielle en attente de confirmation.")}</p>`
        : "")
    );
  if (page === "gallery")
    return heading(nav.gallery) + gallery(await records("event"));
  if (!slug && page === "committees")
    return heading(nav.committees) + catalogue(c);
  if (!slug && ["people", "events"].includes(page)) return directory();
  if (slug && page === "committees") {
    let r = c.find((x) => x.slug === slug);
    if (r) {
      let rows = await records("event", { committee: slug }),
        people = await records("person", { committee: slug });
      return (
        `<div style="border-top:8px solid ${colors[slug]}">${image(r.data.logo, slug, "logo")}${heading(slug.toUpperCase(), txt(r))}<p>${txt(r, "intro")}</p></div>` +
        prose(r, ["mission", "objectives", "areas", "activities"]) +
        section(nav.events, cards(rows, "events")) +
        section(nav.gallery, gallery([r, ...rows])) +
        section(
          nav.people,
          cards(
            people.sort(
              (a, b) =>
                Number(b.team === "officer") - Number(a.team === "officer"),
            ),
            "people",
          ),
        )
      );
    }
  }
  if (page === "events" && slug) {
    let [r] = await records("event", { slug });
    if (r)
      return (
        meta(r) +
        heading(
          txt(r),
          [txt(r, "location"), txt(r, "category")].filter(Boolean).join(" · "),
        ) +
        image(r.data.cover, txt(r), "wide") +
        `<p class="lead">${txt(r, "summary")}</p><p>${txt(r, "description")}</p>` +
        prose(r, ["objectives", "activities"], true) +
        section(nav.gallery, gallery([r])) +
        section(
          t("Related events", "Événements similaires"),
          cards(
            (await records("event", { committee: r.committee }))
              .filter((x) => x.slug !== slug)
              .slice(0, 3),
            "events",
          ),
        )
      );
  }
  return heading("404") + link("", nav[""]);
}
async function start() {
  if (page === "admin") return (await import("./editor.js")).admin(app);
  let [[s], c] = await Promise.all([records("site"), records("committee")]);
  const brand = `<a class="brand" href="${base}">${image(s.data.logo, "LeSouk Batna") || icon("activity")}LeSouk Batna</a>`;
  document.title = (nav[page] || "404") + " | LeSouk Batna";
  app.innerHTML = `<header>${brand}<nav>${links}</nav><button id="lang" aria-label="${t("Français", "English")}">${icon("globe")}${t("FR", "EN")}</button><button id="menu" aria-expanded="false" aria-label="Menu">${icon("menu")}</button></header><main class="${page ? "inner" : ""}">${await body(s, c)}</main><footer>${brand}<p>${txt(s, "intro")}</p><div>${links}</div><div>${codes.map((k) => link("committees/" + k, k.toUpperCase())).join("")}</div>${social(s.data)}<p>${txt(s, "location")} · © ${new Date().getFullYear()} LeSouk Batna</p></footer>`;
  icons();
  const form = document.querySelector("#filters");
  if (form) {
    let timer,
      id = 0;
    form.onsubmit = (ev) => ev.preventDefault();
    form.oninput = form.onreset = () => {
      clearTimeout(timer);
      let n = ++id;
      timer = setTimeout(async () => {
        try {
          let rows = await records(
            page === "events" ? "event" : "person",
            Object.fromEntries(new FormData(form)),
          );
          if (id === n) {
            document.querySelector("#results").innerHTML = cards(rows, page);
            icons();
          }
        } catch {
          document.querySelector("#results").textContent = t(
            "Search failed",
            "Échec de recherche",
          );
        }
      }, 200);
    };
  }
}
start().catch((err) => {
  console.error(err);
  app.textContent = t(
    "Unable to load content. Please retry.",
    "Chargement impossible. Veuillez réessayer.",
  );
});
