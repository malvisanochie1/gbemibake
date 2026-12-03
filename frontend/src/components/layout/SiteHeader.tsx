'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { MobileMenu } from '@/components/layout/MobileMenu';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { NAV_LINKS } from '@/content/navigation';
import { cn } from '@/lib/utils/format';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

/** Solid wine-coloured bar: nothing behind it ever shows through or collides with the links. */
export function SiteHeader() {
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const updateScrolled = () => setHasScrolled(window.scrollY > 8);
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });
    return () => window.removeEventListener('scroll', updateScrolled);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b bg-berry-950 transition-[border-color,box-shadow] duration-500',
        hasScrolled
          ? 'border-gold-300/15 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.7)]'
          : 'border-transparent',
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-[6%] py-3 lg:px-[4%]">
        <Link
          href="/"
          aria-label="GbemiBakes home"
          className="rounded-full bg-cream-50 px-4 py-2 text-lg sm:text-xl"
        >
          <BrandLogo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative rounded-full px-4 py-2 text-sm font-semibold text-cream-100/80 transition-colors duration-500 hover:bg-cream-50/10 hover:text-cream-50"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={buildWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-2 rounded-full bg-gold-300 px-5 py-2.5 text-sm font-bold text-berry-950 transition-all duration-500 ease-(--ease-silk) hover:bg-gold-200 active:scale-95 sm:inline-flex"
          >
            <WhatsAppIcon className="size-4" />
            Order now
          </a>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
