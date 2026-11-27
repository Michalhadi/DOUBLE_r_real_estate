# Double R — Real estate edition (Claude Code build prompt)

Adapt the Double R recruiting system to real estate. Everything is in English, LTR.
Keep the recruiting product untouched: all real-estate code lives under `app/real-estate`, `components/real-estate`, `lib/real-estate`.
One phase at a time. Finish, run checks, report, wait for approval.

## Mapping

| Recruiting | Real estate |
|---|---|
| Job | Property / project |
| Candidate | Lead (buyer or renter) |
| AI interview | Qualification chat: own home vs investment, budget, mortgage pre-approval, timing |
| Booked interview | Booked viewing / sales meeting |
| Civi (ATS) | Google Sheets first; Bambi, Shakal, Nadlan2U later (via webhook / Zapier / API) |
| Agency agent | Property agent that knows every project |
| Noa (one persona) | One rep persona per tenant (name, photo, tone, logo, brand colors) |

Customers: property developers and brokerages. One base prompt for all agents; per-property variable fields make it specific.

## Property fields (the variables in the base prompt)

`project.name · type · status · city · neighborhood · address · price_from · price_to · rooms · size_sqm · floors · delivery_date · descr · highlights · amenities · payment_terms · faq · developer_name · sales_rep · media`
Tenant-level: `rep.name · rep.photo · rep.tone · brand.logo · brand.colors`

## Lead entry points (all land in one pipeline)

1. Meta / Google lead forms (via Zapier, Make or webhook)
2. Website form (POST to us)
3. CRM push (inbound webhook)

Every lead arrives as: name, phone, project_id, source, consent. First message is an approved WhatsApp template with the lead's name and the project of interest. Source is stored forever. Results go back out to the Google Sheet (status, rating, budget, mortgage, meeting, summary).

## Phases (in this order)

### Phase 1 — Prototypes  (`/real-estate/prototypes`)  ✅ built
Property ad · AI sales chat (web) · AI sales chat (WhatsApp) · Property agent. Visual first: rendering hero, unit and floor-plan cards inside the chat, DoneCard on booking. Renderings are placeholders (`RenderArt`) until the Media library exists.

### Phase 2 — All-properties page  (`/real-estate/properties`)
Same idea as the Hebrew all-jobs page, in English: tenant header, rep widget, filters (city, type, price, rooms, status), property cards with rendering, a "Chat with <rep>" button per property that opens the web chat.

### Phase 3 — Dashboard (management system)  ✅ built
The dashboard is where a project is created and run; the prototype is what that produces.
- `/real-estate/dashboard`: overview (leads, viewings, qualification, sources, leads table)
- `/real-estate/projects`: project list (All / Active / Draft / Paused), "New project"
- `/real-estate/projects/new`: 7-step wizard with a live preview of the buyer page: Details (with "Fill from brochure") · Media · Qualification · Rep · Channels · Test · Publish
- `/real-estate/projects/[slug]`: workspace tabs: Overview · Rep (persona, rendered prompt, test console, live preview) · Calendar · Leads · Viewings · Analytics · Channels (link, source builder, QR, intake) · Settings
- `/real-estate/base-prompt`: the single base prompt with placeholders, live preview against any project, reset to default. Marked draft until the agency's own prompt is pasted in.

### Phase 3b — Rep & page design  ✅ built
`/real-estate/rep`: one place to design how a company looks to buyers, because every developer and brokerage must look different.
- Rep: photo upload, name, tone, language
- Project page: structure (Cinematic · Split · Editorial), brand color, dark or light top, headline font, button text, company name
- Properties page (all-properties page): headline and sub-headline, grid or list, card style, filters on or off, rep strip on or off, public link and embed code
- Live preview of the real page (mobile or desktop); changes save automatically
Also built: working pages for Leads, Viewings, Inbox, Media library, Sources and Settings (Google Sheet, WhatsApp, Team).

### Phase 4 — Onboarding  ✅ built
`/real-estate/onboarding`: standalone wizard with a step rail (locked until reached), Back / Next, and a summary. Progress is saved in the browser.
Account · Modules & plan · Lead sources (flow diagram, webhook URL, "Send test lead", Google Sheet, CRM choice) · Brand & rep (logo, color, rep photo and name, live preview) · First project ("Fill from brochure", live preview) · What the rep asks (qualification toggles, draft base prompt) · WhatsApp (connect, opening template, consent attestation) · Viewing calendar · Team · Summary.

### Later
Media library (renderings, photos, floor plans, video) with the agent sending the right asset by intent · Bambi / Shakal / Nadlan2U adapters · reminders and follow-ups · nurture of past leads.

## Rules
- No hardcoded hex outside tokens; use existing `var(--…)` tokens
- Prompts and templates are data, not code
- Every lead stores its source; every conversation captures phone and email
- Business-initiated WhatsApp messages need an approved template and recorded consent
