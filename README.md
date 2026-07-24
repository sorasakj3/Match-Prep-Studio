# Match Prep Studio

An analyst-facing application that turns model outputs into a constrained pre-match review workflow.

The key product decision is explicit: **rank evidence and frame a coaching question; do not turn a prototype model into a tactical prescription.**

## Stack

- Dependency-free Node 22 TypeScript HTTP server
- Responsive, accessible HTML/CSS/JavaScript interface
- Python ETL
- SQLite data contract and analyst view
- Derived outputs from the xG and pressing projects
- Native Node tests

## Run

First generate the adjacent xG and pressing artifacts. Then:

```bash
npm run build:data
npm test
npm run dev
```

Open [http://localhost:4175](http://localhost:4175).

## Product choices

- The opening screen answers “what deserves review?” rather than showing every metric.
- The heatmap is paired with volume and post-regain shot rates so a vivid colour cannot hide a tiny sample.
- The priority zone becomes a question to take to video.
- Methodology is one click away and states the weak-label contract.
- The API serves bounded, precomputed data rather than executing arbitrary analyst SQL from the browser.

## Architecture

```text
StatsBomb event JSON
       │
       ├── xG grouped predictions ───────┐
       └── pressure sequence model ──┐   │
                                     ▼   ▼
                              Python ETL + SQLite
                                     │
                           bounded JSON API payloads
                                     │
                          TypeScript server + web UI
```

## Production next steps

Add authenticated analyst workspaces, provider-backed event links, saved clip queues, role-based access, schema validation, structured logging, and deployment telemetry. Validate interaction design with analysts before adding more model panels.

