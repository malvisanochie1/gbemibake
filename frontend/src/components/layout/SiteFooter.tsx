import { BrandLogo } from '@/components/shared/BrandLogo';
import { CurrentYear } from '@/components/shared/CurrentYear';
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { SITE } from '@/config/site';
import { NAV_LINKS } from '@/content/navigation';
import { RANGE } from '@/content/products';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

export function SiteFooter() {
  return (
    <footer className="grain relative overflow-hidden border-t border-cream-50/10 bg-berry-950 px-[6%] pt-20 pb-10">
      <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <span className="inline-block rounded-3xl bg-cream-50 px-6 py-4 text-3xl">
            <BrandLogo showMotto />
          </span>
          <p className="mt-6 max-w-sm font-script text-3xl text-gold-300">{SITE.tagline}</p>
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-[0.25em] text-gold-300 uppercase">Explore</h2>
          <ul className="mt-5 space-y-3">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-cream-100/75 transition-colors duration-500 hover:text-cream-50"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-[0.25em] text-gold-300 uppercase">
            Place your order
          </h2>
          <a
            href={buildWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-3 font-display text-2xl font-bold text-cream-50 transition-colors duration-500 hover:text-gold-300"
          >
            <WhatsAppIcon className="size-6 text-gold-300" />
            {SITE.phoneDisplay}
          </a>
          <p className="mt-5 text-sm text-cream-100/60">
            {RANGE.map((category) => category.name).join(' · ')}
          </p>
        </div>
      </div>

      <div className="mx-auto mt-16 flex max-w-7xl flex-col gap-3 border-t border-cream-50/10 pt-8 text-xs text-cream-100/50 sm:flex-row sm:justify-between">
        <p>
          © <CurrentYear /> {SITE.name}. All rights reserved.
        </p>
        <p>{SITE.motto}</p>
      </div>
    </footer>
  );
}
