'use client';

import { QRCodeSVG } from 'qrcode.react';

import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

export function WhatsAppQrCode() {
  return (
    <QRCodeSVG
      value={buildWhatsAppLink()}
      size={208}
      level="H"
      marginSize={2}
      fgColor="#1f0104"
      bgColor="#fffaf4"
      title="Scan to chat with GbemiBakes on WhatsApp"
      className="mx-auto h-auto w-full max-w-[13rem]"
    />
  );
}
