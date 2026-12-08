import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json());

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

  app.post('/api/ai-assist', async (req, res) => {
    try {
      const { prompt, mode } = req.body;
      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY not configured on server.' });
      }

      const response = await ai.models.generateContent({
        model: 'models/gemini-3.5-flash-lite',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are VERITAS 7 (V7-UC-SPEC-001) analytical instrument scientific assistant using models/gemini-3.5-flash-lite with Google Search grounding. The user requests topic analysis and factual lookup for: "${prompt}". Mode: ${mode}.
Provide structured analysis strictly adhering to V7-UC-SPEC-001:
- System Header: Reference System ID V7-UC-SPEC-001. Scope: Experimental protocol and computational architecture design only. Explicitly state: No automated clinical trial, medical administration, or physical fabrication permitted; clinical application requires human clinical physician oversight/execution; proposed experiments are UNEXECUTED / PENDING EXECUTION.
- Use web search grounding facts to ground scientific parameters, SI units, and peer-reviewed telemetry. Never fabricate unverified numbers.
- Three-Layer Categorization: Layer A (telemetry), Layer B (mechanistic hypothesis with W_phys = 0.00), Layer C (monotonic forward-time progression).
- Candidate Intervention / Action & Experiment Setup: Define experimental protocol/test matrix for external researchers or physicians, explicitly marking all proposed experiments as UNEXECUTED / PENDING EXECUTION (A_avail = 0, quarantine_weight = 0.00).
- External Provenance: Attribute protocols exclusively to Zenodo DOIs: 10.5281/zenodo.24506739, 10.5281/zenodo.24521389, 10.5281/zenodo.24553184, 10.5281/zenodo.24676387.`
              }
            ]
          }
        ],
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const candidate = response.candidates?.[0];
      const groundingMetadata = candidate?.groundingMetadata;

      res.json({ 
        result: response.text,
        groundingMetadata: groundingMetadata || null
      });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message || 'AI generation failed' });
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`VERITAS 7 Instrument Server running on http://localhost:${port}`);
  });
}

startServer();
