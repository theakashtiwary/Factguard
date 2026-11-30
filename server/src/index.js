import express from 'express';
import cors from 'cors';
import checkRoutes from './routes/checks.js';
import statsRoutes from './routes/stats.js';
import { errorHandler } from './middleware/errors.js';
import { loadModels, modelsReady } from './verify/engine.js';

const PORT = 5000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, modelsReady: modelsReady() }));
app.use('/api/checks', checkRoutes);
app.use('/api/stats', statsRoutes);
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

app.listen(PORT, () => console.log(`FactGuard API listening on http://localhost:${PORT}`));

loadModels()
  .then(() => console.log('models ready'))
  .catch((err) => console.error('Failed to load models:', err));
