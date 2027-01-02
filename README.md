# SMUCT Lost & Found Portal


## Supabase setup


live demo link :  https://rakib-96.github.io/SMUCT_Lost_and_Found_Portal/


The app uses Supabase directly from the browser; an Express server is not required.

1. Create a Supabase project and open **SQL Editor**.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) to create the profiles, items, and claims tables, row-level security policies, and the signup profile trigger.
3. Copy the project URL and **anon/public** key into [`js/supabase-config.js`](./js/supabase-config.js). Never put a `service_role` key in browser code.
4. In Supabase Authentication settings, enable email/password sign-in and add the site's URL (including `/forgot-password.html`) to the allowed redirect URLs.
5. Serve the project from a local or hosted web server (not `file://`) and create an account with an `@smuct.ac.bd` email. For example, run `python3 -m http.server 8000` from the project directory and open `http://localhost:8000`.

An account created with email confirmation enabled must confirm the email before signing in. To grant an account administrator access, run this in the SQL Editor using that account's email:

```sql
update public.profiles
set role = 'Admin'
where email = 'admin@smuct.ac.bd';
```

The configured app uses Supabase Auth for signup, sign-in, and password recovery, and Supabase for item reports and ownership claims. A new project starts with an empty feed; users add reports through the app. Public item reading and owner/admin write access are controlled by row-level security. In offline mode, accounts, reports, claims, and bookmarks are stored in the current browser and start empty; they are not synced between devices. Offline account flows do not verify institutional identity and are for local preview only. Notifications are empty until a notification source is connected.

If the Supabase URL/key are not configured, the app continues to run in offline mode with locally stored data.
