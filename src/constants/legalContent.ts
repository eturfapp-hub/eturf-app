/**
 * Static legal copy rendered by LegalScreen.
 * Placeholder text for the demo — replace with counsel-approved copy before launch.
 */

export type LegalDoc = 'privacy' | 'terms';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: Record<LegalDoc, LegalDocument> = {
  privacy: {
    title: 'Privacy Policy',
    lastUpdated: 'June 1, 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect the information you provide when creating an account — your name, phone number, email address and city — along with booking history and, if you allow it, your device location to show grounds near you.',
      },
      {
        heading: '2. How We Use Your Information',
        body: 'Your information is used to process bookings, verify ground owners, send booking confirmations and reminders, surface nearby grounds, and improve the Eturf experience. We never sell your personal data to third parties.',
      },
      {
        heading: '3. Location Data',
        body: 'Location access is optional and used only while the app is open to show grounds near you. You can revoke access at any time from your phone’s settings without losing any other functionality.',
      },
      {
        heading: '4. Payments',
        body: 'Payments are processed by licensed payment providers (bKash, Nagad, cards). Eturf does not store your full card numbers or mobile-wallet PINs on its servers.',
      },
      {
        heading: '5. Data Sharing',
        body: 'When you book a ground, we share your name and phone number with that ground’s owner so they can manage your booking. Owners are contractually required to use this information only for the booking.',
      },
      {
        heading: '6. Your Rights',
        body: 'You may request a copy of your data, correct inaccurate information, or delete your account at any time by contacting support@eturf.app. Account deletion removes your personal data within 30 days.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    lastUpdated: 'June 1, 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: 'By creating an account or using Eturf you agree to these terms. If you are registering as a ground owner, you also agree to the owner obligations described below.',
      },
      {
        heading: '2. Bookings & Payments',
        body: 'A booking is confirmed once payment is completed in the app. Slot times are reserved exclusively for the paying player. Prices are set by ground owners and shown before checkout.',
      },
      {
        heading: '3. Cancellations & Refunds',
        body: 'Bookings cancelled more than 24 hours before the slot receive a full refund. Cancellations within 24 hours may be charged up to 50% of the booking fee. No-shows are non-refundable.',
      },
      {
        heading: '4. Owner Obligations',
        body: 'Ground owners must keep their listings, prices and availability accurate, honour every confirmed booking, and maintain the facilities as described. Repeated failures may lead to suspension and withheld payouts.',
      },
      {
        heading: '5. Payouts',
        body: 'Owner payouts are settled to the verified payout method on a weekly cycle, less the Eturf service fee. Owners are responsible for their own taxes on earnings.',
      },
      {
        heading: '6. Conduct',
        body: 'Abusive behaviour, fraudulent bookings, or misuse of other users’ personal information will result in account termination. Damages to facilities are the responsibility of the players who caused them.',
      },
      {
        heading: '7. Changes to These Terms',
        body: 'We may update these terms from time to time. Material changes will be announced in the app at least 14 days before they take effect.',
      },
    ],
  },
};
