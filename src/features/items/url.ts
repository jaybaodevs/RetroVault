export function normalizeUrl(input: string): string {
  let url: URL;

  try {
    url = new URL(input.trim());
  } catch {
    throw new Error('Enter a valid HTTP or HTTPS URL.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported.');
  }

  if (!url.hostname) {
    throw new Error('Enter a valid HTTP or HTTPS URL.');
  }

  url.hostname = url.hostname.toLowerCase();
  return url.toString();
}
