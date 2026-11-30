import { Router } from 'express';
import { store } from '../store.js';

const router = Router();

const round1 = (n) => Math.round(n * 10) / 10;
const pct = (part, total) => (total ? round1((100 * part) / total) : 0);
const average = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0);

/** Summarises a list of checks: how many, average score, share of hallucinated claims. */
function summarise(checks) {
  const supported = checks.reduce((n, c) => n + c.counts.supported, 0);
  const hallucinated = checks.reduce((n, c) => n + c.counts.contradicted + c.counts.unsupported, 0);
  return {
    checks: checks.length,
    avgScore: round1(average(checks.map((c) => c.score))),
    totalClaims: supported + hallucinated,
    hallucinationRate: pct(hallucinated, supported + hallucinated),
  };
}

/** Groups checks by a field and summarises each group, worst hallucination rate first. */
function groupBy(checks, field) {
  const groups = new Map();
  for (const check of checks) {
    const key = check[field];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(check);
  }
  return [...groups]
    .map(([key, items]) => ({ [field]: key, ...summarise(items) }))
    .sort((a, b) => b.hallucinationRate - a.hallucinationRate);
}

// GET /api/stats - which models and prompt types hallucinate most, and score over time
router.get('/', (req, res) => {
  const checks = store.list();
  const overall = summarise(checks);
  const overTime = groupBy(
    checks.map((c) => ({ ...c, date: c.createdAt.slice(0, 10) })),
    'date',
  )
    .map(({ date, checks: count, avgScore }) => ({ date, checks: count, avgScore }))
    .sort((a, b) => a.date.localeCompare(b.date));

  res.json({
    totalChecks: overall.checks,
    totalClaims: overall.totalClaims,
    avgScore: overall.avgScore,
    hallucinationRate: overall.hallucinationRate,
    byModel: groupBy(checks, 'model'),
    byPromptType: groupBy(checks, 'promptType'),
    overTime,
  });
});

export default router;
