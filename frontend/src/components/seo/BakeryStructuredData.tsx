import { publicEnv } from '@/config/env';
import { SITE } from '@/config/site';
import { PARFAITS } from '@/content/products';

/** Tells search engines who GbemiBakes is: a bakery, its menu and how to reach it. */
export function BakeryStructuredData() {
  const url = publicEnv.siteUrl;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: SITE.name,
    slogan: SITE.motto,
    description: SITE.description,
    url,
    image: `${url}/opengraph-image.jpg`,
    logo: `${url}/icons/gbemibakes-512.png`,
    telephone: `+${SITE.whatsappNumber}`,
    address: { '@type': 'PostalAddress', addressCountry: 'NG' },
    servesCuisine: ['Desserts', 'Cakes', 'Pastries', 'Nigerian small chops'],
    currenciesAccepted: SITE.currency,
    hasMenu: {
      '@type': 'Menu',
      hasMenuItem: PARFAITS.map((parfait) => ({
        '@type': 'MenuItem',
        name: parfait.name,
        image: `${url}${parfait.image}`,
        offers: { '@type': 'Offer', price: parfait.priceNaira, priceCurrency: SITE.currency },
      })),
    },
    potentialAction: {
      '@type': 'OrderAction',
      target: `${url}/order`,
    },
  };

  return (
    <script
      type="application/ld+json"
      // The data is built from our own constants, never from user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
