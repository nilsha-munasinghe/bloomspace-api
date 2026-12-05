const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');
const authenticate = require('../middleware/authenticate');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please wait and try again.' },
});

function issueToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: 'bloomspace-api',
    audience: 'bloomspace-mobile',
    algorithm: 'HS256',
  });
}

function publicUser(row) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    createdAt: row.created_at,
  };
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
      return res.status(503).json({ message: 'Account service is not configured yet.' });
    }

    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ message: 'Please enter a name between 2 and 100 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.query(
      'INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, created_at',
      [fullName, email, passwordHash],
    );

    const user = result.rows[0];
    return res.status(201).json({ message: 'Your BloomSpace account has been created.', user: publicUser(user), token: issueToken(user.id) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists. Please log in instead.' });
    }
    return next(error);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
      return res.status(503).json({ message: 'Account service is not configured yet.' });
    }

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      return res.status(400).json({ message: 'Enter your email address and password.' });
    }

    const result = await db.query(
      'SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = $1 LIMIT 1',
      [email],
    );
    const user = result.rows[0];
    const validPassword = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!validPassword) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    return res.json({ message: 'You are now signed in.', user: publicUser(user), token: issueToken(user.id) });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, full_name, email, created_at FROM users WHERE id = $1 LIMIT 1',
      [req.user.id],
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: 'This account could not be found.' });
    }
    return res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
