import {BRAND_INFO} from '../types/portfolio';
import type {PhotoItem} from '../types/portfolio';

export function buildGeneralWhatsAppUrl(): string {
  const message = `Hello ${BRAND_INFO.name}! I would like to inquire about decoration packages and availability for my upcoming event.`;
  return `https://wa.me/${BRAND_INFO.whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export function buildPhotoWhatsAppUrl(photo: PhotoItem): string {
  const message = `Hello ${BRAND_INFO.name}! I saw the "${photo.title}" (${photo.category}) setup in your digital lookbook and would like to ask the price and availability.`;
  return `https://wa.me/${BRAND_INFO.whatsappDigits}?text=${encodeURIComponent(message)}`;
}
