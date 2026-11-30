// Downloads the models (first run) and verifies one sample answer so the cache is warm.
import { loadModels, verifyAnswer } from './engine.js';

const source =
  "The Eiffel Tower was completed in 1889 and is 330 metres tall. It was designed by Gustave Eiffel's engineering company. It is located in Paris, France.";
const answer =
  'The Eiffel Tower was finished in 1889. It is 500 metres tall. It is painted every seven years. It stands in Paris.';

console.log('Loading models...');
const started = Date.now();
await loadModels();
console.log(`Models ready in ${((Date.now() - started) / 1000).toFixed(1)}s`);

const result = await verifyAnswer(source, answer);
for (const claim of result.claims) {
  console.log(`[${claim.status.padEnd(12)}] ${(claim.confidence * 100).toFixed(0).padStart(3)}%  ${claim.text}`);
  console.log(`               evidence: ${claim.evidence}`);
}
console.log(`Score: ${result.score}/100`, result.counts);
