export const STATUS = {
  supported: { label: 'Supported', icon: '✓', color: '#16a34a', bg: '#dcfce7' },
  contradicted: { label: 'Contradicted', icon: '✕', color: '#dc2626', bg: '#fee2e2' },
  unsupported: { label: 'Unsupported', icon: '?', color: '#d97706', bg: '#fef3c7' },
};

export const STATUS_ORDER = ['supported', 'contradicted', 'unsupported'];

export const PROMPT_TYPES = [
  'summarization',
  'question-answering',
  'extraction',
  'rewriting',
  'code',
  'creative',
  'other',
];

export const MODEL_SUGGESTIONS = ['GPT-4o', 'GPT-4', 'Claude 3.5 Sonnet', 'Gemini 1.5', 'Llama 3', 'Mistral', 'Other'];

export const SOURCE_MAX = 20000;
export const ANSWER_MAX = 5000;

/** Groundedness score -> the status colour it most resembles. */
export function scoreStatus(score) {
  if (score >= 80) return 'supported';
  if (score >= 50) return 'unsupported';
  return 'contradicted';
}

export const percent = (value) => `${Math.round(value)}%`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Rough client-side claim count, used only for the "Verifying N claims..." label. */
export function estimateClaims(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => s.trim().split(/\s+/).length >= 3).length;
}
