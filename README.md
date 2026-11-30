# FactGuard - LLM Hallucination Detector

FactGuard checks whether an AI-generated answer is actually grounded in the source document it was supposed to be based on. Paste the source, paste the answer, and FactGuard breaks the answer into individual claims, verifies each one against the source and highlights it as **supported**, **contradicted** or **unsupported**, with the matching source sentence as evidence and a 0-100 groundedness score for the whole answer.

Every check is saved locally, so the **Trends** page shows which models and prompt types hallucinate most over time.

Everything runs on your machine: no LLM API, no API keys, no database server. Verification uses two small transformer models executed inside Node via [transformers.js](https://github.com/xenova/transformers.js); checks are stored in a JSON file.

## How it works

```
answer  --split-->  claims  --embed-->  top-3 similar source sentences  --NLI-->  supported / contradicted / unsupported
```

1. **Claim extraction** - the answer is split into sentences (markdown bullets and numbering stripped, common abbreviations handled). Each sentence is one claim.
2. **Evidence retrieval** - claims and source sentences are embedded with `all-MiniLM-L6-v2`; for each claim the three most similar source sentences are selected by cosine similarity.
3. **Natural language inference** - each candidate (alone and joined with its following sentence for context) is run through the `nli-deberta-v3-xsmall` cross-encoder as the premise, with the claim as the hypothesis. The best result decides the verdict:
   - entailment >= 0.5 -> **supported**
   - contradiction >= 0.5 -> **contradicted**
   - otherwise -> **unsupported**
4. **Scoring** - groundedness = supported claims / total claims. Hallucination rate = (contradicted + unsupported) / total claims.

## Setup

Requirements: Node 20+ and npm. Nothing else.

```bash
# backend
cd server
npm install
npm run warmup      # downloads the models (~115 MB, first run only) and verifies a sample answer
npm run dev         # http://localhost:5000

# frontend (new terminal)
cd client
npm install
npm run dev         # http://localhost:5173
```

On Windows, `start.bat` opens both dev servers in separate windows.

The first run downloads the two models into `server/.models`; after that the app works fully offline. Checks are saved to `server/data/checks.json`.

## Project structure

```
server/src
  index.js            Express app, routes, model warm-up
  store.js            JSON-file storage (list / get / add / remove)
  routes/checks.js    POST, GET, DELETE /api/checks
  routes/stats.js     GET /api/stats (hallucination rate by model and prompt type)
  verify/engine.js    sentence splitting, embeddings, NLI, scoring
client/src
  App.jsx             single-page app; a `view` state switches between screens
  pages/              NewCheck, History, CheckDetail, Trends
  components/         ClaimsPane, SourcePane, EvidenceCard, ScoreRing, Legend, Navbar
```

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | `{ ok, modelsReady }` |
| POST | `/api/checks` | `{ title?, source, answer, model, promptType }` -> verified check |
| GET | `/api/checks` | All checks, newest first (summary fields only) |
| GET | `/api/checks/:id` | Full check with claims, evidence and source sentences |
| DELETE | `/api/checks/:id` | Delete a check |
| GET | `/api/stats` | Totals, hallucination rate by model / prompt type, groundedness over time |

Example check response (trimmed):

```json
{
  "score": 50,
  "counts": { "supported": 2, "contradicted": 1, "unsupported": 1 },
  "claims": [
    { "text": "It is 500 metres tall.", "status": "contradicted", "confidence": 0.9959,
      "evidence": "The Eiffel Tower was completed in 1889 and is 330 metres tall.", "evidenceIndex": 0 }
  ]
}
```

## Tech stack

- **Frontend** - React 18, Vite, Recharts, plain CSS
- **Backend** - Node.js (ESM), Express 4, JSON-file storage, CORS
- **Verification** - `@xenova/transformers` running `Xenova/nli-deberta-v3-xsmall` (NLI) and `Xenova/all-MiniLM-L6-v2` (embeddings) on CPU
