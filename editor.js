import {
  db,
  check,
  records,
  esc as e,
  teams,
  codes,
  bucket,
  image,
  paths,
} from "./data";
const fields = {
  site: "headline accent summary intro history mission vision values affiliation structure location",
  committee: "title intro mission objectives areas activities",
  event: "title summary description location category objectives activities",
  person: "position bio",
};
const titles = {
  site: "Website & contact",
  committee: "Committees",
  event: "Events",
  person: "People",
};
const input = (
  key,
  value = "",
  type = "text",
  required = false,
  label = key.replaceAll("_", " "),
) =>
  `<label>${e(label)}${required ? " *" : ""}${type === "area" ? `<textarea name="${key}">${e(value)}</textarea>` : `<input name="${key}" type="${type}" ${required ? "required" : ""} ${type === "checkbox" ? (value ? "checked" : "") : `value="${e(value)}"`} ${type === "file" ? 'accept="image/png,image/jpeg,image/webp"' : ""} ${key === "slug" ? 'pattern="[a-z0-9]+(-[a-z0-9]+)*"' : ""}>`}</label>`;
const select = (key, options, value, required = false) =>
  `<label>${key}<select name="${key}" ${required ? "required" : ""}><option value="">—</option>${options.map(([v, l]) => `<option value="${v}" ${value === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`;
async function upload(file, logo = false) {
  if (!file.size) return;
  if (file.size > 20000000) throw Error("Choose an image below 20 MB");
  let img = await createImageBitmap(file),
    scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  let canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  let blob = await new Promise((ok) =>
    canvas.toBlob(ok, logo ? "image/png" : "image/webp", 0.86),
  );
  if (!blob || blob.size > 8388608)
    throw Error("Reduce image dimensions and retry");
  let path = crypto.randomUUID() + (logo ? ".png" : ".webp");
  check(await bucket.upload(path, blob, { contentType: blob.type }));
  return path;
}
export async function admin(app) {
  app.className = "admin";
  app.innerHTML =
    `<a href="${import.meta.env.BASE_URL}">← LeSouk Batna</a><h1>Board administration</h1><p role="alert"></p><div id="panel"></div>`;
  const panel = app.querySelector("#panel"),
    msg = app.querySelector("p");
  if (!db) {
    msg.textContent =
      "Supabase is not configured. Follow the setup guide to enable board sign-in.";
    return;
  }
  const run = async (fn) => {
    msg.textContent = "";
    panel.inert = true;
    try {
      await fn();
    } catch (err) {
      msg.textContent = err.message;
      msg.scrollIntoView();
    } finally {
      panel.inert = false;
    }
  };
  let kind = "event",
    rows = [];
  async function home() {
    if (!(await db.auth.getSession()).data.session) {
      panel.innerHTML = `<form>${input("email", "", "email", true)}${input("password", "", "password", true)}<button>Sign in</button></form>`;
      panel.querySelector("form").onsubmit = (ev) => {
        ev.preventDefault();
        const credentials = Object.fromEntries(new FormData(ev.target));
        run(async () => {
          check(await db.auth.signInWithPassword(credentials));
          await home();
        });
      };
      return;
    }
    if (!check(await db.rpc("is_board"))) {
      await db.auth.signOut();
      await home();
      throw Error("Executive Board access required");
    }
    await list();
  }
  async function list() {
    rows = await records(kind, {}, true);
    panel.innerHTML = `<div class="actions">${Object.entries(titles)
      .map(
        ([k, v]) =>
          `<button data-tab="${k}" class="${kind === k ? "btn" : ""}">${v}</button>`,
      )
      .join(
        "",
      )}<button id="logout">Sign out</button></div><h2>${titles[kind]}</h2>${["event", "person"].includes(kind) ? '<button class="btn" id="new">+ Add record</button>' : ""}${rows.map((r, i) => `<article class="row"><div><strong>${e(r.data.title)}</strong><p>${e(r.start_date || r.team || r.slug)} · ${r.published ? "Published" : "Draft"} ${r.featured ? "★" : ""} · Order ${r.sort_order}</p></div><button data-edit="${i}">Edit</button></article>`).join("")}`;
    panel.onclick = (ev) => {
      let b = ev.target;
      if (b.dataset.tab) {
        kind = b.dataset.tab;
        run(list);
      }
      if (b.id === "logout")
        run(async () => {
          check(await db.auth.signOut());
          await home();
        });
      if (b.id === "new") edit({ data: {} });
      if (b.dataset.edit) edit(rows[b.dataset.edit]);
    };
  }
  function edit(r) {
    const d = r.data,
      dynamic = ["person", "event"].includes(kind);
    const media = {
      site: ["logo", "partner", "cover"],
      committee: ["logo"],
      event: ["cover"],
      person: ["cover"],
    }[kind];
    const bilingual = fields[kind].split(" ");
    const imgs = (d.photos || []).map((p) => ({ ...p }));
    panel.innerHTML = `<h2>${titles[kind]} / ${e(r.slug || "New")}</h2><form>
 ${
   dynamic
     ? input("published", r.published, "checkbox") +
       input("featured", r.featured, "checkbox") +
       input("sort_order", r.sort_order ?? 0, "number", true) +
       select(
         "committee",
         codes.map((c) => [c, c.toUpperCase()]),
         r.committee,
         kind === "event",
       )
     : ""
 }
 ${
   kind === "person"
     ? input("title", d.title, "text", true, "Full name") +
       select(
         "team",
         Object.entries(teams).map(([k, v]) => [k, v[0]]),
         r.team,
         true,
       ) +
       input("year", d.year)
     : ""
 }
 ${kind === "event" ? input("slug", r.slug, "text", true) + input("start_date", r.start_date, "date", true) + input("end_date", r.end_date, "date") : ""}
 ${bilingual.map((k) => `<div class="pair">${["", "_fr"].map((ext) => input(k + ext, d[k + ext], ["title", "position", "location", "category", "headline", "accent"].includes(k) ? "text" : "area", k === "title" && !ext, k + " " + (ext ? "FR" : "EN"))).join("")}</div>`).join("")}
 ${["site", "person"].includes(kind) ? input("email", d.email, "email", false, "Public email") + input("socials", d.socials, "area", false, "Public social links • one HTTPS URL per line") : ""}
 ${kind === "site" ? input("instagram", d.instagram, "url") : ""}
 ${media.map((k) => image(d[k], k, "logo") + input(k, "", "file", false, k === "partner" ? "IFMSA logo" : k === "cover" && kind === "person" ? "Portrait" : k) + (d[k] ? input("remove_" + k, false, "checkbox") : "")).join("")}
 ${["event", "committee"].includes(kind) ? '<h3>Gallery</h3><input type="file" aria-label="Add photos" multiple accept="image/jpeg,image/png,image/webp" id="add"><div id="photos"></div>' : ""}
 <div class="actions"><button class="btn">Save</button><button type="button" id="cancel">Cancel</button>${dynamic && r.id ? '<button type="button" id="delete">Delete record</button>' : ""}</div></form>`;
    let form = panel.querySelector("form");
    function paint() {
      form.querySelector("#photos").innerHTML = imgs
        .map(
          (p, i) =>
            `<article>${p.file ? image(p.file, "", "logo") : e(p.upload.name)}${["caption", "caption_fr", "credit"].map((k) => input(k + i, p[k], "text", false, k)).join("")}<button type="button" data-move="-1" data-index="${i}">↑</button><button type="button" data-move="1" data-index="${i}">↓</button><button type="button" data-move="0" data-index="${i}">Remove</button></article>`,
        )
        .join("");
    }
    if (form.querySelector("#add")) {
      paint();
      form.querySelector("#add").onchange = (ev) => {
        for (let upload of ev.target.files) imgs.push({ upload });
        ev.target.value = "";
        paint();
      };
      form.oninput = (ev) => {
        let m = ev.target.name.match(/^(caption_fr|caption|credit)(\d+)$/);
        if (m) imgs[m[2]][m[1]] = ev.target.value;
      };
    }
    async function finish(files) {
      let warning = "";
      if (files.length) {
        const { error } = await bucket.remove(files);
        if (error) warning = " Check orphaned files in Storage.";
      }
      await list();
      msg.textContent = "Changes saved." + warning;
      window.scrollTo(0, 0);
    }
    panel.onclick = (ev) => {
      const b = ev.target;
      if (b.id === "cancel") run(list);
      if (
        b.id === "delete" &&
        confirm("Delete this record and its photos permanently?")
      )
        run(async () => {
          check(
            await db.from("entries").delete().eq("id", r.id).select().single(),
          );
          await finish(paths(d));
        });
      if (b.dataset.move) {
        let i = +b.dataset.index,
          n = i + Number(b.dataset.move);
        if (n === i) imgs.splice(i, 1);
        else if (imgs[n]) [imgs[i], imgs[n]] = [imgs[n], imgs[i]];
        paint();
      }
    };
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      run(async () => {
        const data = { ...d },
          row = { data };
        for (let k of bilingual)
          for (let ext of ["", "_fr"]) data[k + ext] = v[k + ext].trim();
        for (let k of ["email", "socials", "instagram", "year"])
          if (k in v) data[k] = v[k].trim();
        if (
          [data.instagram, ...(data.socials || "").split("\n")].some(
            (x) => x && !/^https:\/\/\S+$/.test(x),
          )
        )
          throw Error("Use HTTPS links");
        if (dynamic)
          Object.assign(row, {
            published: !!v.published,
            featured: !!v.featured,
            sort_order: +v.sort_order,
            committee: v.committee || null,
          });
        if (kind === "person") {
          data.title = v.title.trim();
          row.team = v.team;
          if (v.team !== "board" && !v.committee)
            throw Error("Select a committee");
          row.slug = r.slug || crypto.randomUUID();
        }
        if (kind === "event") {
          if (v.end_date && v.end_date < v.start_date)
            throw Error("End precedes start");
          Object.assign(row, {
            slug: v.slug,
            start_date: v.start_date,
            end_date: v.end_date || null,
          });
        }
        const uploaded = [];
        try {
          msg.textContent = "Saving…";
          for (let k of media) {
            let file = await upload(v[k], k !== "cover");
            if (file) uploaded.push(file);
            data[k] = file || (v["remove_" + k] ? null : d[k]);
          }
          data.photos = [];
          for (let { upload: f, ...p } of imgs) {
            if (f) {
              p.file = await upload(f);
              uploaded.push(p.file);
            }
            data.photos.push(p);
          }
          const query = db.from("entries");
          check(
            await (
              r.id
                ? query.update(row).eq("id", r.id)
                : query.insert({ kind, ...row })
            )
              .select()
              .single(),
          );
        } catch (err) {
          if (uploaded.length) await bucket.remove(uploaded);
          throw err;
        }
        await finish(paths(d).filter((x) => !paths(data).includes(x)));
      });
    };
  }
  await run(home);
}
