import { Router } from 'express';
import { PROMPT_TYPES } from '../constants.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { store } from '../store.js';
import { loadModels, verifyAnswer, LIMITS } from '../verify/engine.js';

const router = Router();

const MIN_WORDS = 3;
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;

// First 60 characters of the answer with list markers and line breaks removed.
function defaultTitle(answer) {
  return answer
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, '').trim())
    .filter(Boolean)
    .join(' ')
    .slice(0, 60);
}

function readCheckInput(body) {
  const source = String(body.source || '').trim();
  const answer = String(body.answer || '').trim();
  const model = String(body.model || '').trim();
  const promptType = String(body.promptType || '').trim();
  const title = String(body.title || '').trim() || defaultTitle(answer);

  if (wordCount(source) < MIN_WORDS) throw new HttpError(400, 'Source document is too short');
  if (wordCount(answer) < MIN_WORDS) throw new HttpError(400, 'AI answer is too short');
  if (source.length > LIMITS.source) throw new HttpError(400, `Source must be at most ${LIMITS.source} characters`);
  if (answer.length > LIMITS.answer) throw new HttpError(400, `Answer must be at most ${LIMITS.answer} characters`);
  if (!model) throw new HttpError(400, 'Model is required');
  if (!PROMPT_TYPES.includes(promptType)) {
    throw new HttpError(400, `promptType must be one of: ${PROMPT_TYPES.join(', ')}`);
  }
  return { title, source, answer, model, promptType };
}

// POST /api/checks - verify an answer against its source and save the result
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = readCheckInput(req.body);
    await loadModels().catch((err) => {
      console.error('Failed to load models:', err);
      throw new HttpError(503, 'Verification models are unavailable, please try again shortly');
    });
    const result = await verifyAnswer(input.source, input.answer);
    if (!result.claims.length) throw new HttpError(400, 'No verifiable claims found in the answer');
    res.status(201).json(store.add({ ...input, ...result }));
  }),
);

// GET /api/checks - list (newest first) without the heavy text fields
router.get('/', (req, res) => {
  const items = store.list().map(({ source, answer, sourceSentences, claims, ...rest }) => ({
    ...rest,
    claimCount: claims.length,
  }));
  res.json(items);
});

// GET /api/checks/:id - one full check
router.get('/:id', (req, res) => {
  const check = store.get(req.params.id);
  if (!check) throw new HttpError(404, 'Check not found');
  res.json(check);
});

// DELETE /api/checks/:id
router.delete('/:id', (req, res) => {
  if (!store.remove(req.params.id)) throw new HttpError(404, 'Check not found');
  res.status(204).end();
});

export default router;
