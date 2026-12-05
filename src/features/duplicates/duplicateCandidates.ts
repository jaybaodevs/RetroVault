import type { SavedItemWithCategories } from '../items/itemService';

const trackingParameters = new Set(['gclid', 'dclid', 'fbclid', 'msclkid', 'mc_cid', 'mc_eid']);

export type DuplicateUrlCandidate = { canonicalUrl: string; reasons: string[] };
export type DuplicateGroup = { canonicalUrl: string; reasons: string[]; items: SavedItemWithCategories[] };

export function canonicalizeDuplicateUrl(input: string): DuplicateUrlCandidate | null {
  let url: URL;
  try { url = new URL(input); } catch { return null; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  const reasons = new Set<string>();
  if (url.hostname.toLowerCase().startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    reasons.add('standardized the www host');
  }

  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1);
    reasons.add('removed a trailing slash');
  }

  let removedTrackingParameter = false;
  for (const key of [...url.searchParams.keys()]) {
    const normalizedKey = key.toLowerCase();
    if (normalizedKey.startsWith('utm_') || trackingParameters.has(normalizedKey)) {
      url.searchParams.delete(key);
      removedTrackingParameter = true;
    }
  }
  if (removedTrackingParameter) reasons.add('removed common tracking parameters');

  return { canonicalUrl: url.toString(), reasons: [...reasons] };
}

export function findDuplicateGroups(items: SavedItemWithCategories[]): DuplicateGroup[] {
  const candidates = new Map<string, { items: SavedItemWithCategories[]; reasons: Set<string> }>();
  for (const item of items) {
    if (item.archivedAt) continue;
    const candidate = canonicalizeDuplicateUrl(item.url);
    if (!candidate) continue;
    const group = candidates.get(candidate.canonicalUrl) ?? { items: [], reasons: new Set<string>() };
    group.items.push(item);
    for (const reason of candidate.reasons) group.reasons.add(reason);
    candidates.set(candidate.canonicalUrl, group);
  }

  return [...candidates].flatMap(([canonicalUrl, group]) => group.items.length > 1 ? [{
    canonicalUrl,
    reasons: [...group.reasons],
    items: [...group.items].sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
  }] : []).sort((left, right) => left.canonicalUrl.localeCompare(right.canonicalUrl));
}
