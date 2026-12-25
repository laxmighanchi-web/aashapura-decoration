import type { PhotoItem } from '../types/portfolio';

// Yeh code src/assets/images folder ki SAARI photos ko apne aap load kar lega
const imageModules = import.meta.glob<string>(
  '../assets/images/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' }
);

export const DEFAULT_PHOTOS: PhotoItem[] = Object.entries(imageModules).map(
  ([path, src], index) => {
    const fileName = path.split('/').pop() || `photo-${index + 1}`;
    const lowerName = fileName.toLowerCase();

    // Naam ke hisaab se category auto-detect (baaki sab 'Wedding' me jayengi)
    let category: PhotoItem['category'] = 'Wedding';
    if (lowerName.includes('haldi')) category = 'Haldi';
    else if (lowerName.includes('mehndi') || lowerName.includes('mehendi')) category = 'Mehndi';
    else if (lowerName.includes('reception')) category = 'Reception';
    else if (lowerName.includes('birthday')) category = 'Birthday';

    // File name se clean title ban jayega
    const cleanTitle = fileName
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    return {
      id: `auto-photo-${index + 1}`,
      title: cleanTitle,
      category,
      src,
      aspect: 'portrait',
      createdAt: 1734770000000 + index,
    };
  }
);
