import type { MetadataRoute } from 'next';

import { SITE } from '@/config/site';

/** Lets customers add GbemiBakes to their home screen with its own name and icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#1f0104',
    theme_color: '#1f0104',
    icons: [
      { src: '/icons/gbemibakes-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/gbemibakes-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/gbemibakes-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
