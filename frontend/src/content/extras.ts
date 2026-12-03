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
  { title: 'Pick your treats', body: 'Parfaits, cakes, pies, doughnuts, snacks and more.' },
  { title: 'Message us on WhatsApp', body: 'Tap the button or scan the code to start the chat.' },
  { title: 'Celebrate with a smile', body: 'Every package comes with a free handwritten note.' },
] as const;
