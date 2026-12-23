import { createClient } from "@supabase/supabase-js";
import seed from "./seed.json";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;
export const db =
  url && key
    ? createClient(url, key, { auth: { detectSessionInUrl: false } })
    : null;
export const bucket = db?.storage.from("lesouk");
export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};
export const teams = {
  board: ["Executive Board", "Bureau exécutif"],
  officer: ["Local Officers", "Responsables locaux"],
  member: ["Committee members", "Membres des comités"],
};
export const colors = {
  scome: "#0c0c10",
  scoph: "#f58039",
  scora: "#bb2029",
  scorp: "#608f40",
};
export const codes = Object.keys(colors);
export const paths = (d) =>
  [d.logo, d.partner, d.cover, ...(d.photos || []).map((p) => p.file)].filter(
    Boolean,
  );
const urls = new Map();
export const image = (file, alt = "", cls = "") =>
  file && urls.has(file)
    ? `<img class="${cls}" src="${esc(urls.get(file))}" alt="${esc(alt)}" loading="lazy">`
    : "";
export async function records(kind, filters = {}, admin = false) {
  if (!db) {
    if (url || key) throw Error("Incomplete Supabase settings");
    return seed
      .filter((r) => r.kind === kind)
      .map(({ slug, kind, ...data }) => ({ slug, kind, data }));
  }
  let result = [];
  for (let i = 0; ; i += 100) {
    let q = db.from("entries").select("*").eq("kind", kind);
    if (!admin) q = q.eq("published", true);
    for (let k of ["committee", "team", "slug", "featured"])
      if (filters[k]) q = q.eq(k, filters[k]);
    if (filters.year) {
      let y = Number(filters.year);
      q = q.gte("start_date", y + "-01-01").lt("start_date", y + 1 + "-01-01");
    }
    if (filters.search) {
      const term = filters.search.replace(/[^\p{L}\p{N} -]/gu, "_").trim();
      q = q.or(`data->>title.ilike.*${term}*,data->>title_fr.ilike.*${term}*`);
    }
    if (kind === "event") q = q.order("start_date", { ascending: false });
    let batch = check(
      await q
        .order("sort_order")
        .order("id")
        .range(i, i + 99),
    );
    result.push(...batch);
    if (batch.length < 100) break;
  }
  let files = [...new Set(result.flatMap((r) => paths(r.data)))];
  for (let i = 0; i < files.length; i += 50)
    for (let x of check(
      await bucket.createSignedUrls(files.slice(i, i + 50), 3600),
    ))
      if (x.signedUrl) urls.set(x.path, x.signedUrl);
  return result;
}
