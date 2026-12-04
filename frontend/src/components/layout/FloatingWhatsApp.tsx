'use client';

import { usePathname } from 'next/navigation';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

/** Hidden where it would sit on top of the order form's action bar or the orders page. */
const HIDDEN_ON = ['/order', '/admin'];

export function FloatingWhatsApp() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  return (
    <a
      href={buildWhatsAppLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Order on WhatsApp"
      className="fixed right-[4%] bottom-5 z-40 grid size-14 place-items-center rounded-full bg-gold-300 text-berry-950 shadow-[0_18px_40px_-10px_rgb(255_217_119/0.7)] transition-transform duration-500 ease-(--ease-silk) hover:scale-105 active:scale-90 sm:bottom-8"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 animate-ping rounded-full bg-gold-300/40 [animation-duration:2.8s]"
      />
      <WhatsAppIcon className="relative size-7" />
    </a>
  );
}
