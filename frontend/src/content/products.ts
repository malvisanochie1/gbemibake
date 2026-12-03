export interface Parfait {
  slug: string;
  name: string;
  priceNaira: number;
  image: string;
  imageWidth: number;
  imageHeight: number;
  accent: 'fruit' | 'cake';
}

export interface RangeCategory {
  slug: string;
  name: string;
  image?: string;
}

export const PARFAIT_COLLECTION = {
  title: 'Fruit & Cake Parfait',
  tagline: 'Indulge in layers of goodness!',
  qualities: ['Fresh & Delicious', 'Creamy & Fruity', 'Perfect for any occasion'],
} as const;

export const PARFAITS: readonly Parfait[] = [
  {
    slug: 'fruit-parfait',
    name: 'Fruit Parfait',
    priceNaira: 5000,
    image: '/images/products/fruit-parfait-cutout.webp',
    imageWidth: 864,
    imageHeight: 1559,
    accent: 'fruit',
  },
  {
    slug: 'cake-parfait',
    name: 'Cake Parfait',
    priceNaira: 3000,
    image: '/images/products/cake-parfait-cutout.webp',
    imageWidth: 840,
    imageHeight: 1605,
    accent: 'cake',
  },
];

export const RANGE: readonly RangeCategory[] = [
  { slug: 'cakes', name: 'Cakes', image: '/images/products/celebration-box.webp' },
  { slug: 'pies', name: 'Pies' },
  { slug: 'doughnuts', name: 'Doughnuts', image: '/images/products/doughnuts.webp' },
  { slug: 'snacks', name: 'Snacks', image: '/images/products/small-chops.webp' },
  { slug: 'more', name: '& more…' },
];
