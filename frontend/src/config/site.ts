export const SITE = {
  name: 'GbemiBakes',
  motto: '…leaving a lasting impact',
  tagline: 'Sweetness for every celebration!',
  title: 'GbemiBakes · Fruit & Cake Parfaits, Cakes and Treats',
  description:
    'GbemiBakes is a Nigerian home bakery making fruit and cake parfaits, celebration cakes, meat pies, doughnuts and small chops. Order online in minutes.',
  keywords: [
    'GbemiBakes',
    'Gbemi Bakes',
    'fruit parfait',
    'cake parfait',
    'birthday cakes',
    'meat pies',
    'doughnuts',
    'small chops',
    'bakery in Nigeria',
    'order cakes online',
  ],
  whatsappNumber: '2348050775021',
  phoneDisplay: '08050775021',
  locale: 'en_NG',
  currency: 'NGN',
} as const;

/** Bank transfer details customers pay into. Card payments are not offered yet. */
export const PAYMENT = {
  bankName: 'OPay',
  accountNumber: '8050775021',
  /** Shown only once set, exactly as OPay displays it to the sender. */
  accountName: '',
} as const;

export const PROMO = {
  title: 'Christmas & Birthday Promo',
  headline: "It's a Double Celebration!",
  message: 'Celebrating my Birthday and the Joy of Christmas with you!',
  slogan: 'Sweet treats, bigger smiles!',
  discountPercent: 10,
  durationLabel: '2 weeks only',
  datesLabel: 'December 4th – 18th',
  startsAt: '2026-12-04T00:00:00+01:00',
  endsAt: '2026-12-18T23:59:59+01:00',
} as const;
