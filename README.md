# Monsakun

Monsakun is a Vue 3 learning app built with Vite and Supabase. Students
register and sign in using a username and password; their username and level
are stored in the Supabase `public.users` profile table.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

## Supabase setup

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
Run `db.sql` in the Supabase SQL Editor to configure `public.users`, its
row-level security policy, and the signup trigger. The script upgrades the
previous table by removing its password column; passwords are stored securely
by Supabase Auth, not in `public.users`. Existing rows in the old table are
not converted into Supabase Auth accounts, so those users need to register
again.

Supabase Auth requires an email or phone identifier. Monsakun creates an
internal, non-deliverable address from each username; students never enter or
receive email. In the Supabase Dashboard, disable email confirmations under
Authentication > Providers > Email so registration creates an active session.
If confirmation is enabled, registration cannot complete without access to an
email inbox.
