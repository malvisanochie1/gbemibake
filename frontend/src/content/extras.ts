export interface ExtraTreat {
  id: 'note' | 'surprise' | 'referral';
  title: string;
  body: string;
}

export const EXTRA_TREATS_HEADING = 'Extra treats for you!';

export const EXTRA_TREATS: readonly ExtraTreat[] = [
  {
    id: 'note',
    title: 'A handwritten note',
    body: 'Every package comes with a FREE handwritten note.',
  },
  {
    id: 'surprise',
    title: 'Surprise gifts',
    body: 'Other surprise gift items depending on your order.',
  },
  {
    id: 'referral',
    title: 'A gift for referrals',
    body: 'Every order placed through a referral comes with a FREE gift!',
  },
];

export const ORDER_STEPS = [
  { title: 'Build your order', body: 'Pick parfaits, cakes, pies, doughnuts, snacks and more.' },
  {
    title: 'Choose your day',
    body: 'Add your free handwritten note, or explain it all in a voice note.',
  },
  { title: 'Track every step', body: 'Follow your order from confirmed to ready, step by step.' },
] as const;
