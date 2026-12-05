# SocraticStep

An AI Learning Companion for B.Tech Computer Science students built for the **"Teach, Don't Tell"** challenge.

## Project Description (<= 150 Words)

SocraticStep is a multi-tab, multi-theme AI learning companion for B.Tech Computer Science students built for the "Teach, Don't Tell" challenge. Instead of revealing answers prematurely, it guides learners through Binary Search on a pinned sorted array (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) using Socratic questioning, an interactive 3D array stage, and a deterministic application-enforced state machine. Every run enforces a 3-turn cap, a 2-hint ceiling, and a Turn 1-only neutral clarification that caps remaining hints at one, while blank, off-topic, and prompt-injection inputs consume turns without awarding hints. All Gemini 4 Hydrogen (`gemini-4-hydrogen`) requests execute server-side through `/api/tutor` with `<learner_input>` delimiters, structured JSON schema validation, automatic `gemini-3.8-flash` failover, and a deterministic fallback evaluator. Includes `Positivus 3D`, `Obsidian 3D`, and `Warm Study` themes, a 3D Visual Lab, a Web Worker Code Lab, and Run History.

---

## Architecture & Tabs

- **5 Purposeful Tabs:**
  1. **Tutor Studio:** Asymmetric `8/4` split with Pinned 3D Array Stage, Socratic chat stream, Quick Notation + `EN / HI` + Viva Voice smart composer, sticky live guardrail telemetry, 5-checkpoint progress, and deterministic Understanding Summary.
  2. **3D Visual Lab:** Full-width interactive 3D perspective sliders (`Rotate X`, `Rotate Y`, `Depth Elevation`), `mid = floor((low + high) / 2)` formula sandbox on generic index blocks, and post-run Target `31` 3D step replay.
  3. **Concept Card:** 4-card Bento overview (`Learning Objective`, `O(log n)`, `O(1)`, prerequisites) + expandable `01`–`04` Concept Card sections.
  4. **Code Lab:** 50/50 split IDE + isolated Web Worker (`1000ms` timeout, shadowed `fetch`/`XMLHttpRequest`/`importScripts`/`localStorage`) running 6 official Binary Search test cases.
  5. **Run History:** Anonymous `localStorage` KPI dashboard + expandable full transcripts.
- **3 CSS Variable Themes (`data-theme`):** `Positivus 3D` (default), `Obsidian 3D`, and `Warm Study`, persisted in `localStorage`.

## Local & Vercel Deployment Setup

### Local Setup

```bash
cp .env.example .env
# Set GEMINI_API_KEY in .env (optional; omitting it runs Fallback Evaluator Active mode)
npm install
npm run dev
```

### Vercel Deployment

1. Import the repository into Vercel (Vite preset).
2. Configure `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-4-hydrogen` in **Project Settings -> Environment Variables**.
3. Deploy—`/api/tutor.js` runs as a Vercel serverless function alongside the Vite build.

## Server-Side API Key Security & Gemini 4 Cascade

- Browser code never accesses `GEMINI_API_KEY` and never uses any `VITE_` key prefix.
- `POST /api/tutor` (`api/tutor.js` and `vite.config.js` middleware) wraps learner text in `<learner_input>` delimiters and validates every output via `enforceTutorGuardrails(state, aiResult)`.
- Calls `gemini-4-hydrogen` via `x-goog-api-key` with `temperature: 0.2`, `thinkingConfig: { thinkingLevel: "medium" }`, `maxOutputTokens: 8192`, and strict `responseSchema`. Automatically fails over to `gemini-3.8-flash` on HTTP `429`/`503`, and falls back to `deterministicEvaluator.js` (`fallbackUsed: true, modelUsed: "fallback"`) if key is missing or both calls fail.

## State Machine Table

| Input / Condition | Turn Increment | Hint Increment | Action / Outcome |
| --- | :---: | :---: | --- |
| Complete 5-checkpoint trace (`hintCount === 0`) | +1 | +0 | `Demonstrated Understanding` |
| Complete 5-checkpoint trace (`hintCount >= 1`) | +1 | +0 | `Developing` |
| Turn 1 missing details (zero clues) | +1 | +0 | `clarify` (caps max hints at **1**) |
| Partial / incorrect (Turns 1–2) | +1 | +1 | Progressive `hint_1` / `hint_2` |
| Unsuccessful Turn 3 | +1 | +0 | `Getting Started` + worked solution |
| Empty, off-topic, or prompt injection | +1 | +0 | `redirect` (never reveals solution) |
| `Show Solution` button or plain request | +1 | +0 | `Getting Started` + worked solution |

## Running Tests & Build

```bash
npm test
npm run build
```

## Known Limitations

- **Viva Voice Input:** Relies on native `SpeechRecognition` / `webkitSpeechRecognition`; unsupported browsers automatically hide the microphone button.
- **Local Persistence:** Completed runs and theme choice are stored locally in browser `localStorage` with zero personal data.
- **Single Topic Scope:** Grounded strictly in Binary Search (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`).
