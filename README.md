# Emoji Project Pictionary

Ice breaker game 1 for the 2026 Devs Year-End Review.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
```

## Pages

| Route      | Where           | What                                               |
| ---------- | --------------- | -------------------------------------------------- |
| `/setup`   | Laptop (hosts)  | Add / bulk paste / edit / delete projects, export & import |
| `/play`    | Laptop screen   | Pick project → Start timer → pick emoji → Reveal → Next player |
| `/display` | Projector       | "Project has been selected!", live emoji, timer, reveal |

## On the day

1. Open the deployed site on the presentation laptop.
2. In **Setup**, import the project list (Export it from wherever you typed it).
   Data lives in this browser's localStorage only.
3. Click **Open display ↗**, drag that window to the projector, press **F11**.
4. Players take turns on the laptop at **/play**.

Both windows must be in the **same browser** on the **same site URL**. They sync through localStorage.

## Deploy (Netlify)

- **Drag & drop:** `npm run build`, then drop the `dist/` folder on Netlify.
- **From git:** base directory `pictionary`, build command `npm run build`, publish `dist`
  (already set in `netlify.toml`).

`public/_redirects` makes `/play` and `/display` load directly.
