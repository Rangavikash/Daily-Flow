import type { OtpReceipt, OtpStatusResponse } from '../types/app';

export interface SendOtpResponse {
  ok: boolean;
  deliveryMode: 'email' | 'preview';
  provider: 'gmail' | 'smtp' | 'resend' | 'none';
  expiresInSeconds: number;
  cooldownSeconds: number;
  sandboxCode?: string;
  message: string;
}

async function readJsonOrThrow<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }
  return data;
}

export async function fetchOtpStatus(): Promise<OtpStatusResponse> {
  const response = await fetch('/api/otp/status', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return readJsonOrThrow<OtpStatusResponse>(response);
}

export async function sendOtpCode(email: string): Promise<SendOtpResponse> {
  const response = await fetch('/api/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return readJsonOrThrow<SendOtpResponse>(response);
}

export async function verifyOtpCode(email: string, code: string): Promise<OtpReceipt> {
  const response = await fetch('/api/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  const data = await readJsonOrThrow<{
    ok: boolean;
    email: string;
    verificationToken: string;
    verifiedAt: string;
    expiresAt: string;
  }>(response);
  return {
    email: data.email,
    verificationToken: data.verificationToken,
    verifiedAt: data.verifiedAt,
    expiresAt: data.expiresAt,
  };
}
