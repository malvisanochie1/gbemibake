'use client';

import { Menu, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { SITE } from '@/config/site';
import { NAV_LINKS } from '@/content/navigation';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

const subscribeNoop = () => () => {};

/** Rendered through a portal so it always covers the whole screen, whatever the header does. */
export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const close = () => setIsOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open menu"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        className="grid size-11 place-items-center rounded-full border border-cream-50/15 bg-cream-50/10 text-cream-50 transition-transform duration-500 active:scale-90 lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      {isClient
        ? createPortal(
            <div
              id="mobile-menu"
              data-open={isOpen}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              aria-hidden={!isOpen}
              inert={!isOpen}
              className="mobile-menu fixed inset-0 z-60 flex flex-col bg-berry-950 px-[6%] pt-4 pb-10 lg:hidden"
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close menu"
                  className="grid size-11 place-items-center rounded-full border border-cream-50/15 bg-cream-50/10 text-cream-50 transition-transform duration-500 active:scale-90"
                >
                  <X className="size-5" />
                </button>
              </div>
              <nav aria-label="Mobile" className="mt-10 flex flex-col gap-2">
                {NAV_LINKS.map((link, index) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={close}
                    style={{ '--link-index': index } as CSSProperties}
                    className="mobile-menu__link border-b border-cream-50/10 py-4 font-display text-4xl font-bold tracking-tight text-cream-50"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <a
                href="/order"
                onClick={close}
                className="mt-auto flex items-center justify-center gap-3 rounded-full bg-gold-300 py-4 text-base font-bold text-berry-950"
              >
                <ShoppingBag className="size-5" />
                Build your order
              </a>
              <a
                href={buildWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-3 rounded-full border border-cream-50/20 py-4 text-base font-bold text-cream-50"
              >
                <WhatsAppIcon className="size-5" />
                WhatsApp {SITE.phoneDisplay}
              </a>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
