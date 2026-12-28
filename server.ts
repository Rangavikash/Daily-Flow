import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback avoids hardcoding signing keys when OTP_SESSION_SECRET is unset
const OTP_SECRET = process.env.OTP_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const CODE_REGEX = /^\d{6}$/;

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;
const MAX_SENDS_PER_WINDOW = 5;
const SEND_WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS_PER_IP = 15;

interface OtpRecord {
  hash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
  used: boolean;
  lastSentAt: number;
}

const otpStore = new Map<string, OtpRecord>();
const emailSendHistory = new Map<string, number[]>();
const ipSendHistory = new Map<string, number[]>();

type EmailProvider = 'gmail' | 'smtp' | 'resend' | 'none';

function detectEmailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY?.trim()) {
    return 'resend';
  }
  if (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) {
    return 'gmail';
  }
  if (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
    return 'smtp';
  }
  return 'none';
}

function hashOtp(salt: string, email: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${salt}:${email}:${code}`)
    .digest('hex');
}

function signVerificationToken(email: string): { token: string; verifiedAt: string; expiresAt: string } {
  const now = Date.now();
  const exp = now + 30 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ email, iat: now, exp }),
    'utf8'
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', OTP_SECRET)
    .update(payload)
    .digest('base64url');
  return {
    token: `${payload}.${signature}`,
    verifiedAt: new Date(now).toISOString(),
    expiresAt: new Date(exp).toISOString(),
  };
}

function pruneTimestamps(map: Map<string, number[]>, key: string, now: number): number[] {
  const existing = map.get(key) || [];
  const fresh = existing.filter((ts) => now - ts < SEND_WINDOW_MS);
  if (fresh.length === 0) {
    map.delete(key);
  } else {
    map.set(key, fresh);
  }
  return fresh;
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 5 || cleaned.length > 160) return null;
  if (!EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function cleanupExpiredOtps(now: number): void {
  for (const [email, record] of otpStore.entries()) {
    if (record.expiresAt < now || record.used) {
      otpStore.delete(email);
    }
  }
}

function buildOtpEmailHtml(code: string): string {
  return [
    '<div style="font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">',
    '<h2 style="margin: 0 0 8px 0; font-size: 20px; font-weight: 700;">PulseBoard verification code</h2>',
    '<p style="margin: 0 0 24px 0; font-size: 14px; color: #475569; line-height: 1.5;">Use the 6-digit code below to verify your Gmail address. This code expires in 10 minutes.</p>',
    `<div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.25em; padding: 16px 20px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; color: #0f172a;">${code}</div>`,
    '<p style="margin: 24px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">If you did not request this code, you can safely ignore this email.</p>',
    '</div>',
  ].join('');
}

