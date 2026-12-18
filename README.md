# LeadFlow CRM — Small Business Lead Pipeline

A free, no-server lead pipeline dashboard for small businesses, freelancers and
agencies. LeadFlow scores every enquiry, shows exactly who needs a follow-up
today, and drafts the message for you — so no good lead ever goes cold in a
spreadsheet again.

**Live demo:** https://salehin-shahed.github.io/leadflow-crm/

## What it does

- **Pipeline at a glance** — open pipeline value, weighted forecast
  (value × stage probability), won revenue, follow-ups due, hot leads,
  win rate, and a 0–100 pipeline-health score.
- **Lead scoring** — every lead is scored out of 100 from three honest inputs:
  pain (40 pts), urgency (30 pts) and budget fit (30 pts). 80+ is Hot,
  60–79 Warm, under 60 Cold.
- **Kanban board** — New → Contacted → Replied → Meeting → Won. Drag cards
  between stages, or use the move buttons on touch screens. Lost deals live
  in the List view so the board stays focused on winnable work.
- **Follow-up queue** — overdue first, then due today, then upcoming, so the
  morning starts with the right calls. "Mark contacted" pushes the next
  follow-up out three days and logs it.
- **Next-action coach** — each lead gets one concrete recommended next step
  based on its stage, score and follow-up date.
- **Message templates** — first message, follow-up, pre-meeting summary and
  client care update, personalised with the contact's name, the business and
  what they need. One click copies it for WhatsApp or email.
- **Insights** — pipeline value by stage (hand-drawn canvas chart), where
  leads come from, and which niche carries the strongest weighted pipeline.
- **Full lead management** — add, edit and delete leads with live score
  preview and validation; search, niche and priority filters; five sort
  orders; activity timeline with notes.
- **CSV export** — download the whole pipeline for a spreadsheet or CRM import.
- **Private by design** — no server, no account, no tracking. Everything is
  saved only in your browser's localStorage, with a one-click demo reset.

The 18 sample businesses are fictional, and their follow-up dates are relative
to today, so the demo always opens with a realistic mix of overdue, due-today
and upcoming work.

## Tech

Pure HTML, CSS and JavaScript. No framework, no build step, no dependencies,
no network calls, no external images.

- `index.html` — page structure
- `css/style.css` — responsive layout (board scrolls sideways on small screens)
- `js/data.js` — stages, niches, sources and the fictional sample leads
- `js/app.js` — scoring, filtering, board/list rendering, chart, templates,
  localStorage persistence and CSV export

## Run it

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Why I built it

I run FlowCraft Agency, where client hunting lives or dies on follow-up
discipline. LeadFlow is the dashboard I wanted for that work, and it doubles
as a demo of the custom business tools I build for clients: booking widgets,
quote calculators and dashboards that turn website visitors into booked jobs.

Built by [Salehin Shahed](https://github.com/salehin-shahed) —
Freelance Webflow Developer, Founder & CEO of FlowCraft Agency.
