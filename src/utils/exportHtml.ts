import {BRAND_INFO} from '../types/portfolio';
import type {PhotoItem} from '../types/portfolio';

export interface ExportLookbookPayload {
  photos: PhotoItem[];
  categories: string[];
  adminPin: string;
  customLogoUrl: string | null;
}

function escapeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

async function urlToOptimizedBase64(
  src: string,
  maxDimension = 1280,
  quality = 0.8,
): Promise<string> {
  if (src.startsWith('data:image/')) {
    // Already a data URL — re-compress gently only if very large
    if (src.length < 420_000) return src;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        let width = img.naturalWidth || 1000;
        let height = img.naturalHeight || 1000;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export async function buildStandaloneHtml(
  payload: ExportLookbookPayload,
): Promise<string> {
  const embeddedPhotos = await Promise.all(
    payload.photos.map(async (photo) => ({
      id: photo.id,
      title: photo.title,
      category: photo.category,
      aspect: photo.aspect,
      src: await urlToOptimizedBase64(photo.src, 1280, 0.8),
      createdAt: photo.createdAt,
    })),
  );

  const embeddedLogo = payload.customLogoUrl
    ? await urlToOptimizedBase64(payload.customLogoUrl, 400, 0.9)
    : null;

  const initialState = {
    brand: BRAND_INFO,
    categories: payload.categories,
    photos: embeddedPhotos,
    logo: embeddedLogo,
    pin: payload.adminPin || BRAND_INFO.defaultPin,
  };

  const serializedState = escapeJsonForScript(initialState);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#FAF7F2" />
  <title>${BRAND_INFO.name} — Digital Lookbook</title>
  <meta name="description" content="${BRAND_INFO.tagline}. Explore curated decoration setups by ${BRAND_INFO.name}, ${BRAND_INFO.location}." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --ivory: #FAF7F2;
      --linen: #F2ECE1;
      --sand: #E5DACB;
      --maroon: #5C1A24;
      --maroon-dark: #45121A;
      --gold: #C59B27;
      --gold-soft: #9E7B1C;
      --ink: #2B1D1A;
      --muted: #6C5A55;
      --wa: #1B6B43;
      --wa-hover: #145434;
      --font-display: "Cormorant Garamond", Georgia, serif;
      --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--ivory);
      color: var(--ink);
      font-family: var(--font-sans);
      -webkit-tap-highlight-color: transparent;
    }
    body { min-height: 100svh; display: flex; flex-direction: column; overflow-x: clip; }
    a, button { touch-action: manipulation; font-family: inherit; }
    .container { width: 100%; max-width: 72rem; margin: 0 auto; padding: 0 16px; }
    @media (min-width: 640px) { .container { padding: 0 24px; } }
    @media (min-width: 1024px) { .container { padding: 0 32px; } }

    /* Header */
    .header {
      position: sticky; top: 0; z-index: 30;
      height: 56px;
      background: rgba(250,247,242,0.95);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--sand);
    }
    @media (min-width: 640px) { .header { height: 62px; } }
    .header-inner {
      height: 100%;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .brand-btn {
      display: flex; align-items: center; gap: 10px;
      border: 0; background: transparent; padding: 4px 0; margin: 0;
      cursor: pointer; min-width: 0; text-align: left;
    }
    .brand-logo {
      width: 36px; height: 36px; border-radius: 999px; flex-shrink: 0;
      object-fit: cover; border: 1px solid rgba(197,155,39,0.6);
    }
    @media (min-width: 640px) { .brand-logo { width: 40px; height: 40px; } }
    .brand-name {
      font-family: var(--font-display);
      font-size: 1.24rem; font-weight: 600; line-height: 1;
      color: var(--maroon); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    @media (min-width: 640px) { .brand-name { font-size: 1.48rem; } }
    .wa-btn {
      display: inline-flex; align-items: center; gap: 6px;
      min-height: 38px; padding: 0 14px; border-radius: 999px;
      background: var(--wa); color: #fff; text-decoration: none;
      font-size: 0.78rem; font-weight: 600; white-space: nowrap; flex-shrink: 0;
      border: 0; cursor: pointer; transition: background 150ms ease;
    }
    .wa-btn:hover { background: var(--wa-hover); }
    .wa-label-full { display: none; }
    @media (min-width: 640px) {
      .wa-btn { min-height: 40px; padding: 0 16px; font-size: 0.8125rem; }
      .wa-label-short { display: none; }
      .wa-label-full { display: inline; }
    }

    /* Sticky Categories */
    .cats-bar {
      position: sticky; top: 56px; z-index: 20;
      background: rgba(250,247,242,0.95);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(229,218,203,0.85);
    }
    @media (min-width: 640px) { .cats-bar { top: 62px; } }
    .cats-scroll {
      display: flex; align-items: center; gap: 8px;
      width: fit-content; max-width: 100%; margin: 0 auto;
      overflow-x: auto; padding: 8px 0; scrollbar-width: none;
    }
    .cats-scroll::-webkit-scrollbar { display: none; }
    .cat-pill {
      display: inline-flex; align-items: center; gap: 6px;
      min-height: 34px; padding: 0 15px; border-radius: 999px;
      border: 1px solid #E2D5C3; background: rgba(242,236,225,0.7);
      color: var(--maroon); font-size: 0.8125rem; font-weight: 500;
      cursor: pointer; white-space: nowrap; flex-shrink: 0;
      transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
    }
    .cat-pill:hover { background: #EAE0D1; border-color: rgba(197,155,39,0.6); }
    .cat-pill.active { background: var(--maroon); color: var(--ivory); border-color: var(--maroon); }
    .cat-count { font-size: 0.7rem; opacity: 0.72; font-variant-numeric: tabular-nums; }

    /* Main */
    main { flex: 1; padding: 16px 0 28px; }
    @media (min-width: 640px) { main { padding: 24px 0 36px; } }
    .masthead {
      display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
      border-bottom: 1px solid rgba(229,218,203,0.8); padding-bottom: 10px; margin-bottom: 18px;
    }
    .tagline {
      font-family: var(--font-display); font-style: italic;
      font-size: 1.05rem; color: var(--maroon); margin: 0;
    }
    @media (min-width: 640px) { .tagline { font-size: 1.18rem; } }
    .setup-count { font-size: 0.75rem; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

    /* Masonry Grid */
    .grid { column-count: 2; column-gap: 14px; }
    @media (min-width: 768px) { .grid { column-count: 3; column-gap: 20px; } }
    @media (min-width: 1024px) { .grid { column-gap: 24px; } }
    .card {
      break-inside: avoid; margin-bottom: 16px;
      background: #fff; border: 1px solid var(--sand); border-radius: 12px;
      overflow: hidden; transition: border-color 180ms ease, box-shadow 180ms ease;
    }
    @media (min-width: 640px) { .card { margin-bottom: 22px; } }
    .card:hover { border-color: rgba(197,155,39,0.75); box-shadow: 0 10px 28px -14px rgba(92,26,36,0.22); }
    .card-media-wrap { position: relative; background: var(--linen); overflow: hidden; }
    .card-media-btn { display: block; width: 100%; border: 0; padding: 0; margin: 0; background: transparent; cursor: pointer; }
    .card-img { display: block; width: 100%; object-fit: cover; transition: transform 280ms ease; }
    .card:hover .card-img { transform: scale(1.03); }
    .aspect-portrait { aspect-ratio: 3 / 4; }
    .aspect-landscape { aspect-ratio: 4 / 3; }
    .aspect-square { aspect-ratio: 1 / 1; }
    .card-meta { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 10px 12px; cursor: pointer; }
    @media (min-width: 640px) { .card-meta { padding: 12px 16px; } }
    .card-cat { display: block; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.06em; color: var(--gold-soft); }
    .card-title {
      margin: 2px 0 0; font-family: var(--font-display);
      font-size: 1.06rem; font-weight: 600; line-height: 1.25; color: var(--ink);
    }
    @media (min-width: 640px) { .card-title { font-size: 1.22rem; } }
    .card-actions {
      position: absolute; top: 8px; left: 8px; right: 8px; display: flex; gap: 6px; z-index: 5;
    }
    .mini-btn {
      min-height: 30px; padding: 0 10px; border-radius: 999px; border: 0;
      font-size: 0.72rem; font-weight: 600; cursor: pointer;
      color: #fff; background: rgba(92,26,36,0.92);
    }
    .mini-btn.edit { background: rgba(43,29,26,0.88); }
    .empty { text-align: center; padding: 64px 20px; }
    .empty-rule { width: 48px; height: 1px; background: var(--gold); margin: 0 auto 14px; }
    .empty-title { font-family: var(--font-display); font-size: 1.55rem; font-weight: 600; color: var(--maroon); margin: 0; }
    .empty-sub { font-size: 0.875rem; color: var(--muted); margin: 8px 0 18px; }
    .btn-outline {
      min-height: 38px; padding: 0 18px; border-radius: 999px;
      border: 1px solid rgba(92,26,36,0.3); background: #fff; color: var(--maroon);
      font-size: 0.8rem; font-weight: 600; cursor: pointer;
    }
    .btn-primary {
      min-height: 42px; padding: 0 20px; border-radius: 999px;
      border: 0; background: var(--maroon); color: var(--ivory);
      font-size: 0.85rem; font-weight: 600; cursor: pointer;
    }
    .btn-primary:hover { background: var(--maroon-dark); }

    /* Footer */
    footer {
      border-top: 1px solid var(--sand); background: var(--ivory);
      padding: 18px 0; text-align: center; font-size: 0.76rem; color: var(--muted);
    }
    footer a { color: var(--maroon); text-decoration: none; font-weight: 500; }
    footer a:hover { text-decoration: underline; }
    .footer-admin-bar { margin-top: 10px; display: inline-flex; gap: 8px; flex-wrap: wrap; justify-content: center; }

    /* Lightbox */
    .lightbox {
      position: fixed; inset: 0; z-index: 60;
      display: none; flex-direction: column;
      background: rgba(22,10,12,0.96); backdrop-filter: blur(6px);
      color: var(--ivory); user-select: none;
    }
    .lightbox.open { display: flex; }
    .lb-top {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .lb-cat { font-size: 0.72rem; color: #E5C97B; font-weight: 600; letter-spacing: 0.05em; }
    .lb-title { margin: 2px 0 0; font-family: var(--font-display); font-size: 1.25rem; font-weight: 600; }
    .lb-controls { display: flex; align-items: center; gap: 6px; }
    .lb-icon-btn {
      width: 40px; height: 40px; border-radius: 999px; border: 0;
      background: rgba(255,255,255,0.12); color: #fff; font-size: 1.15rem;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .lb-stage {
      position: relative; flex: 1; overflow: hidden;
      display: flex; align-items: center; justify-content: center; padding: 12px;
    }
    .lb-img {
      max-width: 100%; max-height: 100%; border-radius: 8px;
      object-fit: contain; transition: transform 180ms ease;
    }
    .lb-arrow {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 44px; height: 44px; border-radius: 999px; border: 0;
      background: rgba(0,0,0,0.45); color: #fff; font-size: 1.5rem;
      cursor: pointer; z-index: 2;
    }
    .lb-arrow.prev { left: 12px; }
    .lb-arrow.next { right: 12px; }
    .lb-bottom {
      padding: 12px 16px max(14px, env(safe-area-inset-bottom));
      border-top: 1px solid rgba(255,255,255,0.1);
      display: flex; justify-content: center;
    }
    .lb-wa {
      width: 100%; max-width: 360px; min-height: 46px;
      justify-content: center; font-size: 0.875rem; padding: 0 20px;
    }

    /* Admin Modal */
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 70;
      display: none; align-items: flex-end; justify-content: center;
      background: rgba(28,13,15,0.58); backdrop-filter: blur(4px);
    }
    @media (min-width: 640px) { .modal-backdrop { align-items: center; padding: 16px; } }
    .modal-backdrop.open { display: flex; }
    .modal {
      width: 100%; max-width: 32rem; max-height: 90svh;
      display: flex; flex-direction: column; overflow: hidden;
      background: var(--ivory); border: 1px solid var(--sand);
      border-radius: 22px 22px 0 0; box-shadow: 0 24px 60px rgba(0,0,0,0.3);
    }
    @media (min-width: 640px) { .modal { border-radius: 16px; } }
    .modal-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 18px; border-bottom: 1px solid var(--sand); background: rgba(255,255,255,0.7);
    }
    .modal-head h2 { margin: 0; font-family: var(--font-display); font-size: 1.35rem; color: var(--maroon); }
    .modal-body { flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 16px; }
    .modal-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 12px 18px max(12px, env(safe-area-inset-bottom));
      border-top: 1px solid var(--sand); background: rgba(255,255,255,0.85);
    }
    .field-label { display: block; font-size: 0.75rem; font-weight: 600; color: var(--maroon); margin-bottom: 6px; }
    .input, .select {
      width: 100%; min-height: 40px; padding: 0 12px; border-radius: 10px;
      border: 1px solid #D8C8B4; background: #fff; color: var(--ink); font-size: 0.85rem;
    }
    .row { display: flex; gap: 8px; }
    .row > .input { flex: 1; }
    .error { color: #8B1E24; font-size: 0.75rem; font-weight: 500; margin-top: 4px; }
    .chip-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      display: inline-flex; align-items: center; border-radius: 999px;
      border: 1px solid #E2D5C3; background: #fff; color: var(--maroon);
      font-size: 0.75rem; font-weight: 500; min-height: 32px; overflow: hidden;
    }
    .chip.active { background: var(--maroon); color: var(--ivory); border-color: var(--maroon); }
    .chip button { border: 0; background: transparent; color: inherit; cursor: pointer; padding: 6px 10px; font-size: 0.75rem; }
    .chip .chip-x { padding: 6px 8px 6px 2px; opacity: 0.8; }
    .drop-zone {
      width: 100%; padding: 20px 14px; border-radius: 14px;
      border: 2px dashed rgba(197,155,39,0.65); background: #fff;
      color: var(--maroon); text-align: center; cursor: pointer; font-weight: 600; font-size: 0.85rem;
    }
    .staged-item {
      display: flex; align-items: center; gap: 10px; padding: 8px;
      border: 1px solid var(--sand); border-radius: 10px; background: #fff;
    }
    .staged-thumb { width: 48px; height: 48px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
    .export-box {
      padding: 12px; border-radius: 12px; border: 1px solid rgba(197,155,39,0.5);
      background: rgba(242,236,225,0.65);
    }
    .toast {
      position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 80;
      padding: 8px 16px; border-radius: 999px; background: var(--maroon); color: var(--ivory);
      font-size: 0.76rem; font-weight: 500; white-space: nowrap; display: none;
      box-shadow: 0 8px 24px rgba(0,0,0,0.22);
    }
    .toast.show { display: block; }
  </style>
</head>
<body>
  <header class="header">
    <div class="container header-inner">
      <button type="button" class="brand-btn" id="brandTrigger" aria-label="${BRAND_INFO.name}">
        <span id="logoSlot"></span>
        <span class="brand-name">${BRAND_INFO.name}</span>
      </button>
      <a class="wa-btn" id="headerWaBtn" target="_blank" rel="noopener noreferrer">
        <span class="wa-label-short">WhatsApp</span>
        <span class="wa-label-full">WhatsApp Us</span>
      </a>
    </div>
  </header>

  <nav class="cats-bar" aria-label="Event categories">
    <div class="container">
      <div class="cats-scroll" id="catsBar"></div>
    </div>
  </nav>

  <main>
    <div class="container">
      <div class="masthead">
        <p class="tagline">${BRAND_INFO.tagline}</p>
        <span class="setup-count" id="setupCount"></span>
      </div>
      <div id="galleryMount"></div>
    </div>
  </main>

  <footer>
    <div class="container">
      <div id="footerLine"></div>
      <div class="footer-admin-bar" id="footerAdminBar" style="display:none;">
        <button type="button" class="btn-outline" id="openAdminBtn">Manage Lookbook</button>
      </div>
    </div>
  </footer>

  <!-- Lightbox -->
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true">
    <div class="lb-top">
      <div style="min-width:0;">
        <div class="lb-cat" id="lbCat"></div>
        <h2 class="lb-title" id="lbTitle"></h2>
      </div>
      <div class="lb-controls">
        <button type="button" class="lb-icon-btn" id="lbZoomBtn" aria-label="Toggle zoom">+</button>
        <button type="button" class="lb-icon-btn" id="lbCloseBtn" aria-label="Close">&times;</button>
      </div>
    </div>
    <div class="lb-stage" id="lbStage">
      <button type="button" class="lb-arrow prev" id="lbPrevBtn" aria-label="Previous">&lsaquo;</button>
      <img class="lb-img" id="lbImg" alt="" />
      <button type="button" class="lb-arrow next" id="lbNextBtn" aria-label="Next">&rsaquo;</button>
    </div>
    <div class="lb-bottom">
      <a class="wa-btn lb-wa" id="lbWaBtn" target="_blank" rel="noopener noreferrer">
        Ask Price for This Setup on WhatsApp
      </a>
    </div>
  </div>

  <!-- Admin Modal (Hidden unless ?admin=true or 5 quick logo taps) -->
  <div class="modal-backdrop" id="adminModal" role="dialog" aria-modal="true">
    <div class="modal">
      <div class="modal-head">
        <h2 id="adminTitle">Owner Access</h2>
        <button type="button" class="btn-outline" id="adminCloseBtn" style="min-height:32px;padding:0 12px;">Close</button>
      </div>
      <div class="modal-body" id="adminBody"></div>
      <div class="modal-foot" id="adminFoot" style="display:none;"></div>
    </div>
  </div>

  <div class="toast" id="toast" role="status"></div>

  <script id="LOOKBOOK_DATA" type="application/json">${serializedState}</script>
  <script>
    (function () {
      const DATA = JSON.parse(document.getElementById('LOOKBOOK_DATA').textContent);
      const state = {
        brand: DATA.brand,
        categories: Array.isArray(DATA.categories) ? DATA.categories.slice() : ['Wedding','Haldi','Mehndi','Reception','Birthday'],
        photos: Array.isArray(DATA.photos) ? DATA.photos.slice() : [],
        logo: DATA.logo || null,
        pin: String(DATA.pin || '1999'),
        activeCategory: 'All',
        lightboxIndex: null,
        zoom: 1,
        adminUnlocked: false,
        manageMode: false,
        defaultUploadCat: (DATA.categories && DATA.categories[0]) || 'Wedding',
        pending: []
      };

      const el = (id) => document.getElementById(id);
      let toastTimer = null;
      function showToast(msg) {
        const t = el('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
      }

      function waUrl(text) {
        return 'https://wa.me/' + state.brand.whatsappDigits + '?text=' + encodeURIComponent(text);
      }

      function renderLogo() {
        const slot = el('logoSlot');
        if (state.logo) {
          slot.innerHTML = '<img class="brand-logo" src="' + state.logo.replace(/"/g, '') + '" alt="' + state.brand.name + ' logo" />';
        } else {
          slot.innerHTML = '<svg class="brand-logo" viewBox="0 0 64 64" role="img" aria-label="' + state.brand.name + '"><circle cx="32" cy="32" r="30.5" fill="#5C1A24" stroke="#C59B27" stroke-width="1.5"/><circle cx="32" cy="32" r="25.5" fill="none" stroke="#C59B27" stroke-width="0.9"/><path d="M17 24 C22 18,27 14,32 11 C37 14,42 18,47 24" fill="none" stroke="#C59B27" stroke-width="1.25" stroke-linecap="round"/><text x="32" y="40.5" text-anchor="middle" fill="#FAF7F2" style="font-family:Cormorant Garamond,Georgia,serif;font-size:27px;font-weight:600">A</text><path d="M20 47.5 Q32 52.5 44 47.5" fill="none" stroke="#C59B27" stroke-width="1.15" stroke-linecap="round"/></svg>';
        }
      }

      function getFiltered() {
        if (state.activeCategory === 'All') return state.photos;
        return state.photos.filter((p) => p.category === state.activeCategory);
      }

      function renderCategories() {
        const bar = el('catsBar');
        bar.innerHTML = '';
        const list = ['All'].concat(state.categories);
        list.forEach((cat) => {
          const count = cat === 'All' ? state.photos.length : state.photos.filter((p) => p.category === cat).length;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cat-pill' + (state.activeCategory === cat ? ' active' : '');
          btn.innerHTML = '<span></span>' + (count > 0 ? '<span class="cat-count">' + count + '</span>' : '');
          btn.firstChild.textContent = cat;
          btn.addEventListener('click', () => {
            state.activeCategory = cat;
            renderCategories();
            renderGallery();
          });
          bar.appendChild(btn);
        });
      }

      function renderGallery() {
        const items = getFiltered();
        el('setupCount').textContent = items.length + (items.length === 1 ? ' Setup' : ' Setups');
        const mount = el('galleryMount');
        mount.innerHTML = '';
        if (items.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'empty';
          empty.innerHTML = '<div class="empty-rule"></div><p class="empty-title">No ' + (state.activeCategory === 'All' ? '' : state.activeCategory + ' ') + 'photos yet</p><p class="empty-sub">New event setups will appear here soon.</p>';
          if (state.activeCategory !== 'All') {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'btn-outline'; b.textContent = 'Show All';
            b.addEventListener('click', () => { state.activeCategory = 'All'; renderCategories(); renderGallery(); });
            empty.appendChild(b);
          }
          mount.appendChild(empty);
          return;
        }
        const grid = document.createElement('div');
        grid.className = 'grid';
        items.forEach((photo, idx) => {
          const card = document.createElement('article');
          card.className = 'card';
          const wrap = document.createElement('div');
          wrap.className = 'card-media-wrap';

          const mbtn = document.createElement('button');
          mbtn.type = 'button'; mbtn.className = 'card-media-btn';
          const img = document.createElement('img');
          img.className = 'card-img aspect-' + (photo.aspect || 'portrait');
          img.src = photo.src; img.alt = photo.title + ' — ' + photo.category;
          img.loading = 'lazy';
          mbtn.appendChild(img);
          mbtn.addEventListener('click', () => openLightbox(idx));
          wrap.appendChild(mbtn);

          if (state.adminUnlocked && state.manageMode) {
            const acts = document.createElement('div');
            acts.className = 'card-actions';
            const del = document.createElement('button');
            del.type = 'button'; del.className = 'mini-btn'; del.textContent = 'Remove';
            del.addEventListener('click', (e) => {
              e.stopPropagation();
              state.photos = state.photos.filter((p) => p.id !== photo.id);
              renderCategories(); renderGallery();
              showToast('Removed "' + photo.title + '"');
            });
            acts.appendChild(del);
            wrap.appendChild(acts);
          }

          const meta = document.createElement('button');
          meta.type = 'button'; meta.className = 'card-meta';
          const cEl = document.createElement('span'); cEl.className = 'card-cat'; cEl.textContent = photo.category;
          const tEl = document.createElement('h2'); tEl.className = 'card-title'; tEl.textContent = photo.title;
          meta.appendChild(cEl); meta.appendChild(tEl);
          meta.addEventListener('click', () => openLightbox(idx));

          card.appendChild(wrap);
          card.appendChild(meta);
          grid.appendChild(card);
        });
        mount.appendChild(grid);
      }

      function renderFooter() {
        const line = el('footerLine');
        line.innerHTML = state.brand.name + ' &bull; ' + state.brand.location + ' &bull; <a href="tel:' + state.brand.phoneDisplay.replace(/\\s+/g,'') + '">' + state.brand.phoneDisplay + '</a>';
        el('footerAdminBar').style.display = state.adminUnlocked ? 'inline-flex' : 'none';
      }

      function openLightbox(idx) {
        state.lightboxIndex = idx;
        state.zoom = 1;
        updateLightbox();
        el('lightbox').classList.add('open');
        document.body.style.overflow = 'hidden';
      }
      function closeLightbox() {
        state.lightboxIndex = null;
        el('lightbox').classList.remove('open');
        document.body.style.overflow = '';
      }
      function updateLightbox() {
        const items = getFiltered();
        const photo = items[state.lightboxIndex];
        if (!photo) return closeLightbox();
        el('lbCat').textContent = photo.category + ' · ' + (state.lightboxIndex + 1) + ' / ' + items.length;
        el('lbTitle').textContent = photo.title;
        const img = el('lbImg');
        img.src = photo.src; img.alt = photo.title;
        img.style.transform = 'scale(' + state.zoom + ')';
        el('lbZoomBtn').textContent = state.zoom > 1 ? '−' : '+';
        el('lbPrevBtn').style.display = items.length > 1 ? 'block' : 'none';
        el('lbNextBtn').style.display = items.length > 1 ? 'block' : 'none';
        el('lbWaBtn').href = waUrl('Hello ' + state.brand.name + '! I saw the "' + photo.title + '" (' + photo.category + ') setup in your digital lookbook and would like to ask the price and availability.');
      }
      el('lbCloseBtn').addEventListener('click', closeLightbox);
      el('lbZoomBtn').addEventListener('click', () => { state.zoom = state.zoom > 1 ? 1 : 2; updateLightbox(); });
      el('lbPrevBtn').addEventListener('click', () => { const n = getFiltered().length; state.zoom = 1; state.lightboxIndex = (state.lightboxIndex - 1 + n) % n; updateLightbox(); });
      el('lbNextBtn').addEventListener('click', () => { const n = getFiltered().length; state.zoom = 1; state.lightboxIndex = (state.lightboxIndex + 1) % n; updateLightbox(); });
      let touchX = null;
      el('lbStage').addEventListener('touchstart', (e) => { if (e.touches.length === 1) touchX = e.touches[0].clientX; });
      el('lbStage').addEventListener('touchend', (e) => {
        if (touchX === null || state.zoom > 1) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        const n = getFiltered().length;
        if (Math.abs(dx) > 48 && n > 1) {
          state.lightboxIndex = dx < 0 ? (state.lightboxIndex + 1) % n : (state.lightboxIndex - 1 + n) % n;
          updateLightbox();
        }
      });

      // Secret admin trigger: ?admin=true OR 5 quick logo taps
      let tapCount = 0; let tapTimer = null;
      el('brandTrigger').addEventListener('click', () => {
        tapCount += 1;
        clearTimeout(tapTimer);
        if (tapCount >= 5) {
          tapCount = 0;
          openAdminModal();
          return;
        }
        tapTimer = setTimeout(() => { tapCount = 0; }, 2200);
      });
      el('openAdminBtn').addEventListener('click', openAdminModal);
      el('adminCloseBtn').addEventListener('click', () => el('adminModal').classList.remove('open'));

      function openAdminModal() {
        el('adminModal').classList.add('open');
        renderAdminModal();
      }

      function compressFile(file, maxDim, qual) {
        return new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onerror = reject;
          r.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
              let w = img.naturalWidth, h = img.naturalHeight;
              const ratio = w / h;
              const aspect = ratio > 1.15 ? 'landscape' : ratio < 0.88 ? 'portrait' : 'square';
              if (w > maxDim || h > maxDim) {
                if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
                else { w = Math.round(w * maxDim / h); h = maxDim; }
              }
              const c = document.createElement('canvas'); c.width = w; c.height = h;
              c.getContext('2d').drawImage(img, 0, 0, w, h);
              resolve({ dataUrl: c.toDataURL('image/jpeg', qual), aspect });
            };
            img.src = r.result;
          };
          r.readAsDataURL(file);
        });
      }

      function exportSelfHtml() {
        const clone = document.documentElement.cloneNode(true);
        const newPayload = {
          brand: state.brand,
          categories: state.categories,
          photos: state.photos,
          logo: state.logo,
          pin: state.pin
        };
        const safe = JSON.stringify(newPayload).replace(/</g,'\\\\u003c').replace(/>/g,'\\\\u003e').replace(/&/g,'\\\\u0026');
        const dataEl = clone.querySelector('#LOOKBOOK_DATA');
        if (dataEl) dataEl.textContent = safe;
        const modal = clone.querySelector('#adminModal'); if (modal) modal.classList.remove('open');
        const lb = clone.querySelector('#lightbox'); if (lb) lb.classList.remove('open');
        const bar = clone.querySelector('#footerAdminBar'); if (bar) bar.style.display = 'none';
        const html = '<!doctype html>\\n' + clone.outerHTML;
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'index.html';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        showToast('Downloaded updated index.html');
      }

      function renderAdminModal() {
        const title = el('adminTitle');
        const body = el('adminBody');
        const foot = el('adminFoot');
        body.innerHTML = '';
        foot.innerHTML = '';

        if (!state.adminUnlocked) {
          title.textContent = 'Owner Access';
          foot.style.display = 'none';
          const f = document.createElement('form');
          f.innerHTML = '<label class="field-label">Enter Admin PIN</label><input type="password" inputmode="numeric" class="input" id="pinField" placeholder="PIN" autofocus /><div class="error" id="pinErr"></div><div style="margin-top:14px;"><button type="submit" class="btn-primary" style="width:100%;">Unlock</button></div>';
          f.addEventListener('submit', (e) => {
            e.preventDefault();
            if (el('pinField').value.trim() === state.pin) {
              state.adminUnlocked = true;
              renderFooter();
              renderAdminModal();
            } else {
              el('pinErr').textContent = 'Incorrect PIN.';
            }
          });
          body.appendChild(f);
          return;
        }

        title.textContent = 'Manage Lookbook';
        foot.style.display = 'flex';

        // Categories
        const catSec = document.createElement('div');
        const cl = document.createElement('span'); cl.className = 'field-label'; cl.textContent = 'Categories';
        catSec.appendChild(cl);
        const wrap = document.createElement('div'); wrap.className = 'chip-wrap';
        state.categories.forEach((c) => {
          const ch = document.createElement('div');
          ch.className = 'chip' + (state.defaultUploadCat === c ? ' active' : '');
          const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
          b.addEventListener('click', () => { state.defaultUploadCat = c; renderAdminModal(); });
          ch.appendChild(b);
          if (state.categories.length > 1) {
            const x = document.createElement('button'); x.type = 'button'; x.className = 'chip-x'; x.innerHTML = '&times;';
            x.addEventListener('click', () => {
              state.categories = state.categories.filter((k) => k !== c);
              state.photos = state.photos.map((p) => p.category === c ? Object.assign({}, p, { category: state.categories[0] }) : p);
              if (state.defaultUploadCat === c) state.defaultUploadCat = state.categories[0];
              if (state.activeCategory === c) state.activeCategory = 'All';
              renderCategories(); renderGallery(); renderAdminModal();
            });
            ch.appendChild(x);
          }
          wrap.appendChild(ch);
        });
        catSec.appendChild(wrap);
        const cf = document.createElement('form'); cf.className = 'row'; cf.style.marginTop = '8px';
        cf.innerHTML = '<input class="input" id="newCatInput" placeholder="New category (e.g. Sangeet)" maxlength="24" /><button type="submit" class="btn-outline">Add</button>';
        cf.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = el('newCatInput').value.trim();
          if (!v || v.toLowerCase() === 'all' || state.categories.some((k) => k.toLowerCase() === v.toLowerCase())) return;
          state.categories.push(v);
          state.defaultUploadCat = v;
          renderCategories(); renderAdminModal();
        });
        catSec.appendChild(cf);
        body.appendChild(catSec);

        // Upload Photos
        const upSec = document.createElement('div');
        const finp = document.createElement('input'); finp.type = 'file'; finp.accept = 'image/*'; finp.multiple = true; finp.style.display = 'none';
        finp.addEventListener('change', async (e) => {
          const files = Array.from(e.target.files || []);
          for (const file of files) {
            const res = await compressFile(file, 1280, 0.8);
            const clean = file.name.replace(/\\.[^.]+$/,'').replace(/[_-]+/g,' ').trim().split(/\\s+/).slice(0,3).join(' ') || 'Event Setup';
            state.photos.unshift({ id: 'p-' + Date.now() + '-' + Math.random().toString(36).slice(2,7), title: clean, category: state.defaultUploadCat, src: res.dataUrl, aspect: res.aspect, createdAt: Date.now() });
          }
          renderCategories(); renderGallery(); renderAdminModal();
          if (files.length) showToast('Added ' + files.length + ' photo(s)');
        });
        const dz = document.createElement('button'); dz.type = 'button'; dz.className = 'drop-zone'; dz.textContent = '+ Upload Photos to "' + state.defaultUploadCat + '"';
        dz.addEventListener('click', () => finp.click());
        upSec.appendChild(finp); upSec.appendChild(dz);
        body.appendChild(upSec);

        // Edit existing photos
        if (state.photos.length > 0) {
          const edSec = document.createElement('div');
          const elbl = document.createElement('span'); elbl.className = 'field-label'; elbl.textContent = 'Edit Photos (' + state.photos.length + ')';
          edSec.appendChild(elbl);
          const list = document.createElement('div'); list.style.display = 'flex'; list.style.flexDirection = 'column'; list.style.gap = '8px'; list.style.maxHeight = '190px'; list.style.overflowY = 'auto';
          state.photos.forEach((p) => {
            const row = document.createElement('div'); row.className = 'staged-item';
            const th = document.createElement('img'); th.className = 'staged-thumb'; th.src = p.src;
            const fields = document.createElement('div'); fields.style.flex = '1'; fields.style.display = 'flex'; fields.style.flexDirection = 'column'; fields.style.gap = '4px';
            const ti = document.createElement('input'); ti.className = 'input'; ti.style.minHeight = '30px'; ti.value = p.title;
            ti.addEventListener('input', () => { p.title = ti.value; renderGallery(); });
            const sel = document.createElement('select'); sel.className = 'select'; sel.style.minHeight = '28px';
            state.categories.forEach((c) => { const o = document.createElement('option'); o.value = c; o.textContent = c; if (c === p.category) o.selected = true; sel.appendChild(o); });
            sel.addEventListener('change', () => { p.category = sel.value; renderCategories(); renderGallery(); });
            fields.appendChild(ti); fields.appendChild(sel);
            const del = document.createElement('button'); del.type = 'button'; del.className = 'btn-outline'; del.style.minHeight = '30px'; del.style.padding = '0 10px'; del.textContent = 'Delete';
            del.addEventListener('click', () => { state.photos = state.photos.filter((x) => x.id !== p.id); renderCategories(); renderGallery(); renderAdminModal(); });
            row.appendChild(th); row.appendChild(fields); row.appendChild(del);
            list.appendChild(row);
          });
          edSec.appendChild(list);
          body.appendChild(edSec);
        }

        // Export HTML box
        const ex = document.createElement('div'); ex.className = 'export-box';
        ex.innerHTML = '<div style="font-size:0.75rem;color:#5C1A24;font-weight:600;margin-bottom:6px;">Save Permanently for All Customers</div><p style="font-size:0.72rem;color:#6C5A55;margin:0 0 10px;">Downloads a single index.html with all photos and categories embedded. Upload it to Netlify or Vercel so everyone sees your updates.</p>';
        const exBtn = document.createElement('button'); exBtn.type = 'button'; exBtn.className = 'btn-primary'; exBtn.style.width = '100%'; exBtn.textContent = 'Download Updated Website (index.html)';
        exBtn.addEventListener('click', exportSelfHtml);
        ex.appendChild(exBtn);
        body.appendChild(ex);

        // Foot buttons
        const lockBtn = document.createElement('button'); lockBtn.type = 'button'; lockBtn.className = 'btn-outline'; lockBtn.textContent = 'Lock Admin';
        lockBtn.addEventListener('click', () => { state.adminUnlocked = false; state.manageMode = false; renderFooter(); renderGallery(); el('adminModal').classList.remove('open'); });
        const editBtn = document.createElement('button'); editBtn.type = 'button'; editBtn.className = 'btn-outline'; editBtn.textContent = state.manageMode ? 'Done Editing' : 'Edit on Grid';
        editBtn.addEventListener('click', () => { state.manageMode = !state.manageMode; renderGallery(); renderAdminModal(); });
        foot.appendChild(lockBtn); foot.appendChild(editBtn);
      }

      // Init
      el('headerWaBtn').href = waUrl('Hello ' + state.brand.name + '! I would like to inquire about decoration packages and availability.');
      renderLogo();
      renderCategories();
      renderGallery();
      renderFooter();

      if (new URLSearchParams(window.location.search).get('admin') === 'true') {
        openAdminModal();
      }
    })();
  </script>
</body>
</html>`;
}

export function triggerHtmlDownload(html: string, filename = 'index.html'): void {
  const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}
