"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import styles from "./onboarding.module.css";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Toggle } from "@/components/ui/Toggle";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ProjectPreview } from "@/components/real-estate/ProjectPreview";
import { DEFAULT_ONBOARDING, resetOnboarding, useOnboarding, type Onboarding } from "@/lib/real-estate/onboarding";
import { BROCHURE_SAMPLE, QUAL_QUESTIONS, formToProperty } from "@/lib/real-estate/projects-data";
import { DEFAULT_BASE_PROMPT, renderPrompt } from "@/lib/real-estate/base-prompt";
import { downscale, saveTheme, useTheme } from "@/lib/real-estate/theme";
import { REP } from "@/lib/real-estate/data";

const STEPS = ["Account", "Modules & plan", "Lead sources", "Brand & rep", "First project", "What the rep asks", "WhatsApp", "Viewing calendar", "Team"];
const SWATCHES = ["#1f6f8b", "#6a3fb0", "#5f7f3b", "#b4532a", "#9c2f4f", "#1d4ed8", "#0f766e", "#101828"];
const PLANS = [
  { id: "Starter", price: "₪690", note: "1 project · 500 conversations a month" },
  { id: "Growth", price: "₪1,890", note: "10 projects · 3,000 conversations · voice" },
  { id: "Scale", price: "₪4,900", note: "Unlimited projects · 15,000 conversations · priority" },
] as const;
const MODULES: { key: keyof Onboarding["modules"]; title: string; sub: string }[] = [
  { key: "rep", title: "AI sales rep on project pages", sub: "Answers every question, qualifies and books" },
  { key: "voice", title: "Talk to the rep", sub: "Buyers can speak instead of typing" },
  { key: "whatsapp", title: "WhatsApp conversations", sub: "The same rep, on the buyer's phone" },
  { key: "list", title: "All-properties page", sub: "One branded page for every project" },
  { key: "calendar", title: "Viewing calendar", sub: "The rep books the viewing in the chat" },
  { key: "media", title: "Media library", sub: "Renderings, photos and floor plans sent in the chat" },
];
const WEBHOOK = "https://double-r-real-estate.vercel.app/api/leads/<workspace_token>";

type Up = <K extends keyof Onboarding>(key: K, partial: Partial<Onboarding[K]>) => void;

