import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite();
await pg.exec(`
create role anon;create role authenticated;
create schema auth;create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(name text,bucket_id text);
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant all on storage.objects to anon,authenticated;
`);
for (const name of ["001_schema", "002_content"])
  await pg.exec(
    fs.readFileSync("supabase/migrations/" + name + ".sql", "utf8"),
  );
const count = async (table, n) =>
  assert.equal((await pg.query("select * from " + table)).rows.length, n);
const insert =
  'insert into entries(kind,slug,committee,start_date,data) values(\'event\',\'example\',\'scora\',current_date,\'{"title":"Demo","photos":[{"file":"test.webp"}]}\')';
const uid = "11111111-1111-1111-1111-111111111111";
await pg.exec(
  `insert into auth.users values('${uid}');insert into board values('${uid}');set role anon`,
);
await count("entries", 5);
await assert.rejects(pg.exec(insert));
await pg.exec("set role authenticated");
await assert.rejects(pg.exec(insert));
await assert.rejects(pg.exec("select * from board"));
await pg.exec(
  `set app.uid='${uid}';${insert};insert into storage.objects values('test.webp','lesouk');set role anon;reset app.uid`,
);
await count("entries", 5);
await count("storage.objects", 0);
await pg.exec(
  `set role authenticated;set app.uid='${uid}';update entries set published=true where kind='event';set role anon;reset app.uid`,
);
await count("entries", 6);
await count("storage.objects", 1);
await pg.exec(
  `set role authenticated;set app.uid='${uid}';delete from entries`,
);
await count("entries", 5);
await pg.close();
console.log("Policy checks passed");
