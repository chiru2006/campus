import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  analyzeMessageWithGemini,
  extractTextFromImageWithGemini,
} from './src/gemini.js';
import { readWallPosts } from './src/wallStore.js';
import {
  MAX_STORY_LENGTH,
  STORY_SCAM_TYPES,
  addStory,
  isValidStoryScamType,
  readVisibleStories,
  reportStory,
} from './src/storyStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const FIXED_SCAM_TYPES = [
  { type: 'KYC update', exampleUrl: '/examples#example-1' },
  { type: 'Bill payment', exampleUrl: '/examples#example-2' },
  { type: 'Parcel fee', exampleUrl: '/examples#example-3' },
  { type: 'Fake job', exampleUrl: '/examples#example-4' },
  { type: 'UPI collect request', exampleUrl: '/examples#example-5' },
  { type: 'Prize or refund', exampleUrl: '/examples#example-6' },
  { type: 'Impersonation', exampleUrl: '/examples#example-6' },
  { type: 'Other', exampleUrl: '/examples' },
];

// Ephemeral in-memory store: records ONLY { type, date } for High results. Resets on restart.
const trendCounts = new Map(
  FIXED_SCAM_TYPES.map((item) => [
    item.type,
    { type: item.type, count: 0, lastDate: null, exampleUrl: item.exampleUrl },
  ])
);

function normalizeScamType(rawType) {
  if (typeof rawType !== 'string') return 'Other';
  const lowered = rawType.trim().toLowerCase();
  const match = FIXED_SCAM_TYPES.find((item) => item.type.toLowerCase() === lowered);
  return match ? match.type : 'Other';
}

app.use(express.json({ limit: '32kb' }));
app.use(express.static(PUBLIC_DIR));

app.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get('/checker', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'checker.html'));
});

app.get('/result', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'result.html'));
});

app.get('/examples', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'examples.html'));
});

app.get('/stories', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'stories.html'));
});

app.get('/api/wall', (_req, res) => {
  try {
    const posts = readWallPosts();
    return res.json({ posts });
  } catch {
    return res.status(500).json({ error: 'Unable to load Scam Wall posts.' });
  }
});

app.get('/api/stories', (_req, res) => {
  try {
    const stories = readVisibleStories();
    return res.json({ scamTypes: STORY_SCAM_TYPES, stories });
  } catch {
    return res.status(500).json({ error: 'Unable to load user stories.' });
  }
});

app.post('/api/stories', (req, res) => {
  const scamType = typeof req.body?.scamType === 'string' ? req.body.scamType.trim() : '';
  const rawText = req.body?.text;
  const agreed = req.body?.agreed === true;

  if (!isValidStoryScamType(scamType)) {
    return res.status(400).json({ error: 'Please select a valid scam type.' });
  }

  if (typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ error: 'Please describe what happened.' });
  }

  const trimmed = rawText.trim();
  if (trimmed.length > MAX_STORY_LENGTH) {
    return res.status(400).json({
      error: `Story exceeds the ${MAX_STORY_LENGTH}-character limit.`,
    });
  }

  if (!agreed) {
    return res.status(400).json({
      error: 'Please confirm that you removed personal details and agree this will be public.',
    });
  }

  try {
    const story = addStory({ scamType, text: trimmed });
    return res.status(201).json({ story });
  } catch {
    return res.status(500).json({ error: 'Unable to save your story right now.' });
  }
});

app.post('/api/stories/:id/report', (req, res) => {
  try {
    const result = reportStory(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Story not found.' });
    }
    return res.json(result);
  } catch {
    return res.status(500).json({ error: 'Unable to report this story right now.' });
  }
});

app.get('/api/trends', (_req, res) => {
  const trends = Array.from(trendCounts.values()).sort((a, b) => b.count - a.count);
  res.json({ trends });
});

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Map([
  ['image/png', 'image/png'],
  ['image/jpeg', 'image/jpeg'],
  ['image/jpg', 'image/jpeg'],
]);

