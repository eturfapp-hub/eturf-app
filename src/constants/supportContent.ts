/**
 * Static help-center content: topics, FAQ articles, and contact channels.
 * Update SUPPORT_PHONE / SUPPORT_WHATSAPP with the real hotline before launch.
 */
import type { IconName } from '../components/ui/Icon';

export const SUPPORT_PHONE    = '+8809612345678';
export const SUPPORT_WHATSAPP = 'https://wa.me/8801712345678';
export const SUPPORT_HOURS    = '9am – 11pm, every day';
export const SUPPORT_EMAIL    = 'support@eturf.app';

export interface SupportTopic {
  id:          string;
  icon:        IconName;
  title:       string;
  subtitle:    string;
  description: string;
}

export interface SupportArticle {
  id:       string;
  topicId:  string;
  question: string;
  /** Each string renders as a paragraph; strings starting with "• " render as bullets. */
  answer:   string[];
  featured?: boolean;   // shown on the main Support page under "Frequently Asked"
}

export const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: 's1', icon: 'calendar-outline',
    title: 'Bookings & Payments', subtitle: 'Refunds, receipts, bKash issues',
    description: 'Everything about reserving a slot, paying with bKash/Nagad or cards, cancellations, and refunds.',
  },
  {
    id: 's2', icon: 'person-outline',
    title: 'Account & Profile', subtitle: 'Login, verification, settings',
    description: 'Managing your account — signing in, updating your profile, points, referrals, and notifications.',
  },
  {
    id: 's3', icon: 'business-outline',
    title: 'Venues & Owners', subtitle: 'Listing a ground, payouts',
    description: 'For turf owners — listing your ground, managing slots, commissions, and receiving payouts.',
  },
  {
    id: 's4', icon: 'shield-checkmark-outline',
    title: 'Safety & Trust', subtitle: 'Reporting, community rules',
    description: 'Keeping the community safe — reporting problems, review integrity, and our ground rules.',
  },
];

