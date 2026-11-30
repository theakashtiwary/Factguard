import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AutoTokenizer, AutoModelForSequenceClassification, pipeline, env } from '@xenova/transformers';

// Models are cached under server/.models so the app works offline after the first download.
const MODELS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.models');
env.cacheDir = MODELS_DIR;
env.allowRemoteModels = true;

const NLI_MODEL = 'Xenova/nli-deberta-v3-xsmall';
const EMBED_MODEL = 'Xenova/all-MiniLM-L6-v2';
const TOP_K = 3;
const THRESHOLD = 0.5;
const MAX_WORDS = 80; // longest sentence we feed the models; keeps the NLI pair inside MAX_TOKENS
const MAX_TOKENS = 512;
const SPECIAL_TOKENS = 3; // [CLS] premise [SEP] hypothesis [SEP]

export const LIMITS = { source: 20_000, answer: 5_000 };

let modelsPromise = null;
let ready = false;

/** Loads both models once and reuses them for every request. */
export function loadModels() {
  modelsPromise ??= (async () => {
    const [tokenizer, nli, embed] = await Promise.all([
      AutoTokenizer.from_pretrained(NLI_MODEL),
      AutoModelForSequenceClassification.from_pretrained(NLI_MODEL),
      pipeline('feature-extraction', EMBED_MODEL),
    ]);
    ready = true;
    return { tokenizer, nli, embed };
  })().catch((err) => {
    modelsPromise = null; // let the next call retry instead of caching the failure
    throw err;
  });
  return modelsPromise;
}

export function modelsReady() {
  return ready;
}

// Abbreviations whose trailing period should not end a sentence.
const ABBREVIATIONS = ['e.g', 'i.e', 'etc', 'vs', 'dr', 'mr', 'mrs', 'ms', 'prof', 'sr', 'jr', 'st', 'no', 'u.s', 'u.k'];

function endsWithAbbreviation(fragment) {
  const lastWord = fragment.trim().split(/\s+/).pop()?.toLowerCase().replace(/\.$/, '');
  return ABBREVIATIONS.includes(lastWord) || /^[a-z]$/.test(lastWord ?? '');
}

export function splitSentences(text) {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const sentences = [];
  for (const line of lines) {
    const parts = line.split(/(?<=[.!?])\s+/);
    let current = '';
    for (const part of parts) {
      current = current ? `${current} ${part}` : part;
      // Keep joining while the boundary looks like an abbreviation rather than a sentence end.
      if (current.endsWith('.') && endsWithAbbreviation(current)) continue;
      sentences.push(current);
      current = '';
    }
    if (current) sentences.push(current);
  }
  return sentences.flatMap(chunkWords).filter((s) => s.split(' ').length >= 3);
}

/** Splits an over-long sentence (e.g. text without punctuation) into even pieces of at most MAX_WORDS words. */
function chunkWords(sentence) {
  const words = sentence.split(' ');
  const size = Math.ceil(words.length / Math.ceil(words.length / MAX_WORDS));
  const chunks = [];
  for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(' '));
  return chunks;
}

function softmax(values) {
  const max = Math.max(...values);
  const exps = values.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot; // vectors are already L2-normalised
}

async function embedAll(embed, texts) {
  const out = await embed(texts, { pooling: 'mean', normalize: true });
  const [n, dim] = out.dims;
  return Array.from({ length: n }, (_, i) => out.data.subarray(i * dim, (i + 1) * dim));
}

/**
 * Trims the premise so the hypothesis is never cut off: the tokenizer truncates a pair
 * from the end, which would otherwise drop the claim entirely for very long premises.
 */
function fitPremise(tokenizer, premise, hypothesis) {
  const encode = (text, options) => tokenizer(text, { add_special_tokens: false, return_tensor: false, ...options }).input_ids;
  const budget = Math.max(MAX_TOKENS - SPECIAL_TOKENS - encode(hypothesis).length, 1);
  const premiseIds = encode(premise);
  if (premiseIds.length <= budget) return premise;
  return tokenizer.decode(premiseIds.slice(0, budget), { skip_special_tokens: true });
}

async function nliProbs(models, premise, hypothesis) {
  premise = fitPremise(models.tokenizer, premise, hypothesis);
  const inputs = models.tokenizer(premise, { text_pair: hypothesis, truncation: true, max_length: MAX_TOKENS });
  const { logits } = await models.nli(inputs);
  const [contradiction, entailment, neutral] = softmax(Array.from(logits.data));
  return { contradiction, entailment, neutral };
}

function classify(best) {
  if (best.entailment >= THRESHOLD) return { status: 'supported', confidence: best.entailment };
  if (best.contradiction >= THRESHOLD) return { status: 'contradicted', confidence: best.contradiction };
  return { status: 'unsupported', confidence: best.neutral };
}

/** Picks the strongest NLI verdict: entailment wins, then contradiction, then neutral. */
function isBetter(candidate, current) {
  if (!current) return true;
  const rank = (p) => (p.entailment >= THRESHOLD ? 2 : p.contradiction >= THRESHOLD ? 1 : 0);
  const rc = rank(candidate);
  const rr = rank(current);
  if (rc !== rr) return rc > rr;
  const key = ['neutral', 'contradiction', 'entailment'][rc];
  return candidate[key] > current[key];
}

export async function verifyAnswer(source, answer) {
  const models = await loadModels();
  const sourceSentences = splitSentences(source);
  const claimTexts = splitSentences(answer);
  const counts = { supported: 0, contradicted: 0, unsupported: 0 };

  if (!claimTexts.length || !sourceSentences.length) {
    return { claims: [], sourceSentences, score: 0, counts };
  }

  const windows = sourceSentences.map((s, i) => (i + 1 < sourceSentences.length ? `${s} ${sourceSentences[i + 1]}` : s));
  const [claimVecs, sourceVecs] = await Promise.all([embedAll(models.embed, claimTexts), embedAll(models.embed, sourceSentences)]);

  const claims = [];
  for (const [ci, text] of claimTexts.entries()) {
    const candidates = sourceVecs
      .map((vec, index) => ({ index, sim: cosine(claimVecs[ci], vec) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, TOP_K);

    let best = null;
    for (const { index } of candidates) {
      for (const premise of [sourceSentences[index], windows[index]]) {
        const probs = await nliProbs(models, premise, text);
        if (isBetter(probs, best?.probs)) best = { probs, index };
      }
    }

    const { status, confidence } = classify(best.probs);
    counts[status] += 1;
    claims.push({
      text,
      status,
      confidence: Number(confidence.toFixed(4)),
      evidence: sourceSentences[best.index],
      evidenceIndex: best.index,
    });
  }

  const score = Math.round((100 * counts.supported) / claims.length);
  return { claims, sourceSentences, score, counts };
}