function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  return null;
}

const rawScreenshotParser = express.raw({
  type: () => true,
  limit: MAX_SCREENSHOT_BYTES,
});

function parseScreenshotUpload(req, res, next) {
  const rawType = String(req.headers['content-type'] || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(rawType)) {
    return res.status(400).json({
      error: 'Please upload a PNG or JPG screenshot (max 4 MB).',
    });
  }

  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > MAX_SCREENSHOT_BYTES) {
    return res.status(413).json({
      error: 'Screenshot exceeds the 4 MB size limit.',
    });
  }

  return rawScreenshotParser(req, res, (err) => {
    if (err) {
      if (err.type === 'entity.too.large' || err.status === 413) {
        return res.status(413).json({
          error: 'Screenshot exceeds the 4 MB size limit.',
        });
      }
      return res.status(400).json({
        error: 'Unable to read the uploaded screenshot.',
      });
    }
    return next();
  });
}

app.post('/api/extract-text', parseScreenshotUpload, async (req, res) => {
  const declaredType = ALLOWED_IMAGE_MIME_TYPES.get(
    String(req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase()
  );
  const imageBuffer = req.body;

  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    return res.status(400).json({ error: 'Please select a PNG or JPG screenshot.' });
  }

  if (imageBuffer.length > MAX_SCREENSHOT_BYTES) {
    return res.status(413).json({ error: 'Screenshot exceeds the 4 MB size limit.' });
  }

  const detectedType = detectImageMimeType(imageBuffer);
  if (!detectedType || detectedType !== declaredType) {
    return res.status(400).json({
      error: 'Invalid image file. Only genuine PNG or JPG screenshots are supported.',
    });
  }

  try {
    const rawExtracted = await extractTextFromImageWithGemini(imageBuffer, detectedType);
    if (!rawExtracted) {
      return res.status(422).json({
        error:
          'No text was found in that screenshot. Please try a clearer PNG or JPG, or paste the text manually.',
      });
    }

    const truncated = rawExtracted.length > 3000;
    const extractedText = truncated ? rawExtracted.slice(0, 3000) : rawExtracted;
    return res.json({ extractedText, truncated });
  } catch (err) {
    const statusCode = err?.statusCode || 502;
    console.error(`[extract-text] Request failed with status ${statusCode}`);
    const clientMessage =
      statusCode === 503
        ? 'Server Gemini API key is not configured. Please set GEMINI_API_KEY in .env.'
        : 'Unable to read text from the screenshot right now. Please try again or paste the text manually.';
    return res.status(statusCode).json({ error: clientMessage });
  }
});

app.post('/api/analyze', async (req, res) => {
  const rawMessage = req.body?.message;

  if (typeof rawMessage !== 'string') {
    return res.status(400).json({ error: 'Message must be a text string.' });
  }

  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return res.status(400).json({ error: 'Please enter a message to check.' });
  }

  if (trimmed.length > 3000) {
    return res.status(400).json({ error: 'Message exceeds the 3000-character limit.' });
  }

  try {
    const analysis = await analyzeMessageWithGemini(trimmed);
    if (analysis.concernLevel === 'high') {
      const normalizedType = normalizeScamType(analysis.likelyScamType);
      const entry = trendCounts.get(normalizedType);
      if (entry) {
        entry.count += 1;
        entry.lastDate = new Date().toISOString().slice(0, 10);
      }
    }
    return res.json({ analysis });
  } catch (err) {
    const statusCode = err?.statusCode || 502;
    console.error(`[analyze] Request failed with status ${statusCode}`);
    const clientMessage =
      statusCode === 503
        ? 'Server Gemini API key is not configured. Please set GEMINI_API_KEY in .env.'
        : 'Unable to analyze the message right now. Please try again in a moment.';
    return res.status(statusCode).json({ error: clientMessage });
  }
});

app.listen(PORT, () => {
  console.log(`CampusGuard server running at http://localhost:${PORT}`);
});
