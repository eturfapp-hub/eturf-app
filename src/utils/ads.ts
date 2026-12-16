/** An ad as the API returns it (only fields the server considers safe). */
export interface Ad {
  adId: string;
  title: string;
  imageUrl: string;
  targetType: 'venue' | 'external_link' | 'pitch';
  targetId?: string;
  targetUrl?: string;
}

export type AdAction = { kind: 'venue'; venueId: string } | { kind: 'link'; url: string } | null;

/**
 * What tapping an ad does. A venue ad opens that venue; a link ad opens only an https address (checked again here, so
 * a bad entry can never make the app open another kind of link). Anything else does nothing.
 */
export function adAction(ad: Pick<Ad, 'targetType' | 'targetId' | 'targetUrl'>): AdAction {
  if (ad.targetType === 'external_link') {
    return typeof ad.targetUrl === 'string' && /^https:\/\//i.test(ad.targetUrl) ? { kind: 'link', url: ad.targetUrl } : null;
  }
  return ad.targetId ? { kind: 'venue', venueId: ad.targetId } : null;
}

/** Keeps only ads that can be shown: a picture over https and somewhere to go. */
export function usableAds(list: unknown): Ad[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (a): a is Ad => !!a && typeof a.adId === 'string' && typeof a.imageUrl === 'string' && /^https:\/\//i.test(a.imageUrl) && adAction(a) !== null
  );
}
