export function resolveQrTableUrl() {
  const envUrl = String(import.meta.env.VITE_QR_TABLE_URL || '')
    .trim()
    .replace(/\/$/, '');
  if (envUrl) return envUrl;

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'shinwaritikka.com' || host.endsWith('.shinwaritikka.com')) {
      return 'https://table.shinwaritikka.com';
    }
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5175`;
    }
  }
  return 'http://localhost:5175';
}
