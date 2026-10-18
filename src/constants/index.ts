export const APP_NAME = 'Eturf';

export const BD_PHONE_PREFIX = '+880';

export const PAYMENT_EXPIRY_MINUTES = 15;

export const PLATFORM_COMMISSION = 0.15;  // 15%

export const NIGHT_RATE_START_HOUR = 18;  // 6 PM

export const MAX_REVIEW_PHOTOS = 3;

export const AMENITY_LABELS: Record<string, string> = {
  parking:        'Parking',
  washroom:       'Washroom',
  floodlights:    'Floodlights',
  water:          'Drinking Water',
  drinking_water: 'Drinking Water',
  changing_room:  'Changing Room',
  canteen:        'Canteen',
  wifi:           'WiFi',
  rooftop_view:   'Rooftop View',
  cctv_security:  'CCTV Security',
  cctv:           'CCTV Security',
  first_aid:      'First Aid',
  synthetic_turf: 'Synthetic Turf',
};

/**
 * Deduplicate repeated address segments (e.g. "Bahubol , shahporan, Sylhet, Sylhet, Sylhet" -> "Bahubol, shahporan, Sylhet").
 */
export function formatAddress(raw?: string): string {
  if (!raw) return '';
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      deduped.push(part);
    }
  }
  return deduped.join(', ');
}

export const REVIEW_CATEGORIES = [
  { key: 'authenticityRating', label: 'Pitch Quality',   icon: '⚽', dimension: 'AUTHENTICITY' },
  { key: 'visibilityRating',   label: 'Lighting',        icon: '💡', dimension: 'VISIBILITY'   },
  { key: 'hygieneRating',      label: 'Cleanliness',     icon: '🧹', dimension: 'HYGIENE'      },
  { key: 'facilityRating',     label: 'Parking',         icon: '🅿️', dimension: 'FACILITY'     },
  { key: 'serviceRating',      label: 'Staff Behavior',  icon: '👥', dimension: 'SERVICE'      },
] as const;
