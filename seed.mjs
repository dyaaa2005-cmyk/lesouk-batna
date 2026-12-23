import fs from "node:fs";
const seed = JSON.parse(fs.readFileSync("seed.json"));
const quote = value => "'" + value.replaceAll("'", "''") + "'";
const rows = seed.map(({kind, slug, ...data}, i) =>
  `(${quote(kind)}, ${quote(slug)}, true, ${i}, ${quote(JSON.stringify(data))}::jsonb)`
);
fs.writeFileSync("supabase/migrations/002_content.sql",
  "insert into public.entries (kind, slug, published, sort_order, data) values\n" +
  rows.join(",\n") + "\non conflict (kind, slug) do nothing;\n" +
  "select kind, slug from public.entries where kind in ('site','committee') order by sort_order;\n"
);
