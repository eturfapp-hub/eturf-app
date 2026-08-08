export const APP_NAME = 'Eturf';

export const BD_PHONE_PREFIX = '+880';

export const PAYMENT_EXPIRY_MINUTES = 15;

export const PLATFORM_COMMISSION = 0.15;  // 15%

export const NIGHT_RATE_START_HOUR = 18;  // 6 PM

export const MAX_REVIEW_PHOTOS = 3;

export const AMENITY_LABELS: Record<string, string> = {
  parking:       'Parking',
  washroom:      'Washroom',
  floodlights:   'Floodlights',
  water:         'Drinking Water',
  changing_room: 'Changing Room',
  canteen:       'Canteen',
  wifi:          'WiFi',
  rooftop_view:  'Rooftop View',
};

export const REVIEW_CATEGORIES = [
  { key: 'authenticityRating', label: 'Pitch Quality',   icon: '⚽', dimension: 'AUTHENTICITY' },
  { key: 'visibilityRating',   label: 'Lighting',        icon: '💡', dimension: 'VISIBILITY'   },
  { key: 'hygieneRating',      label: 'Cleanliness',     icon: '🧹', dimension: 'HYGIENE'      },
  { key: 'facilityRating',     label: 'Parking',         icon: '🅿️', dimension: 'FACILITY'     },
  { key: 'serviceRating',      label: 'Staff Behavior',  icon: '👥', dimension: 'SERVICE'      },
] as const;
