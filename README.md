# LeSouk Batna

Vite application with Supabase Auth, Postgres and private Storage. English opens by default. FR / EN switches the public site and remembers the choice. Missing French fields fall back to English. The board interface is in English with paired language fields.

## Run locally

Use Node 24 and npm. In the extracted project directory run

```sh
npm ci
npm test
npm run dev
```

Open the printed localhost address. Without both settings the site uses seed.json in read-only mode, and /admin explains that setup is required. No demo password exists. Run `npm run build` then `npx vite preview` to inspect the production build. Vercel serves dist with deep-link rewrites. Use the URL root, not a subdirectory.

## Connect Supabase

1. Create a fresh Supabase project. Save the database password privately. In SQL Editor run the entire file supabase/migrations/001_schema.sql once, then 002_content.sql. The first creates board, entries, authorization rules and the private lesouk bucket. The second inserts site content and four committees. Re-running the second skips existing records. Do not import any test data.
2. In Authentication enable email/password, disable public sign-ups and anonymous sign-ins. In Authentication → Users → Add user → Create new user, create a confirmed account for each verified board member with a unique strong password delivered privately. Record the user's UUID. Never reuse shared credentials.
3. In SQL Editor substitute the actual UUID and run once per member
```sql
insert into public.board(user_id) values ('REPLACE_WITH_UUID');
```
Only the project owner or trusted database operator should manage this list. Revoke access immediately when a member leaves
```sql
delete from public.board where user_id='REPLACE_WITH_UUID';
```
Then remove or disable that Auth account. Manage password resets through the project administrator. There is no public enrollment or reset flow.
4. Copy .env.example to .env.local. Under Connect or Project Settings → API Keys copy the project URL (https://PROJECT_REF.supabase.co) into VITE_SUPABASE_URL and the **publishable** key into VITE_SUPABASE_PUBLISHABLE_KEY. Do not use secret or service-role keys. Restart Vite. If using a custom Supabase domain update connect-src in vercel.json.
5. Visit /admin and sign in. Check an ordinary authenticated user is denied access. Test publishing with a separate private browser window. Signed image URLs are issued for one hour. After unpublishing, previously issued URLs may remain usable until expiry. Reload long-open pages to renew URLs. Never upload confidential material. All fields on published records are public.
   
## Editorial workflow

- Website & contact controls the homepage headline, institutional text, social links, public email, official association and IFMSA logos and replacement hero. The current hero is a generated editorial still life, not an event photograph. The pulse icon is a temporary decoration. Upload the original logos as transparent PNG files. No logo has been reconstructed. Verify both language versions with the board. Blank institutional sections show pending notices.
- Committees lets editors update each fixed identity, official text, logo and gallery. The catalogue contains SCOME, SCOPH, SCORA and SCORP only.
- Events → Add record. Use a unique lowercase URL slug with hyphens, dates and committee. Leave Published unchecked to draft. Select Featured and Published for homepage placement. Changes to slugs change public links. Upload a cover and select multiple gallery images, enter captions and credits, then use arrows to reorder. Save before switching sections. Delete removes the record and attempts to remove its files. Review orphaned objects in Storage after interrupted uploads or deletion errors.
- People → Add record. Choose a role, committee (required outside EB), position, photo, biography and optional approved public links. Lower order numbers appear first. Featured profiles appear on the homepage. Events sort newest first, then by order. Social links require full HTTPS URLs, one per line.
- Photos must be rights-cleared JPEG, PNG or WebP up to 20 MB before processing. The editor re-encodes to a maximum 1800 px edge with an 8 MiB output limit. Use small optimized PNGs for logos. Do not enter private member details. Coordinate edits because the most recent save wins.
- The main gallery collects published event galleries. Committee galleries also include photos added directly to that committee. Empty event and people lists are intentional.

## GitHub and Vercel

Create an empty private GitHub repository. From the extracted directory run the following after substituting your account and repository name. Check git status before committing to confirm there are no credentials.
```sh
git init -b main
git add .
git status
git commit -m "Build LeSouk Batna website"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

In Vercel choose Add New → Project, import the repository, choose Vite, Node 24, build command npm run build and output dist. Add the two VITE_ variables to Production before deploying. Use a separate Supabase staging project for Preview or leave both unset. Redeploy after variable changes. In Supabase Authentication → URL Configuration set Site URL to the final HTTPS origin. Check direct reloads of /admin and /committees/scora. Verify the preview before pointing an official domain at production.

## Verification and release checklist

- [x] Public bilingual routes, catalogue, event and people queries, lightbox, board editor and storage integration implemented.
- [x] Build and local policy tests. npm test runs the migrations in PGlite with simulated Supabase roles, auth and storage tables. It verifies board writes, guest restrictions, draft visibility and protected records.
- [x] Browser checks at 390, 820 and 1440 pixels and a mocked sign-in / event creation / detail flow.
- [ ] Apply migrations, configure Auth, create board accounts and verify live Supabase Storage uploads, signed downloads, reordering, unpublishing and deletion in staging.
- [ ] Verify event searches in both languages, year and committee combinations, people filters, photo credits and keyboard navigation using real records.
- [ ] Supply original image files, consented profiles, verified event archives, contact information and board-approved institutional text. Review French translations.
- [ ] Configure backups for database and media, publish repository and deploy, test production access and domain on real phones.
