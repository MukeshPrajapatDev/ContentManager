# HRD Studio · ContentManager

Mobile-first private creator workspace. Plain HTML/CSS/JavaScript with pinned Supabase JS browser SDK; no build step. Existing Supabase project provides PostgreSQL, email/password auth and RLS. Only the publishable key is used in the frontend (not a secret).

## Local
Serve the repository from a local HTTP server, e.g. `python3 -m http.server 5173`. Open http://localhost:5173. Add this URL to the Supabase Auth redirect allowlist if using email confirmation or recovery locally.

## Deployment
Import this repo on Vercel using the Other framework preset; no build command, output directory root. Set the final HTTPS site URL and exact redirect URL in Supabase Authentication → URL Configuration. Email sign-ups need the Email provider enabled. Supabase's default email delivery can be restricted; configure custom SMTP for reliable public registration/reset or create confirmed accounts via dashboard.

## Membership
Sign-up does NOT grant workspace access. An administrator must approve a registered user by inserting their auth.users ID into public.workspace_members for the Hemlata Ri Duniya workspace. Do not add an unrestricted insert policy. No client service role key is used.

## Scope
Reel CRUD, script/hook/reference/AI prompts, priority and status, board/list search, publishing calendar, affiliate CRUD and association, manually recorded INR earnings, category and series creation, and session management. Reel and affiliate associations are saved separately; the UI reports partial failures. No automatic revenue tracking, storage uploads, offline caching or public catalogue.
