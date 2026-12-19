import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.APP_PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

interface TranslateTermsBody {
  lines?: unknown;
}

interface TranslatedClauseItem {
  index: number;
  ku: string;
  en: string;
}

const SYSTEM_INSTRUCTION = `You are an expert bilingual legal translator specializing in vehicle rental contracts in the Kurdistan Region of Iraq (Duhok / Zakho / Erbil).

Your task: Translate each Arabic rental contract clause accurately, naturally, and professionally into TWO languages:
1. "ku": Kurdish Badini (کوردی بادینی - Bahdinan dialect written in Kurdish Arabic script using letters ڤ، ێ، ۆ، ژ، گ، ڕ، ڵ، ە).
   - Use authentic Badini legal & car-rental terminology, NOT Sorani-specific vocabulary and NOT broken word-for-word Arabic.
   - Standard Badini terms to follow:
     * المستأجر = کرێگر
     * المركبة / السيارة = ترۆمبێل (or ترۆمبێلێ)
     * المكتب / الشركة = نڤیسینگەهـ / کۆمپانی
     * التأمينات / مبلغ التأمين = بارمتە / کۆژمێ بارمتێ
     * رخصة القيادة = دەستویریا شۆفێریێ
     * الغرامات المرورية = سزایێن هاتوچۆیێ
     * المخالفات = سەرپێچی
     * موافقة خطية مسبقة = ڕەزامەندییا نڤیسکی یا پێشوەخت
     * يلتزم = پابەندە
     * يتحمل = بەرپرسیارە ژ / دگریتە ستۆیێ خۆ
     * يمنع منعاً باتاً = ب تەمامی قەدەغەیە
     * في حال = د حالەتێ ... دا
     * تسليم / إرجاع = ڕادەستکرن / زڤڕاندن
     * الكفيل = کەفیلێ گەرەنتی
2. "en": Formal, crisp, professional legal English suitable for vehicle rental agreements (using "Lessee", "Office" or "Lessor", "Vehicle", "Security Deposit").

Rules:
- Translate each clause cleanly and completely without omitting or adding legal obligations.
- Preserve all numbers, currency symbols/names, percentages, kilometer limits, and dates faithfully.
- If an input clause is already written purely in English, keep "en" as-is and translate it accurately to Badini Kurdish ("ku").
- If an input clause is already written purely in Kurdish, keep "ku" as-is and translate it accurately to English ("en").
- Return a JSON object matching the schema with an entry for every input index.`;

async function callGeminiTranslate(
  ai: GoogleGenAI,
  numberedInput: Array<{ index: number; text: string }>
): Promise<TranslatedClauseItem[]> {
  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: SYSTEM_INSTRUCTION,
    input: `Translate these rental contract clauses into Kurdish Badini ("ku") and English ("en"):\n${JSON.stringify(numberedInput)}`,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          translations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                index: { type: 'integer' },
                ku: { type: 'string' },
                en: { type: 'string' },
              },
              required: ['index', 'ku', 'en'],
            },
          },
        },
        required: ['translations'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Empty translation response from Gemini.');
  }
  const parsed = JSON.parse(rawText) as { translations?: TranslatedClauseItem[] };
  if (!Array.isArray(parsed.translations)) {
    throw new Error('Invalid translation payload format.');
  }
  return parsed.translations;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.post('/api/translate-terms', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as TranslateTermsBody;
      if (!Array.isArray(body.lines) || body.lines.length === 0) {
        res.status(400).json({ error: 'lines array is required.' });
        return;
      }

      const cleanLines = body.lines
        .slice(0, 80)
        .map((item) => (typeof item === 'string' ? item.trim().slice(0, 1000) : ''))
        .filter((s) => s.length > 0);

      if (cleanLines.length === 0) {
        res.status(400).json({ error: 'No valid text lines to translate.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const numberedInput = cleanLines.map((text, index) => ({ index, text }));

      let translations: TranslatedClauseItem[];
      try {
        translations = await callGeminiTranslate(ai, numberedInput);
      } catch (firstErr) {
        // One short retry for transient upstream/network blips
        const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        if (/429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|fetch/i.test(msg)) {
          await new Promise((r) => setTimeout(r, 600));
          translations = await callGeminiTranslate(ai, numberedInput);
        } else {
          throw firstErr;
        }
      }

      res.json({ translations });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation failed.';
      console.error('[/api/translate-terms] Error:', message);
      res.status(502).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}`);
  });
}

void startServer();
