import { createHash } from 'crypto';

export interface ConfigCloud {
  nom: string;
  cle: string;
  secret: string;
}

export function configCloud(): ConfigCloud | null {
  const nom = process.env.CLOUDINARY_CLOUD_NAME;
  const cle = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!nom || !cle || !secret) return null;
  return { nom, cle, secret };
}

export function signer(params: Record<string, string | number>, secret: string) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1')
    .update(base + secret)
    .digest('hex');
}

export function entetesAdmin(c: ConfigCloud) {
  return { Authorization: `Basic ${Buffer.from(`${c.cle}:${c.secret}`).toString('base64')}` };
}