export default function OnboardingPage() {
  const [s, set, hydrated] = useOnboarding();
  const theme = useTheme();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const up: Up = (key, partial) => set((p) => ({ ...p, [key]: { ...(p[key] as object), ...partial } }));
  const go = (n: number) => set((p) => ({ ...p, step: n, furthest: Math.max(p.furthest, n) }));

  const steps = useMemo(() => STEPS.map((label, i) => ({ label, n: i + 1 })).filter((x) => x.n !== 8 || s.modules.calendar), [s.modules.calendar]);
  const seq = steps.map((x) => x.n);
  const pos = seq.indexOf(s.step);
  const showSummary = s.completed;

  const a = s.account;
  const can =
    s.step === 1 ? a.company.trim() && a.name.trim() && a.email.includes("@") && a.password.length >= 8 :
    s.step === 3 ? s.sources.meta || s.sources.google || s.sources.website :
    s.step === 5 ? s.project.name.trim() && s.project.city.trim() : true;

  function next() {
    if (!can) return;
    if (pos === seq.length - 1) { set((p) => ({ ...p, completed: true })); return; }
    go(seq[pos + 1]);
  }
  function back() { if (showSummary) { set((p) => ({ ...p, completed: false })); return; } if (pos > 0) go(seq[pos - 1]); }

  const property = useMemo(() => formToProperty(s.project, "first"), [s.project]);
  const repName = theme.repName;
  const repPhoto = theme.repPhoto ?? REP.photo;

  function testLead() {
    up("sources", { test: "waiting" });
    timer.current = setTimeout(() => up("sources", { test: "ok" }), 1600);
  }
  function connectWa() { up("whatsapp", { connected: true }); }
  function submitTemplate() {
    up("whatsapp", { template: "submitted" });
    timer.current = setTimeout(() => up("whatsapp", { template: "approved" }), 1800);
  }
  async function onLogo(f?: File) { if (f) saveTheme({ ...theme, page: { ...theme.page, logo: await downscale(f, 360, "png") } }); }
  async function onPhoto(f?: File) { if (f) saveTheme({ ...theme, repPhoto: await downscale(f) }); }

  if (!hydrated) return null;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.brand}><span className={styles.mark}>R</span><span>Double R Estate</span></div>
          <Badge tone="brand">Onboarding</Badge>
        </header>

        <div className={styles.body}>
          <aside>
            <ol className={styles.rail}>
              {steps.map(({ label, n }, i) => {
                const locked = n > s.furthest;
                const done = !locked && n < s.furthest && n !== s.step;
                return (
                  <li key={n}>
                    <button type="button" disabled={locked} onClick={() => { set((p) => ({ ...p, completed: false })); go(n); }}
                      className={[styles.item, n === s.step && !showSummary && styles.current, done && styles.done, locked && styles.locked].filter(Boolean).join(" ")}>
                      <span className={styles.circle}>{done ? "✓" : locked ? "🔒" : i + 1}</span>{label}
                    </button>
                  </li>
                );
              })}
            </ol>
            {s.furthest >= 3 && !showSummary && <button type="button" className={styles.link} onClick={() => set((p) => ({ ...p, completed: true }))}>View summary →</button>}
            <button type="button" className={styles.link} onClick={() => resetOnboarding()}>Start over</button>
          </aside>

          <div className={styles.content}>
            {showSummary ? (
              <Summary s={s} onGo={(n) => { set((p) => ({ ...p, completed: false })); go(n); }} />
            ) : (
              <>
                {s.step === 1 && (
                  <>
                    <div><h1 className={styles.title}>Account</h1><p className={styles.sub}>Who&apos;s setting this up, and what to call the workspace.</p></div>
                    <div className={styles.fields}>
                      <Input label="Company name" value={a.company} onChange={(e) => up("account", { company: e.target.value })} placeholder="Skyline Developments" />
                      <Input label="Your full name" value={a.name} onChange={(e) => up("account", { name: e.target.value })} />
                      <Input label="Work email" value={a.email} onChange={(e) => up("account", { email: e.target.value })} placeholder="you@company.com" />
                      <Input label="Phone" value={a.phone} onChange={(e) => up("account", { phone: e.target.value })} placeholder="+972 50-000-0000" />
                      <div className={styles.full}><Input label="Password" type="password" value={a.password} onChange={(e) => up("account", { password: e.target.value })} placeholder="At least 8 characters" /></div>
                    </div>
                    <p className={styles.hint}>We&apos;ll send a verification email. You don&apos;t need to confirm it now. It never blocks setup.</p>
                  </>
                )}

                {s.step === 2 && (
                  <>
                    <div><h1 className={styles.title}>Modules &amp; plan</h1><p className={styles.sub}>Turn on what you need. You can change this any time.</p></div>
                    <div className={styles.stack}>
                      {MODULES.map((m) => (
                        <div key={m.key} className={styles.card}><div className={styles.cardRow}>
                          <div className={styles.rowText}><span className={styles.rowTitle}>{m.title}</span><span className={styles.rowSub}>{m.sub}</span></div>
                          <Toggle checked={s.modules[m.key]} onChange={(e) => up("modules", { [m.key]: e.target.checked })} aria-label={m.title} />
                        </div></div>
                      ))}
                    </div>
                    <div className={styles.plans}>
                      {PLANS.map((p) => (
                        <button key={p.id} type="button" className={[styles.plan, s.plan === p.id && styles.planOn].filter(Boolean).join(" ")} onClick={() => set((x) => ({ ...x, plan: p.id }))}>
                          <strong>{p.id}</strong><span className={styles.price}>{p.price}<small style={{ fontSize: 12, fontWeight: 400 }}> / month</small></span><span className={styles.rowSub}>{p.note}</span>
                        </button>
                      ))}
                    </div>
                    <p className={styles.hint}>Demo: no payment is taken. 14 days free.</p>
                  </>
                )}

                {s.step === 3 && (
                  <>
                    <div><h1 className={styles.title}>Lead sources</h1><p className={styles.sub}>Leads from every source flow into one place, and every lead keeps where it came from.</p></div>
                    <div className={styles.flow} aria-label="How leads flow">
                      <div className={styles.col}>
                        {[["Meta lead forms", s.sources.meta], ["Google lead forms", s.sources.google], ["Website form", s.sources.website], ["CRM", s.sources.crm !== "None"]].map(([t, on]) => (<div key={t as string} className={[styles.node, on && styles.nodeOn].filter(Boolean).join(" ")}>{t as string}</div>))}
                      </div>
                      <span className={styles.arrow}>→</span>
                      <div className={styles.hub}>Double R<small>{repName} messages the lead on WhatsApp</small></div>
                      <span className={styles.arrow}>→</span>
                      <div className={styles.col}>
                        <div className={[styles.node, s.sources.sheet && styles.nodeOn].filter(Boolean).join(" ")}>Google Sheet</div>
                        <div className={styles.node}>Sales team calendar</div>
                        <div className={styles.node}>CRM update</div>
                      </div>
                    </div>
                    <div className={styles.stack}>
                      {([["meta", "Meta lead forms", "Facebook and Instagram ads"], ["google", "Google lead forms", "Search and YouTube ads"], ["website", "Website form", "A form on your own site"]] as const).map(([k, t, sub]) => (
                        <div key={k} className={styles.card}><div className={styles.cardRow}>
                          <div className={styles.rowText}><span className={styles.rowTitle}>{t}</span><span className={styles.rowSub}>{sub}</span></div>
                          <Toggle checked={s.sources[k]} onChange={(e) => up("sources", { [k]: e.target.checked })} aria-label={t} />
                        </div></div>
                      ))}
                    </div>
                    <div className={styles.card}>
                      <span className={styles.rowTitle}>Your lead webhook</span>
                      <div className={styles.code}><span style={{ flex: 1 }}>{WEBHOOK}</span><Button variant="secondary" onClick={() => navigator.clipboard?.writeText(WEBHOOK)}>Copy</Button></div>
                      <p className={styles.hint}>Paste it into Meta, Google, Zapier or your website form. Each lead arrives as: name, phone, project, source and consent.</p>
                      <div className={styles.cardRow}>
                        <div className={styles.rowText}><span className={styles.rowTitle}>Send a test lead</span><span className={styles.rowSub}>{s.sources.test === "ok" ? "Test lead received. Dana would message it now." : s.sources.test === "waiting" ? "Waiting for the lead…" : "Check that everything arrives."}</span></div>
                        {s.sources.test === "ok" ? <Badge tone="success">Received</Badge> : <Button variant="secondary" onClick={testLead} disabled={s.sources.test === "waiting"}>{s.sources.test === "waiting" ? "Sending…" : "Send test lead"}</Button>}
                      </div>
                    </div>
                    <div className={styles.fields}>
                      <Input label="Google Sheet link (optional)" value={s.sources.sheet} onChange={(e) => up("sources", { sheet: e.target.value })} placeholder="https://docs.google.com/spreadsheets/d/…" />
                      <Select label="Your CRM" value={s.sources.crm} onChange={(e) => up("sources", { crm: e.target.value })} options={["None", "Bambi", "Shakal", "Nadlan2U", "Other (via Zapier)"].map((v) => ({ value: v, label: v }))} />
                    </div>
                  </>
                )}

                {s.step === 4 && (
                  <div className={styles.split}>
                    <div className={styles.stack}>
                      <div><h1 className={styles.title}>Brand &amp; rep</h1><p className={styles.sub}>Every company looks different. This is what buyers see.</p></div>
                      <div>
                        <p className={styles.hint}>Company logo</p>
                        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          <span className={styles.logoBox}>{theme.page.logo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={theme.page.logo} alt="Logo" className={styles.logoImg} /> : <span className={styles.hint}>No logo</span>}</span>
                          <label className={styles.upload}>Upload logo<input type="file" accept="image/*" hidden onChange={(e) => onLogo(e.target.files?.[0])} /></label>
                        </div>
                      </div>
                      <div>
                        <p className={styles.hint}>Brand color</p>
                        <div className={styles.swatches}>{SWATCHES.map((c) => (<button key={c} type="button" aria-label={c} className={[styles.swatch, theme.page.accent === c && styles.swatchOn].filter(Boolean).join(" ")} style={{ background: c }} onClick={() => saveTheme({ ...theme, page: { ...theme.page, accent: c } })} />))}</div>
                      </div>
                      <div>
                        <p className={styles.hint}>Your sales rep</p>
                        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {repPhoto ? <img src={repPhoto} alt="" className={styles.avatar} /> : <span className={styles.avatar} />}
                          <label className={styles.upload}>Upload a photo<input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} /></label>
                        </div>
                      </div>
                      <Input label="Rep name" value={repName} onChange={(e) => saveTheme({ ...theme, repName: e.target.value })} />
                      <p className={styles.hint}>Page layout, fonts and the all-properties page are in Rep &amp; page design, after setup.</p>
                    </div>
                    <ProjectPreview p={{ ...property, palette: { ...property.palette, accent: theme.page.accent } }} />
                  </div>
                )}

                {s.step === 5 && (
                  <div className={styles.split}>
                    <div className={styles.stack}>
                      <div><h1 className={styles.title}>First project</h1><p className={styles.sub}>Fill the fields once. The page, the rep and the link are generated from them. No prompt to write.</p></div>
                      <div className={styles.card}><div className={styles.cardRow}>
                        <div className={styles.rowText}><span className={styles.rowTitle}>Have a brochure or price list?</span><span className={styles.rowSub}>Upload it and the fields fill themselves.</span></div>
                        <Button variant="secondary" onClick={() => up("project", BROCHURE_SAMPLE)}>Fill from brochure</Button>
                      </div></div>
                      <div className={styles.fields}>
                        <Input label="Project name" value={s.project.name} onChange={(e) => up("project", { name: e.target.value })} />
                        <Input label="City" value={s.project.city} onChange={(e) => up("project", { city: e.target.value })} />
                        <Input label="Neighborhood" value={s.project.neighborhood} onChange={(e) => up("project", { neighborhood: e.target.value })} />
                        <Input label="Delivery" value={s.project.delivery} onChange={(e) => up("project", { delivery: e.target.value })} placeholder="Q2 2028" />
                        <Input label="Price from (₪)" value={s.project.priceFrom} onChange={(e) => up("project", { priceFrom: e.target.value })} inputMode="numeric" />
                        <Input label="Price to (₪)" value={s.project.priceTo} onChange={(e) => up("project", { priceTo: e.target.value })} inputMode="numeric" />
                        <div className={styles.full}><Input label="Tagline" value={s.project.tagline} onChange={(e) => up("project", { tagline: e.target.value })} /></div>
                        <div className={styles.full}><Textarea label="Description" value={s.project.descr} onChange={(e) => up("project", { descr: e.target.value })} /></div>
                      </div>
                      <label className={styles.drop}><strong>Add renderings and photos</strong><span>JPG or PNG. You can also do this later in the Media library.</span><input type="file" accept="image/*" multiple hidden /></label>
                    </div>
                    <ProjectPreview p={{ ...property, palette: { ...property.palette, accent: theme.page.accent } }} />
                  </div>
                )}

                {s.step === 6 && (
                  <>
                    <div><h1 className={styles.title}>What the rep asks</h1><p className={styles.sub}>The deciding questions come first, in conversation, never as a form.</p></div>
                    <div className={styles.stack}>
                      {QUAL_QUESTIONS.map((q) => (
                        <div key={q.id} className={styles.card}><div className={styles.cardRow}>
                          <div className={styles.rowText}><span className={styles.rowTitle}>{q.label}</span><span className={styles.rowSub}>{q.sub}</span></div>
                          <Toggle checked={q.required ? true : s.qual[q.id]} disabled={q.required} onChange={(e) => up("qual", { [q.id]: e.target.checked })} aria-label={q.label} />
                        </div></div>
                      ))}
                    </div>
                    <div className={styles.card}>
                      <div className={styles.cardRow}><span className={styles.rowTitle}>Base prompt</span><Badge tone="neutral">Draft — review before going live</Badge></div>
                      <p className={styles.hint}>One prompt for every project and rep, filled with your project&apos;s fields. We wrote the draft. Replace it with your own any time in <Link href="/real-estate/base-prompt" style={{ color: "var(--link)" }}>Base prompt</Link>.</p>
                      <div className={styles.promptBox}>{renderPrompt(DEFAULT_BASE_PROMPT, property, { ...REP, name: repName, company: a.company || REP.company }).map((x, i) => (x.v ? <span key={i} className={styles.var}>{x.text}</span> : <span key={i}>{x.text}</span>))}</div>
                    </div>
                  </>
                )}

                {s.step === 7 && (
                  <>
                    <div><h1 className={styles.title}>WhatsApp</h1><p className={styles.sub}>The rep messages leads on WhatsApp, only with consent and an approved template.</p></div>
                    <div className={styles.card}>
                      <div className={styles.cardRow}>
                        <div className={styles.rowText}><span className={styles.rowTitle}>WhatsApp Business number</span><span className={styles.rowSub}>{s.whatsapp.connected ? "+972 3 555 0100 · quality High · 10K messages a day" : "Connect your number through Meta. It takes two minutes."}</span></div>
                        {s.whatsapp.connected ? <Badge tone="success">Connected</Badge> : <Button variant="primary" onClick={connectWa}>Connect with Meta</Button>}
                      </div>
                    </div>
                    <div className={styles.card}>
                      <div className={styles.cardRow}>
                        <div className={styles.rowText}><span className={styles.rowTitle}>Opening message · lead_welcome</span><span className={styles.rowSub}>Hi {"{{1}}"}, you showed interest in {"{{2}}"}. {repName} here. A few quick questions, OK?</span></div>
                        {s.whatsapp.template === "approved" ? <Badge tone="success">Approved</Badge> : s.whatsapp.template === "submitted" ? <Badge tone="neutral">Pending</Badge> : <Button variant="secondary" onClick={submitTemplate} disabled={!s.whatsapp.connected}>Submit to Meta</Button>}
                      </div>
                    </div>
                    <div className={styles.card}>
                      <Toggle label="I confirm every lead we message has opted in, and we keep the proof" checked={s.whatsapp.consent} onChange={(e) => up("whatsapp", { consent: e.target.checked })} />
                      <p className={styles.hint}>This is recorded with your name and the date. A first message to someone who didn&apos;t write to you needs consent and an approved template.</p>
                    </div>
                    {!s.whatsapp.connected && <p className={styles.hint}>You can skip this now and finish it later. Until then the rep works on project pages only.</p>}
                  </>
                )}

                {s.step === 8 && (
                  <>
                    <div><h1 className={styles.title}>Viewing calendar</h1><p className={styles.sub}>The rep books the viewing in the chat, in your sales team&apos;s free time.</p></div>
                    <div className={styles.card}>
                      <div className={styles.cardRow}>
                        <div className={styles.rowText}><span className={styles.rowTitle}>Google Calendar</span><span className={styles.rowSub}>{s.calendar.connected ? "sales@" + (a.company.toLowerCase().replace(/\s+/g, "") || "company") + ".com connected" : "Connect the calendar the sales team uses."}</span></div>
                        {s.calendar.connected ? <Badge tone="success">Connected</Badge> : <Button variant="primary" onClick={() => up("calendar", { connected: true })}>Connect Google Calendar</Button>}
                      </div>
                    </div>
                    <div className={styles.fields}>
                      <Select label="Viewing length" value={s.calendar.length} onChange={(e) => up("calendar", { length: e.target.value })} options={[{ value: "30", label: "30 min" }, { value: "45", label: "45 min" }, { value: "60", label: "60 min" }]} />
                      <Input label="Meeting place" value={s.calendar.place} onChange={(e) => up("calendar", { place: e.target.value })} placeholder="Sales office, 12 Rothschild Blvd" />
                    </div>
                  </>
                )}

                {s.step === 9 && (
                  <>
                    <div><h1 className={styles.title}>Team</h1><p className={styles.sub}>Invite the people who take over the conversations and attend viewings.</p></div>
                    <TeamInvite team={s.team} onChange={(team) => set((p) => ({ ...p, team }))} />
                  </>
                )}

                <div className={styles.actions}>
                  <Button variant="ghost" onClick={back} disabled={pos === 0}>Back</Button>
                  <Button variant="primary" onClick={next} disabled={!can}>{pos === seq.length - 1 ? "Finish" : "Next"}</Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeamInvite({ team, onChange }: { team: string[]; onChange: (t: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const add = () => { const v = ref.current?.value.trim(); if (v && v.includes("@")) { onChange([...team, v]); if (ref.current) ref.current.value = ""; } };
  return (
    <div className={styles.stack}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
        <div style={{ flex: 1 }}><label className={styles.hint} htmlFor="invite">Email</label><input id="invite" ref={ref} placeholder="teammate@company.com" onKeyDown={(e) => e.key === "Enter" && add()} style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)", font: "inherit" }} /></div>
        <Button variant="secondary" onClick={add}>Invite</Button>
      </div>
      {team.length === 0 && <p className={styles.hint}>No one invited yet. You can do this later in Settings.</p>}
      {team.map((m, i) => (<div key={m + i} className={styles.card}><div className={styles.cardRow}><span className={styles.rowTitle}>{m}</span><Badge tone="neutral">Invited</Badge></div></div>))}
    </div>
  );
}

function Summary({ s, onGo }: { s: Onboarding; onGo: (n: number) => void }) {
  const rows: [number, string, boolean, string][] = [
    [1, "Account", !!(s.account.company && s.account.email), s.account.company || "Not set"],
    [2, "Modules & plan", true, `${s.plan} · ${Object.values(s.modules).filter(Boolean).length} modules`],
    [3, "Lead sources", s.sources.meta || s.sources.google || s.sources.website, s.sources.test === "ok" ? "Test lead received" : "Test lead not sent yet"],
    [4, "Brand & rep", true, "Logo, color and rep set"],
    [5, "First project", !!s.project.name, s.project.name || "Not added yet"],
    [6, "What the rep asks", true, "Base prompt is a draft. Review it before going live"],
    [7, "WhatsApp", s.whatsapp.connected && s.whatsapp.consent, s.whatsapp.connected ? (s.whatsapp.consent ? "Connected" : "Consent not confirmed") : "Not connected. The rep works on project pages only"],
    ...(s.modules.calendar ? [[8, "Viewing calendar", s.calendar.connected, s.calendar.connected ? "Connected" : "Not connected"] as [number, string, boolean, string]] : []),
    [9, "Team", s.team.length > 0, s.team.length ? `${s.team.length} invited` : "No one invited yet"],
  ];
  return (
    <>
      <div><h1 className={styles.title}>You&apos;re set up</h1><p className={styles.sub}>Here is where everything stands. Anything unfinished can be completed from the dashboard.</p></div>
      <div className={styles.card}>
        {rows.map(([n, label, ok, note]) => (
          <div key={n} className={styles.summaryRow}>
            <div className={styles.rowText}><span className={styles.rowTitle}>{label}</span><span className={styles.rowSub}>{note}</span></div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Badge tone={ok ? "success" : "neutral"}>{ok ? "Done" : "To do"}</Badge><Button variant="ghost" onClick={() => onGo(n)}>Edit</Button></div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link href="/real-estate/dashboard"><Button variant="primary">Open the dashboard</Button></Link>
        <Link href="/real-estate/project/marina-towers"><Button variant="secondary">Preview a buyer page</Button></Link>
        <Link href="/real-estate/rep"><Button variant="secondary">Design pages</Button></Link>
      </div>
    </>
  );
}

export { DEFAULT_ONBOARDING };
