# BhoomiSetu – From Pahani to Paisa

**A voice-first agentic AI that turns unclear land records into one clear case, ready to sell, inherit or borrow against.**

Tech4Bharat 2026 (GAVS Hackathon) · Theme 1: Real Estate and Land · Problem 1.2: *Land records are too unclear to sell, inherit or borrow against* · Agentic AI
Team **Outliers**, DSATM Bengaluru

**Live demo:** https://suhanikoul20-gif.github.io/bhoomisetu/ → press **▶ Play demo**

![The agent re-plans while it works](docs/screenshots/1-agent-replans.png)

---

## The problem

For most rural families, land is the biggest asset they have, and they still can't use it. The Pahani still shows a parent who died years ago, the land was never partitioned, names are spelled differently across records, and nobody can say what the land is worth. The village accountant, the taluk office, the document writer and the lawyer each hold one piece of the picture. Banks lend against crops or gold instead, so families go to moneylenders, and family disagreements turn into disputes that last for years.

An [LBSNAA study](https://www.lbsnaa.gov.in/storage/uploads/pdf_data/1740657013_LDR.pdf) puts this at more than 28 million rural households that own land without secure title or a proper entry in the records.

## What BhoomiSetu does

The farmer speaks one sentence in Kannada, Hindi or English on a basic phone. BhoomiSetu's agent then works the whole case:

1. **Understands the goal:** sell, inherit or borrow.
2. **Gathers the scattered records:** Pahani (RTC), mutation register, encumbrance certificate, survey sketch, death records and the family tree.
3. **Finds what is wrong:** a deceased owner still on record, a name spelled two ways, area that doesn't match the survey sketch, an active loan, joint land never partitioned, or a co-heir who objects.
4. **Re-plans to fix it:** it reaches co-heirs (even those who left the village), drafts the right applications, books an assisted visit at a JanAI Café, and tracks the case for weeks.
5. **Recovers when things go wrong:** if an office returns an application, the agent works out what is missing, gets it and re-submits.
6. **Values the land cautiously:** a range with a confidence level, never a single number, and always leaning low.
7. **Builds a Land Trust Report:** a lender-ready file, a buyer title summary or a succession file, shared only after the owner and every co-heir agree.

**BhoomiSetu prepares the case. Ownership decisions stay with revenue authorities and courts.**

## Try it in 60 seconds

Open the live demo and press **▶ Play demo**. It runs a whole case by itself: it speaks, approves each human gate and skips simulated waiting time. You can also tap the mic and speak, or tap a suggestion.

| Family | What it shows |
|---|---|
| **Ramappa**, Hosahalli (Gubbi) | Late father still on the Pahani, name misspelled, area mismatch, brother in Bengaluru. The agent combines two fixes into one application, recovers when the taluk office returns it, and ends with a lender-ready file. **₹18.6–22.5 lakh, medium confidence, ₹4.8 lakh unlocked.** |
| **Lakshmamma**, Kalenahalli (Maddur) | Clean records. A 7-step fast path to a lender file with **high confidence**. |
| **Shivanna**, Halekote (Hiriyur) | Wants to sell, but his brother objects, there is an active PACS loan and few sales nearby. The agent **does not take sides**: it refers the family to free DLSA mediation, adds the loan closure to their to-do list, gives a **low-confidence** range and **refuses to share** a file that isn't ready. |

Switch the **Language** to ಕನ್ನಡ, हिंदी or English; English subtitles appear under every reply. Then open the **Lender view** to see exactly what a bank receives.

You can also link straight to a case: `?case=shivanna&lang=hi&autoplay=1` (other options: `view=lender`, `tab=value`).

## Screenshots

| | |
|---|---|
| ![Value range](docs/screenshots/2-value-range.png) **A range, never a guess.** Today's value vs value with clean records, and the lender-safe value. | ![Dispute](docs/screenshots/3-dispute-blocked.png) **Disputes are flagged, not decided.** Mediation, survey and loan closure, each with its evidence. |
| ![Pahani updated](docs/screenshots/5-pahani-updated.png) **Records change as the case moves.** After the succession mutation, the Pahani shows the heirs. | ![Lender view](docs/screenshots/4-lender-view.png) **What the lender sees,** only after every heir approves. |

<img src="docs/screenshots/6-mobile-hindi.png" width="260" alt="BhoomiSetu on a phone, in Hindi">

## How the agent works

```mermaid
flowchart LR
  A[Farmer speaks<br/>kn / hi / en] --> B[Understand goal<br/>rules, Lyzr if unsure]
  B --> C[Plan steps]
  C --> D{Next step}
  D -->|tool call| E[Records, rules,<br/>forms, valuation]
  D -->|human gate| H[Owner or all heirs<br/>approve or decline]
  E --> F[Observe result]
  H --> F
  F -->|issue found, office returned it,<br/>heir objects| G[Re-plan:<br/>insert new steps]
  G --> D
  F --> D
  D -->|done| R[Land Trust Report<br/>+ consent ledger]
```

- **Plan → act → observe → re-plan.** The plan panel shows the steps live. New steps slide in, marked "re-planned", when the agent learns something.
- **Tools:** `karnataka.bhoomi.getRTC`, `getMutations`, `kaveri.getEC`, `survey.getSketch`, `civil.deaths.lookup`, `family.buildTree`, `rules.detectIssues`, `heirs.reach`, `forms.draft`, `revenue.submit`, `janai.bookVisit`, `valuation.estimate`, `report.build`, `share.grant`. Each call and its result appears in the trace.
- **Human gates:** reading records, contacting relatives, submitting applications, booking visits and sharing data each wait for a person. Declining is always respected: say no to reading records, and nothing is read.
- **Case memory:** the case spans weeks on a simulated clock (Ramappa's runs to day 46). The Timeline tab is the agent's memory: what happened, when, and who approved it.
- **Failure recovery:** when the taluk office returns the succession application because the family tree certificate is missing, the agent inserts two steps (get the certificate via a JanAI Café, then re-submit) and carries on.

## Architecture

```mermaid
flowchart TB
  subgraph Phone["Farmer's phone / JanAI Café"]
    V[Voice in: Web Speech kn-IN, hi-IN, en-IN] --> UI[BhoomiSetu web app]
    UI --> S[Voice out where the device has the voice]
  end
  UI --> AG[Agent loop<br/>src/agent.js]
  AG --> RU[Record checks<br/>src/rules.js]
  AG --> VA[Valuation<br/>src/valuation.js]
  AG --> RP[Land Trust Report<br/>src/report.js]
  AG --> AD[State adapter: Karnataka<br/>Bhoomi, Kaveri, survey - MOCK in prototype]
  AG -. optional .-> BR[Bridge: FastAPI<br/>backend/main.py]
  BR --> LY[Lyzr agent<br/>v3 inference API]
  RP --> LV[Lender view<br/>read-only, revocable]
```

The app is plain HTML, CSS and JavaScript with no build step, so it runs on GitHub Pages, opens offline, and works on low-end phones. The optional bridge keeps the Lyzr API key on the server.

## How the valuation works

Rural land has few comparable sales, so one number would be dishonest. `src/valuation.js`:

- adjusts each nearby registered sale for **irrigation** (canal 1.25, borewell 1.10, rainfed 1.00), **road access** (−3% per km) and **time** (+5% a year), and weights it by distance, age and similarity;
- blends the weighted median with the **government guidance value** (× an assumed market ratio, set per district) and a **farm-income check**;
- widens the range when sales are **few or scattered**, and caps the upside below the downside, because **overestimates hurt borrowers**;
- reports **High / Medium / Low confidence** from the number and spread of sales;
- shows **today's value** with unclear records next to the value with clean records, so the family and lender see what fixing the records is worth;
- uses the **smaller area** when the Pahani and survey sketch disagree, until a re-survey;
- deducts **outstanding loans** found in the encumbrance certificate.

Every reason appears on screen and in the report.

## How it maps to the problem statement

| The brief says | BhoomiSetu |
|---|---|
| Ownership, inheritance, mutation and boundary records are hard to understand | Reads all of them, explains each problem in the farmer's language, with evidence |
| Families whose land passed down without partition; a parent who died years ago is still on record | Detects deceased owners (with fuzzy name matching), unpartitioned land and pending mutations |
| Village accountant, taluk office, document writer and lawyer each hold one piece | One case file and one consent ledger; document writers and advocates join as assisted partners |
| Co-heirs, including those who left the village | Reaches them by voice call or WhatsApp in their language, and records consent or objection |
| Few comparable transactions; valuations must avoid overestimates | Range plus confidence, conservative skew, wider range when data is thin |
| Record systems vary by region | State adapter layer; Karnataka first |
| Ownership decisions stay with revenue authorities and courts | The agent prepares and refers; it never decides. Disputes go to free DLSA mediation |
| Every valuation carries a stated range and confidence | Always, in the chat, the Value tab and the report |

The shared conditions are covered too: voice-first and vernacular, works on entry-level phones, an assisted JanAI Café path, explicit consent with minimal data, and mock integrations that are clearly labelled.

## What is real and what is mocked

| Real in this prototype | Mocked or synthetic |
|---|---|
| Agent loop, planning, re-planning, human gates, case memory | Government systems (Bhoomi, Kaveri, survey, civil registration): mock adapters with the same record shapes |
| Rule engine for record problems | All families, records and sales are **synthetic** |
| Valuation model with range and confidence | Office responses and timings are simulated |
| Land Trust Report, consent ledger, lender view | Calls to co-heirs and OTP consent are simulated |
| Voice input (Chrome and Edge), Kannada/Hindi/English replies | |
| Optional Lyzr agent via the FastAPI bridge | |

## Run it locally

No build step and no dependencies for the app:

```bash
python3 -m http.server 8000     # or: npm start
# open http://localhost:8000
```

Tests (agent flows, record checks, valuation), using Node 18 or later:

```bash
npm test
```

Single-file version (everything inlined, opens offline): `npm run build:single` → `dist/bhoomisetu.html`.

Optional Lyzr agent: see [docs/LYZR_AGENT.md](docs/LYZR_AGENT.md).

**Deploy:** in GitHub go to **Settings → Pages → Deploy from a branch → main / (root)**. The app is static.

## Project structure

```
index.html            app shell
assets/styles.css     look and feel
src/core.js           helpers (formatting, acres-guntas, name matching, safe storage)
src/data.js           synthetic records for three families (Karnataka record shapes)
src/i18n.js           what the agent says, in Kannada, Hindi and English
src/rules.js          record checks + fix-it knowledge base
src/valuation.js      cautious valuation: range + confidence
src/agent.js          the agent: plan → act → observe → re-plan, human gates, memory
src/report.js         Land Trust Report
src/voice.js          Web Speech voice in/out
src/lyzr.js           optional Lyzr brain (via the bridge)
src/ui.js, main.js    interface
backend/main.py       FastAPI bridge to Lyzr (keeps the key server-side)
tests/                node:test suites
docs/                 Lyzr setup, demo script, screenshots
```

## Roadmap

1. **Field validation:** interviews with farming families, village accountants, document writers and bank branch officers, using the six questions from the brief.
2. **Real adapters:** read-only Bhoomi, Kaveri and survey integrations, starting with public RTC lookup.
3. **Pilot:** one taluk, one cooperative bank and the nearby JanAI Cafés.
4. **More states:** new adapters behind the same agent.

## Team Outliers · DSATM, Bengaluru

**Suhani Koul · Kounsar Abbass Dar · Shifa**

Built for Tech4Bharat 2026 at the Global Accelerator Vision Summit.

The Kannada and Hindi lines should be checked by native speakers before any pilot. The procedural guidance is indicative for Karnataka; confirm it with the taluk office. All data in this repository is synthetic.

MIT License.
