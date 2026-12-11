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
| `/setup`   | Laptop (hosts)  | Teams, projects per team, round timer, export & import |
| `/play`    | Laptop screen   | Pick team → pick project → Start timer → pick emoji → Reveal → Next player |
| `/display` | Projector       | "Project has been selected!", live emoji, timer, reveal |

## On the day

1. Open the deployed site on the presentation laptop.
2. In **Setup**, import the project list (Export it from wherever you typed it).
   Data lives in this browser's localStorage only.
3. Click **Open display ↗**, drag that window to the projector, press **F11**.
4. Players take turns on the laptop at **/play**.

Both windows must be in the **same browser** on the **same site URL**. They sync through localStorage.

Set the laptop display to **Extend** (Win + P), not Duplicate, so the projector never shows the Play page.

## Host controls

- **Round timer** (Setup): presets or custom seconds. Default 1:30. Applies from the next Start timer.
- **👁 Peek** (Play): the project name is blurred on the laptop until you peek.
- **⏸ Pause / ▶ Resume** and **+30s** (Play): freeze the clock, or add time. +30s also reopens a round after time's up.
- **Teams** (Setup): ENT, GNO and BIZ by default; add, rename or delete. Every project belongs to a team.
  On Play, a player picks their team first and **only sees that team's projects**. The display never
  shows the team until the reveal. Projects with no team are hidden from players (Setup warns about them).

## Deploy (Netlify)

- **Drag & drop:** `npm run build`, then drop the `dist/` folder on Netlify.
- **From git:** connect the repo; build command `npm run build`, publish `dist`
  (already set in `netlify.toml`, leave the base directory empty).

`public/_redirects` makes `/play` and `/display` load directly.
