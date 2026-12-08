export interface VerifiedAttachmentType {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  extension: 'jpg' | 'png' | 'webp' | 'pdf';
}

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

function matchesBytes(buf: Uint8Array, offset: number, sig: number[]): boolean {
  if (buf.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (buf[offset + i] !== sig[i]) return false;
  }
  return true;
}

function looksLikeTextOrSvg(buf: Uint8Array): boolean {
  const sample = new TextDecoder('utf-8', { fatal: false }).decode(buf.slice(0, 512)).toLowerCase();
  return sample.includes('<svg') || sample.includes('<?xml') || sample.includes('<html') || sample.includes('<script');
}

export function verifyAttachmentMagicBytes(buf: Uint8Array): VerifiedAttachmentType | null {
  if (buf.byteLength <= 0 || buf.byteLength > MAX_ATTACHMENT_BYTES) {
    return null;
  }
  if (looksLikeTextOrSvg(buf)) {
    return null;
  }
  if (matchesBytes(buf, 0, [0xff, 0xd8, 0xff])) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }
  if (matchesBytes(buf, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: 'image/png', extension: 'png' };
  }
  if (matchesBytes(buf, 0, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(buf, 8, [0x57, 0x45, 0x42, 0x50])) {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  if (matchesBytes(buf, 0, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { mimeType: 'application/pdf', extension: 'pdf' };
  }
  return null;
}
