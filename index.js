import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import {
  SYSTEM_PROMPT,
  buildRefineUserMessage,
  buildGenerateMoreUserMessage,
} from './prompts.js';

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const PORT = process.env.PORT || 8787;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';
const APP_TOKEN = process.env.APP_TOKEN || '';
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 20);

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn('[warn] ANTHROPIC_API_KEY 가 없습니다. .env 를 확인하세요.');
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const usage = new Map();

function dayKey() {
  return new Date().toISOString().slice(0, 10);
}

function clientId(req) {
  return req.header('x-device-id') || req.ip || 'unknown';
}

function checkLimit(id) {
  const key = `${dayKey()}:${id}`;
  const n = usage.get(key) || 0;
  if (n >= DAILY_LIMIT) return { ok: false, used: n };
  usage.set(key, n + 1);
  return { ok: true, used: n + 1 };
}

function authOk(req) {
  if (!APP_TOKEN) return true;
  const h = req.header('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : h;
  return token === APP_TOKEN;
}

function extractJson(text) {
  let t = text.trim();
  t = t.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(t);
  } catch {
    const m = t.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('모델 응답이 JSON이 아닙니다');
  }
}

async function callSonnet(userMessage) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY 미설정');
  }

  const msg = await anthropic.messages.create({
  model: MODEL,
  max_tokens: 2048,
  system: SYSTEM_PROMPT,
  messages: [{ role: 'user', content: userMessage }],
});

  const text = msg.content
    .filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('\n');

  const data = extractJson(text);
  if (!Array.isArray(data.questions)) {
    throw new Error('questions 배열이 없습니다');
  }
  return data;
}

app.get('/', (_, res) => {
  res.json({
    service: 'workplace-conversation-ai',
    provider: 'claude-sonnet',
    status: 'ok',
    model: MODEL,
  });
});

app.get('/health', (_, res) => {
  res.json({
    ok: true,
    provider: 'claude-sonnet',
    model: MODEL,
    hasKey: Boolean(process.env.ANTHROPIC_API_KEY),
  });
});

app.post('/ai/refine', async (req, res) => {
  try {
    if (!authOk(req)) return res.status(401).json({ error: 'unauthorized' });
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({
        error: 'no_api_key',
        message: '서버에 ANTHROPIC_API_KEY가 없습니다. .env를 확인하세요.',
      });
    }
    const lim = checkLimit(clientId(req));
    if (!lim.ok) {
      return res.status(429).json({
        error: 'daily_limit',
        message: `하루 사용 한도(${DAILY_LIMIT})를 초과했습니다. 템플릿 결과를 이용해 주세요.`,
        used: lim.used,
      });
    }

    const { context = {}, questions = [] } = req.body || {};
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'questions required' });
    }

    const data = await callSonnet(buildRefineUserMessage(context, questions));
    res.json(data);
  } catch (e) {
    console.error('[refine]', e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post('/ai/generate-more', async (req, res) => {
  try {
    if (!authOk(req)) return res.status(401).json({ error: 'unauthorized' });
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({
        error: 'no_api_key',
        message: '서버에 ANTHROPIC_API_KEY가 없습니다.',
      });
    }
    const lim = checkLimit(clientId(req));
    if (!lim.ok) {
      return res.status(429).json({
        error: 'daily_limit',
        message: `하루 사용 한도(${DAILY_LIMIT})를 초과했습니다. 템플릿 결과를 이용해 주세요.`,
        used: lim.used,
      });
    }

    const {
      context = {},
      existingQuestions = [],
      count = 4,
    } = req.body || {};

    const data = await callSonnet(
      buildGenerateMoreUserMessage(context, existingQuestions, count)
    );
    res.json(data);
  } catch (e) {
    console.error('[generate-more]', e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI proxy (Claude Sonnet) on 0.0.0.0:${PORT}`);
  console.log(`Model: ${MODEL}`);
});
