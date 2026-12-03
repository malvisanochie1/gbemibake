'use client';

import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { SITE } from '@/config/site';
import { NAV_LINKS } from '@/content/navigation';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

const subscribeNoop = () => () => {};

/** Rendered through a portal: the header's backdrop-filter would trap a fixed overlay. */
export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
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
        className="grid size-11 place-items-center rounded-full text-cream-50 glass transition-transform duration-500 active:scale-90 lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      {isClient
        ? createPortal(
            <AnimatePresence>
              {isOpen ? (
                <motion.div
                  key="mobile-menu"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed inset-0 z-[60] flex flex-col bg-berry-950/95 px-[6%] pt-6 pb-10 backdrop-blur-xl lg:hidden"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menu"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={close}
                      aria-label="Close menu"
                      className="grid size-11 place-items-center rounded-full text-cream-50 glass"
                    >
                      <X className="size-5" />
                    </button>
                  </div>
                  <nav aria-label="Mobile" className="mt-10 flex flex-col gap-2">
                    {NAV_LINKS.map((link, index) => (
                      <motion.a
                        key={link.href}
                        href={link.href}
                        onClick={close}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.7,
                          delay: 0.08 + index * 0.07,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="border-b border-cream-50/10 py-4 font-display text-4xl font-bold tracking-tight text-cream-50"
                      >
                        {link.label}
                      </motion.a>
                    ))}
                  </nav>
                  <a
                    href={buildWhatsAppLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto flex items-center justify-center gap-3 rounded-full bg-gold-300 py-4 text-base font-bold text-berry-950"
                  >
                    <WhatsAppIcon className="size-5" />
                    WhatsApp {SITE.phoneDisplay}
                  </a>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
