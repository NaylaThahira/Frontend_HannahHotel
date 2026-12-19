import crypto from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_TAGS = new Set([
  'settings',
  'branches',
  'rooms',
  'facilities',
  'packages',
  'galleries',
  'galleries-padang',
  'galleries-painan',
  'news',
  'news-padang',
  'news-painan',
]);

function getRevalidateSecret(): string | null {
  const secret = process.env.REVALIDATE_SECRET;
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 32) return null;
    return secret;
  }
  return secret || 'hannah-hotel-revalidate-secret';
}

function isSecretValid(provided: string | null, expected: string | null): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const expectedSecret = getRevalidateSecret();
  const secret = req.headers.get('x-revalidate-secret');
  if (!isSecretValid(secret, expectedSecret)) {
    return NextResponse.json(
      { message: 'Invalid secret' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: { tags?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const requestedTags = Array.isArray(body.tags)
    ? body.tags.filter((t): t is string => typeof t === 'string' && ALLOWED_TAGS.has(t))
    : [];

  const tags = requestedTags.length > 0
    ? Array.from(new Set(requestedTags))
    : ['settings', 'branches', 'rooms', 'facilities', 'packages', 'galleries', 'news'];

  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json(
    { revalidated: true, tags, now: Date.now() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