export const SUPPORT_ARTICLES: SupportArticle[] = [
  // ── Bookings & Payments ─────────────────────────────────────────────────────
  {
    id: 'a1', topicId: 's1', featured: true,
    question: 'How do I cancel a booking?',
    answer: [
      'You can cancel any upcoming booking from the app:',
      '• Go to the Bookings tab and open the Upcoming list.',
      '• Tap the booking you want to cancel.',
      '• Tap Cancel Booking and confirm.',
      'Cancellations made more than 24 hours before kick-off are refunded in full. Within 24 hours, a cancellation fee may apply depending on the venue’s policy shown on its details page.',
    ],
  },
  {
    id: 'a2', topicId: 's1', featured: true,
    question: 'When will I get my refund?',
    answer: [
      'Refunds are sent back to the payment method you used for the booking.',
      '• bKash / Nagad: within 1–3 business days.',
      '• Cards: within 5–7 business days, depending on your bank.',
      'You’ll get a notification once the refund is issued. If it hasn’t arrived after the window above, contact support with your booking ID (e.g. BK-82910) and we’ll chase it up.',
    ],
  },
  {
    id: 'a3', topicId: 's1', featured: true,
    question: 'How does the 15-minute payment window work?',
    answer: [
      'When you reserve a slot, it’s held exclusively for you for 15 minutes while you complete payment.',
      'If payment isn’t completed within 15 minutes, the hold is released and the slot becomes available to other players again. Nothing is charged for an expired hold.',
      'Tip: keep your bKash app ready before confirming the slot so the OTP step doesn’t eat into your window.',
    ],
  },
  {
    id: 'a4', topicId: 's1',
    question: 'Where can I find my receipt?',
    answer: [
      'Open the booking from the Bookings tab — the confirmation screen shows the full payment breakdown, including any promo discount.',
      'When email delivery succeeds, a receipt is sent to the address on your profile. If it is not in your inbox, check your spam folder or print/share it from the confirmation screen.',
    ],
  },
  {
    id: 'a5', topicId: 's1',
    question: 'My bKash payment failed but money was deducted. What now?',
    answer: [
      'Don’t worry — failed transactions where money left your account are auto-reversed by bKash, usually within a few hours.',
      'If the amount hasn’t returned within 24 hours, contact us via Live Chat with the bKash transaction ID (TrxID) and your booking ID, and we’ll resolve it with the payment provider.',
    ],
  },

  // ── Account & Profile ───────────────────────────────────────────────────────
  {
    id: 'a6', topicId: 's2',
    question: 'How do I change my name, city, or email?',
    answer: [
      'Go to Profile → Edit Profile. You can update your display name, email, and city there.',
      'Your phone number is your login and can’t be changed from the app — contact support if you’ve moved to a new number.',
    ],
  },
  {
    id: 'a7', topicId: 's2',
    question: 'I’m not receiving the OTP code. What should I do?',
    answer: [
      '• Check that your phone has signal and can receive SMS.',
      '• Wait for the resend timer and tap Resend Code.',
      '• Make sure the number starts with +880 and is typed correctly.',
      'If it still doesn’t arrive after a few tries, your operator may be filtering the SMS — reach us on Live Chat and we’ll verify you manually.',
    ],
  },
  {
    id: 'a8', topicId: 's2',
    question: 'How do points and milestones work?',
    answer: [
      'You earn points for playing: completing bookings, rating matches, and referring friends all add to your total.',
      'Points unlock milestone tiers with rewards — check Profile → Points & Milestones to see your progress and what the next tier unlocks.',
      'Points never expire while your account is active.',
    ],
  },
  {
    id: 'a9', topicId: 's2',
    question: 'How does Refer & Earn work?',
    answer: [
      'Share your referral code from Profile → Referral Code. When a friend signs up with it and completes their first booking, you both earn a reward credit.',
      'There’s no limit on referrals — invite your whole team.',
    ],
  },

  // ── Venues & Owners ─────────────────────────────────────────────────────────
  {
    id: 'a10', topicId: 's3', featured: true,
    question: 'How do I list my turf as an owner?',
    answer: [
      'Listing your ground takes about 10 minutes:',
      '• From your Profile, choose Become an Owner and verify your identity with an NID or trade license.',
      '• Add your ground’s details — location, pitch sizes, amenities, and photos.',
      '• Set your slot times and hourly rates (separate day and night rates are supported).',
      'Our team reviews new listings within 1–2 business days. Once approved, your ground goes live and players can book instantly.',
    ],
  },
  {
    id: 'a11', topicId: 's3',
    question: 'What commission does the platform take?',
    answer: [
      'The platform charges a 15% commission on each completed online booking. Manual bookings you record yourself are free.',
      'The commission covers payment processing, marketing to players, and support — there are no listing fees or monthly charges.',
    ],
  },
  {
    id: 'a12', topicId: 's3',
    question: 'When do owners get paid out?',
    answer: [
      'Payouts are sent weekly, every Monday, to your default payout method — bank account, bKash, or Nagad.',
      'You can add or change payout methods in Settings → Payout Methods, and every transaction is listed in the Reports tab.',
    ],
  },

  // ── Safety & Trust ──────────────────────────────────────────────────────────
  {
    id: 'a13', topicId: 's4',
    question: 'How do I report a problem with a venue or player?',
    answer: [
      'If a venue didn’t match its listing, or you had an issue with another player, report it within 48 hours of the match:',
      '• Open the booking and tap Report an Issue, or',
      '• Contact us directly via Live Chat with the booking ID.',
      'Reports are confidential. Verified venue issues can qualify for a partial or full refund.',
    ],
  },
  {
    id: 'a14', topicId: 's4',
    question: 'How are ratings and reviews kept honest?',
    answer: [
      'Only players with a completed booking can rate a venue, and each booking can be rated once. Ratings cover pitch quality, lighting, cleanliness, parking, and staff behaviour.',
      'Owners cannot edit or remove reviews. We remove reviews only when they violate community rules (abuse, spam, or off-topic content).',
    ],
  },
  {
    id: 'a15', topicId: 's4',
    question: 'What are the community rules?',
    answer: [
      'Keep it friendly and fair:',
      '• Show up on time — repeated no-shows can restrict your account.',
      '• Respect venue staff, equipment, and other players.',
      '• No abusive language in reviews, chats, or on the pitch.',
      'Serious or repeated violations can lead to account suspension.',
    ],
  },
];

export const getTopic = (topicId: string) =>
  SUPPORT_TOPICS.find((t) => t.id === topicId);

export const getArticle = (articleId: string) =>
  SUPPORT_ARTICLES.find((a) => a.id === articleId);

export const getArticlesByTopic = (topicId: string) =>
  SUPPORT_ARTICLES.filter((a) => a.topicId === topicId);

export const FEATURED_ARTICLES = SUPPORT_ARTICLES.filter((a) => a.featured);