async function deliverOtpEmail(provider: EmailProvider, to: string, code: string): Promise<void> {
  const subject = `${code} is your PulseBoard verification code`;
  const text = `Your PulseBoard verification code is ${code}. It expires in 10 minutes.`;
  const html = buildOtpEmailHtml(code);

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY?.trim() || '';
    const from = process.env.RESEND_FROM?.trim() || 'PulseBoard <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Email provider rejected request (${response.status}): ${detail.slice(0, 180)}`);
    }
    return;
  }

  if (provider === 'gmail') {
    const user = process.env.GMAIL_USER?.trim() || '';
    const pass = process.env.GMAIL_APP_PASSWORD?.trim() || '';
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM?.trim() || `PulseBoard <${user}>`,
      to,
      subject,
      text,
      html,
    });
    return;
  }

  if (provider === 'smtp') {
    const host = process.env.SMTP_HOST?.trim() || '';
    const port = Number(process.env.SMTP_PORT || 465);
    const user = process.env.SMTP_USER?.trim() || '';
    const pass = process.env.SMTP_PASS?.trim() || '';
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM?.trim() || user,
      to,
      subject,
      text,
      html,
    });
    return;
  }

  throw new Error('No email provider configured.');
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/otp/status', (_req: Request, res: Response) => {
    const provider = detectEmailProvider();
    res.json({
      emailDeliveryConfigured: provider !== 'none',
      provider,
      sandboxEnabled: provider === 'none' && !IS_PROD,
    });
  });

  app.post('/api/otp/send', async (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      res.status(400).json({ error: 'Enter a valid email address (for example, name@gmail.com).' });
      return;
    }

    const now = Date.now();
    cleanupExpiredOtps(now);

    const existing = otpStore.get(email);
    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({
        error: `Please wait ${retryAfterSeconds}s before requesting another code.`,
        retryAfterSeconds,
      });
      return;
    }

    const emailHistory = pruneTimestamps(emailSendHistory, email, now);
    if (emailHistory.length >= MAX_SENDS_PER_WINDOW) {
      res.status(429).json({ error: 'Too many codes requested for this email. Try again in 15 minutes.' });
      return;
    }

    const ip = getClientIp(req);
    const ipHistory = pruneTimestamps(ipSendHistory, ip, now);
    if (ipHistory.length >= MAX_SENDS_PER_IP) {
      res.status(429).json({ error: 'Too many requests from this network. Please wait and try again.' });
      return;
    }

    const provider = detectEmailProvider();
    if (provider === 'none' && IS_PROD) {
      res.status(503).json({
        error: 'Email delivery is not configured yet. Add GMAIL_USER and GMAIL_APP_PASSWORD (or RESEND_API_KEY) in Secrets.',
      });
      return;
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashOtp(salt, email, code);

    try {
      if (provider !== 'none') {
        await deliverOtpEmail(provider, email, code);
      }

      otpStore.set(email, {
        hash,
        salt,
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        used: false,
        lastSentAt: now,
      });

      emailHistory.push(now);
      emailSendHistory.set(email, emailHistory);
      ipHistory.push(now);
      ipSendHistory.set(ip, ipHistory);

      if (provider !== 'none') {
        res.json({
          ok: true,
          deliveryMode: 'email',
          provider,
          expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
          cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
          message: `Verification code sent to ${email}. Check your inbox and spam folder.`,
        });
        return;
      }

      res.json({
        ok: true,
        deliveryMode: 'preview',
        provider: 'none',
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
        sandboxCode: code,
        message: 'Preview mode: add GMAIL_USER and GMAIL_APP_PASSWORD (or RESEND_API_KEY) in Secrets to deliver real Gmail messages.',
      });
    } catch (error) {
      console.error('OTP delivery failed:', error instanceof Error ? error.message : String(error));
      res.status(502).json({
        error: 'Could not send verification email. Verify your Gmail App Password or SMTP credentials and try again.',
      });
    }
  });

  app.post('/api/otp/verify', (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    if (!email) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }

    if (!CODE_REGEX.test(code)) {
      res.status(400).json({ error: 'Enter the 6-digit numeric verification code.' });
      return;
    }

    const record = otpStore.get(email);
    if (!record || record.used) {
      res.status(400).json({ error: 'No active code found for this email. Request a new code.' });
      return;
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(email);
      res.status(400).json({ error: 'That code expired. Request a fresh 6-digit code.' });
      return;
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(email);
      res.status(429).json({ error: 'Too many incorrect attempts. Request a new code.' });
      return;
    }

    record.attempts += 1;

    const expectedBuf = Buffer.from(record.hash, 'hex');
    const actualBuf = Buffer.from(hashOtp(record.salt, email, code), 'hex');
    const isMatch = expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);

    if (!isMatch) {
      const remaining = Math.max(0, MAX_VERIFY_ATTEMPTS - record.attempts);
      res.status(400).json({
        error: remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Too many incorrect attempts. Request a new code.',
      });
      return;
    }

    record.used = true;
    otpStore.delete(email);

    const receipt = signVerificationToken(email);
    res.json({
      ok: true,
      email,
      verificationToken: receipt.token,
      verifiedAt: receipt.verifiedAt,
      expiresAt: receipt.expiresAt,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PulseBoard server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
