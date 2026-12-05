require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const PLANTNET_API_KEY = process.env.PLANTNET_API_KEY;

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Native mobile requests may not include an Origin header.
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('This origin is not allowed by the BloomSpace API.'));
  },
}));
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', authRoutes);

const identifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many identification requests. Please try again later.' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const allowedTypes = ['image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error('Please upload a JPG or PNG flower photo.'));
    }
    callback(null, true);
  },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BloomSpace API' });
});

app.get('/api/ready', async (_req, res) => {
  try {
    await require('./db').query('SELECT 1');
    return res.json({ status: 'ready', database: 'connected' });
  } catch (_error) {
    return res.status(503).json({ status: 'not_ready', database: 'unavailable' });
  }
});

app.post('/api/identify', identifyLimiter, upload.single('image'), async (req, res) => {
  if (!PLANTNET_API_KEY) {
    return res.status(503).json({
      message: 'Flower identification is not configured yet. Add the Pl@ntNet API key to the backend environment.',
    });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'Please attach a flower photo using the image field.' });
  }

  try {
    const form = new FormData();
    const imageBlob = new Blob([req.file.buffer], { type: req.file.mimetype });
    form.append('images', imageBlob, req.file.originalname || 'flower-photo.jpg');
    form.append('organs', 'flower');

    const apiUrl = new URL('https://my-api.plantnet.org/v2/identify/all');
    apiUrl.searchParams.set('api-key', PLANTNET_API_KEY);
    apiUrl.searchParams.set('lang', 'en');
    apiUrl.searchParams.set('nb-results', '5');

    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(30000),
    });

    const result = await apiResponse.json().catch(() => ({}));

    if (!apiResponse.ok) {
      const status = apiResponse.status === 429 ? 429 : 502;
      return res.status(status).json({
        message: apiResponse.status === 429
          ? 'The daily flower identification limit has been reached. Please try again tomorrow.'
          : 'The flower identification service could not process this photo.',
        providerStatus: apiResponse.status,
      });
    }

    return res.json(result);
  } catch (error) {
    const isTimeout = error.name === 'TimeoutError' || error.name === 'AbortError';
    return res.status(isTimeout ? 504 : 502).json({
      message: isTimeout
        ? 'Flower identification took too long. Please try again.'
        : 'Could not connect to the flower identification service.',
    });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'The photo is too large. Please choose an image under 10 MB.' });
  }
  if (error.message && error.message.includes('JPG or PNG')) {
    return res.status(400).json({ message: error.message });
  }
  if (error.message && error.message.includes('origin is not allowed')) {
    return res.status(403).json({ message: error.message });
  }
  return res.status(500).json({ message: 'Something went wrong in the BloomSpace API.' });
});

app.listen(PORT, () => {
  console.log(`BloomSpace API is running on port ${PORT}`);
});
