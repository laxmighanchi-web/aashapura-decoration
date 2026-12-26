import {useEffect, useMemo, useState, useCallback} from 'react';
import {DEFAULT_PHOTOS} from './data/defaultPhotos';
import {BRAND_INFO, DEFAULT_DECOR_CATEGORIES} from './types/portfolio';
import type {FilterOption, PhotoItem} from './types/portfolio';
import {
  deleteCustomPhoto,
  loadAdminPin,
  loadCustomCategories,
  loadCustomLogo,
  loadCustomPhotos,
  loadHiddenDefaultIds,
  loadPhotoOverrides,
  saveAdminPin,
  saveCustomCategories,
  saveCustomLogo,
  saveCustomPhoto,
  saveHiddenDefaultIds,
  savePhotoOverrides,
} from './utils/storage';
import type {PhotoOverride} from './utils/storage';
import {buildStandaloneHtml, triggerHtmlDownload} from './utils/exportHtml';
import {Header} from './components/Header';
import {CategoryFilterBar} from './components/CategoryFilterBar';
import {PhotoGrid} from './components/PhotoGrid';
import {Lightbox} from './components/Lightbox';
import {AdminUploadModal} from './components/AdminUploadModal';
import {Footer} from './components/Footer';

export default function App() {
  const [activeCategory, setActiveCategory] = useState<FilterOption>('All');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [customPhotos, setCustomPhotos] = useState<PhotoItem[]>([]);
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, PhotoOverride>>({});
  const [hiddenDefaultIds, setHiddenDefaultIds] = useState<string[]>([]);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [adminPin, setAdminPin] = useState<string>(BRAND_INFO.defaultPin);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [isManageMode, setIsManageMode] = useState(false);
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    let active = true;
    const loadedCats = loadCustomCategories();
    setCustomCategories(loadedCats);
    saveCustomCategories(loadedCats);
    setHiddenDefaultIds(loadHiddenDefaultIds());
    setPhotoOverrides(loadPhotoOverrides());
    setAdminPin(loadAdminPin());

    Promise.all([loadCustomPhotos(), loadCustomLogo()]).then(([photos, logo]) => {
      if (!active) return;
      setCustomPhotos(photos);
      setCustomLogoUrl(logo);
    });

    // Secret URL trigger: ?admin=true
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === 'true') {
      setIsAdminOpen(true);
    }

    return () => {
      active = false;
    };
  }, []);

  const decorCategories = useMemo(() => {
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const cat of [...DEFAULT_DECOR_CATEGORIES, ...customCategories]) {
      const key = cat.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      combined.push(cat);
    }
    return combined;
  }, [customCategories]);

  const filterCategories = useMemo<FilterOption[]>(() => {
    return ['All', ...decorCategories];
  }, [decorCategories]);

  const allPhotos = useMemo(() => {
    const visibleDefaults = DEFAULT_PHOTOS.filter(
      (photo) => !hiddenDefaultIds.includes(photo.id),
    ).map((photo) => {
      const override = photoOverrides[photo.id];
      if (!override) return photo;
      return {
        ...photo,
        title: override.title !== undefined ? override.title : photo.title,
        category: override.category !== undefined ? override.category : photo.category,
      };
    });
    return [...customPhotos, ...visibleDefaults];
  }, [customPhotos, hiddenDefaultIds, photoOverrides]);

  const counts = useMemo<Record<string, number>>(() => {
    const result: Record<string, number> = {
      All: allPhotos.length,
    };
    for (const cat of decorCategories) {
      result[cat] = 0;
    }
    for (const photo of allPhotos) {
      result[photo.category] = (result[photo.category] ?? 0) + 1;
    }
    return result;
  }, [allPhotos, decorCategories]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'All') return allPhotos;
    return allPhotos.filter((photo) => photo.category === activeCategory);
  }, [activeCategory, allPhotos]);

  const handleSelectCategory = (category: FilterOption) => {
    setActiveCategory(category);
    setLightboxIndex(null);
  };

  const handleAddPhotos = async (newPhotos: PhotoItem[]) => {
    for (const photo of newPhotos) {
      await saveCustomPhoto(photo);
    }
    setCustomPhotos((prev) => [...[...newPhotos].reverse(), ...prev]);
    if (activeCategory !== 'All' && newPhotos.every((p) => p.category !== activeCategory)) {
      setActiveCategory('All');
    }
    showToast(
      `Added ${newPhotos.length} photo${newPhotos.length > 1 ? 's' : ''} to the lookbook`,
    );
  };

  const handleUpdatePhoto = async (
    photo: PhotoItem,
    updates: {title: string; category: string},
  ) => {
    if (photo.isCustom) {
      const updated: PhotoItem = {...photo, ...updates};
      setCustomPhotos((prev) => prev.map((p) => (p.id === photo.id ? updated : p)));
      await saveCustomPhoto(updated);
    } else {
      const nextOverrides: Record<string, PhotoOverride> = {
        ...photoOverrides,
        [photo.id]: updates,
      };
      setPhotoOverrides(nextOverrides);
      savePhotoOverrides(nextOverrides);
    }
  };

  const handleDeletePhoto = async (photo: PhotoItem) => {
    if (photo.isCustom) {
      await deleteCustomPhoto(photo.id);
      setCustomPhotos((prev) => prev.filter((item) => item.id !== photo.id));
    } else {
      const nextHidden = Array.from(new Set([...hiddenDefaultIds, photo.id]));
      setHiddenDefaultIds(nextHidden);
      saveHiddenDefaultIds(nextHidden);
    }
    setLightboxIndex(null);
    showToast(`Removed "${photo.title}"`);
  };

  const handleRestoreDefaults = () => {
    setHiddenDefaultIds([]);
    saveHiddenDefaultIds([]);
    showToast('Sample photos restored');
  };

  const handleUpdateLogo = async (dataUrl: string | null) => {
    await saveCustomLogo(dataUrl);
    setCustomLogoUrl(dataUrl);
    showToast(dataUrl ? 'Header logo updated' : 'Restored monogram emblem');
  };

  const handleChangePin = (newPin: string) => {
    setAdminPin(newPin);
    saveAdminPin(newPin);
  };

  const handleAddCategory = (rawName: string) => {
    const cleaned = rawName.trim().replace(/\s+/g, ' ');
    if (!cleaned) {
      return {ok: false, error: 'Please enter a category name.'};
    }
    if (cleaned.length > 24) {
      return {ok: false, error: 'Keep the category name under 24 characters.'};
    }
    const normalized = cleaned
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    const lower = normalized.toLowerCase();
    if (lower === 'all' || decorCategories.some((c) => c.toLowerCase() === lower)) {
      return {ok: false, error: `"${normalized}" already exists.`};
    }
    const next = [...customCategories, normalized];
    setCustomCategories(next);
    saveCustomCategories(next);
    showToast(`Added "${normalized}" category`);
    return {ok: true, normalized};
  };

  const handleDeleteCategory = async (name: string) => {
    const next = customCategories.filter((c) => c !== name);
    setCustomCategories(next);
    saveCustomCategories(next);
    if (activeCategory === name) {
      setActiveCategory('All');
    }

    const affectedCustom = customPhotos.filter((p) => p.category === name);
    if (affectedCustom.length > 0) {
      setCustomPhotos((prev) =>
        prev.map((p) => (p.category === name ? {...p, category: 'Wedding'} : p)),
      );
      for (const photo of affectedCustom) {
        await saveCustomPhoto({...photo, category: 'Wedding'});
      }
    }

    const affectedOverrideIds = Object.entries(photoOverrides)
      .filter(([, val]) => val.category === name)
      .map(([id]) => id);
    if (affectedOverrideIds.length > 0) {
      const nextOverrides = {...photoOverrides};
      for (const id of affectedOverrideIds) {
        nextOverrides[id] = {...nextOverrides[id], category: 'Wedding'};
      }
      setPhotoOverrides(nextOverrides);
      savePhotoOverrides(nextOverrides);
    }

    const totalMoved = affectedCustom.length + affectedOverrideIds.length;
    if (totalMoved > 0) {
      showToast(
        `Removed "${name}" (moved ${totalMoved} photo${totalMoved > 1 ? 's' : ''} to Wedding)`,
      );
    } else {
      showToast(`Removed "${name}" category`);
    }
  };

  const handleExportHtml = async () => {
    const html = await buildStandaloneHtml({
      photos: allPhotos,
      categories: decorCategories,
      adminPin,
      customLogoUrl,
    });
    triggerHtmlDownload(html, 'index.html');
    showToast('Downloaded updated index.html');
  };

  const handleEditPhotoFromGrid = (photo: PhotoItem) => {
    setFocusPhotoId(photo.id);
    setIsAdminOpen(true);
  };

  return (
    <div id="top" className="min-h-svh flex flex-col bg-[#FAF7F2] text-[#2B1D1A]">
      <Header
        customLogoUrl={customLogoUrl}
        onSecretAdminTrigger={() => {
          setFocusPhotoId(null);
          setIsAdminOpen(true);
        }}
      />

      <CategoryFilterBar
        categories={filterCategories}
        activeCategory={activeCategory}
        counts={counts}
        onSelect={handleSelectCategory}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-6 sm:px-6 sm:pt-6 lg:px-8">
        <div className="mb-4 sm:mb-6 flex items-baseline justify-between gap-3 border-b border-[#E5DACB]/80 pb-2.5">
          <p
            className="text-[1.02rem] sm:text-[1.15rem] italic text-[#5C1A24]"
            style={{fontFamily: 'var(--font-display)'}}
          >
            {BRAND_INFO.tagline}
          </p>
          <span className="shrink-0 text-xs text-[#6C5A55] tabular-nums">
            {filteredPhotos.length} {filteredPhotos.length === 1 ? 'Setup' : 'Setups'}
          </span>
        </div>

        <PhotoGrid
          photos={filteredPhotos}
          activeCategory={activeCategory}
          isManageMode={isAdminUnlocked && isManageMode}
          onOpenLightbox={(index) => setLightboxIndex(index)}
          onDeletePhoto={(photo) => void handleDeletePhoto(photo)}
          onEditPhoto={handleEditPhotoFromGrid}
          onResetFilter={() => setActiveCategory('All')}
        />
      </main>

      <Footer
        isAdminUnlocked={isAdminUnlocked}
        isManageMode={isManageMode}
        onOpenAdmin={() => {
          setFocusPhotoId(null);
          setIsAdminOpen(true);
        }}
        onDoneEditing={() => setIsManageMode(false)}
      />

      {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
        <Lightbox
          photos={filteredPhotos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
        />
      )}

      <AdminUploadModal
        isOpen={isAdminOpen}
        isUnlocked={isAdminUnlocked}
        isManageMode={isManageMode}
        adminPin={adminPin}
        customLogoUrl={customLogoUrl}
        hasHiddenDefaults={hiddenDefaultIds.length > 0}
        allPhotos={allPhotos}
        categories={decorCategories}
        customCategories={customCategories}
        focusPhotoId={focusPhotoId}
        onClose={() => {
          setIsAdminOpen(false);
          setFocusPhotoId(null);
        }}
        onUnlock={() => setIsAdminUnlocked(true)}
        onLock={() => {
          setIsAdminUnlocked(false);
          setIsManageMode(false);
          setIsAdminOpen(false);
          setFocusPhotoId(null);
        }}
        onChangePin={handleChangePin}
        onToggleManageMode={() => setIsManageMode((prev) => !prev)}
        onAddCategory={handleAddCategory}
        onDeleteCategory={(name) => void handleDeleteCategory(name)}
        onAddPhotos={handleAddPhotos}
        onUpdatePhoto={handleUpdatePhoto}
        onDeletePhoto={handleDeletePhoto}
        onUpdateLogo={handleUpdateLogo}
        onRestoreDefaults={handleRestoreDefaults}
        onExportHtml={handleExportHtml}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#5C1A24] px-4 py-2 text-xs font-medium text-[#FAF7F2] shadow-lg whitespace-nowrap animate-fade-in-soft"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
