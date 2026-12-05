export type QuickSaveCapture = {
  url: string;
  title: string;
  error?: string;
};

const captureKeys = ['rv_capture', 'rv_url', 'rv_title'] as const;
const maxCapturedUrlLength = 4096;
const maxCapturedTitleLength = 240;

export function buildQuickSaveBookmarklet(origin: string): string {
  const appUrl = JSON.stringify(new URL('/', origin).href);
  return `javascript:(()=>{const u=location.href;const q=new URLSearchParams({rv_capture:"1",rv_url:u.length<=${maxCapturedUrlLength}?u:"",rv_title:document.title.slice(0,${maxCapturedTitleLength})});window.open(${appUrl}+"#"+q.toString(),"_blank","noopener,noreferrer")})()`;
}

export function readQuickSaveCapture(hash: string): QuickSaveCapture | null {
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  if (params.get('rv_capture') !== '1') return null;

  const url = params.get('rv_url') ?? '';
  const title = params.get('rv_title') ?? '';
  if (!url.trim()) return { url: '', title: title.slice(0, maxCapturedTitleLength), error: 'The page link was missing or too long to pass through Quick Save. Paste a link to continue.' };
  if (url.length > maxCapturedUrlLength) return { url: '', title: title.slice(0, maxCapturedTitleLength), error: 'This link is too long to pass through Quick Save. Paste it into the link field instead.' };

  return { url, title: title.slice(0, maxCapturedTitleLength) };
}

export function clearQuickSaveCapture(): void {
  const current = new URL(window.location.href);
  const hashParams = new URLSearchParams(current.hash.slice(1));
  captureKeys.forEach((key) => hashParams.delete(key));
  const nextHash = hashParams.toString();
  window.history.replaceState(window.history.state, '', `${current.pathname}${current.search}${nextHash ? `#${nextHash}` : ''}`);
}
