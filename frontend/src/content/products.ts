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
  /** CSS object-position for the photo, when the subject is not centred. */
  imagePosition?: string;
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
    image: '/images/products/fruit-parfait-gb.webp',
    imageWidth: 645,
    imageHeight: 1097,
    accent: 'fruit',
  },
  {
    slug: 'cake-parfait',
    name: 'Cake Parfait',
    priceNaira: 3000,
    image: '/images/products/cake-parfait-gb.webp',
    imageWidth: 691,
    imageHeight: 1181,
    accent: 'cake',
  },
];

export const RANGE: readonly RangeCategory[] = [
  {
    slug: 'cakes',
    name: 'Cakes',
    image: '/images/products/cakes.webp',
    imagePosition: '50% 18%',
  },
  { slug: 'pies', name: 'Pies', image: '/images/products/pies.webp' },
  { slug: 'doughnuts', name: 'Doughnuts', image: '/images/products/doughnuts-glazed.webp' },
  { slug: 'snacks', name: 'Snacks', image: '/images/products/small-chops-platter.webp' },
  { slug: 'more', name: '& more…', image: '/images/products/more-treats.webp' },
];
