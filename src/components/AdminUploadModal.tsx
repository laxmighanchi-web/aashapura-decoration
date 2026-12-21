import {useEffect, useRef, useState} from 'react';
import type {ChangeEvent, FormEvent} from 'react';
import {
  X,
  Upload,
  Lock,
  Settings2,
  Check,
  RotateCcw,
  Trash2,
  KeyRound,
  LogOut,
  Plus,
  Tag,
  Download,
} from 'lucide-react';
import type {DecorCategory, PhotoItem} from '../types/portfolio';
import {compressImageFile, titleFromFilename} from '../utils/storage';
import {BrandCrest} from './BrandCrest';

interface AdminUploadModalProps {
  isOpen: boolean;
  isUnlocked: boolean;
  isManageMode: boolean;
  adminPin: string;
  customLogoUrl: string | null;
  hasHiddenDefaults: boolean;
  allPhotos: PhotoItem[];
  categories: string[];
  customCategories: string[];
  focusPhotoId?: string | null;
  onClose: () => void;
  onUnlock: () => void;
  onLock: () => void;
  onChangePin: (newPin: string) => void;
  onToggleManageMode: () => void;
  onAddCategory: (name: string) => {ok: boolean; error?: string; normalized?: string};
  onDeleteCategory: (name: string) => void;
  onAddPhotos: (photos: PhotoItem[]) => Promise<void>;
  onUpdatePhoto: (photo: PhotoItem, updates: {title: string; category: string}) => Promise<void>;
  onDeletePhoto: (photo: PhotoItem) => Promise<void>;
  onUpdateLogo: (dataUrl: string | null) => Promise<void>;
  onRestoreDefaults: () => void;
  onExportHtml: () => Promise<void>;
}

interface PendingUpload {
  id: string;
  dataUrl: string;
  aspect: 'portrait' | 'landscape' | 'square';
  title: string;
  category: DecorCategory;
}

export function AdminUploadModal({
  isOpen,
  isUnlocked,
  isManageMode,
  adminPin,
  customLogoUrl,
  hasHiddenDefaults,
  allPhotos,
  categories,
  customCategories,
  focusPhotoId,
  onClose,
  onUnlock,
  onLock,
  onChangePin,
  onToggleManageMode,
  onAddCategory,
  onDeleteCategory,
  onAddPhotos,
  onUpdatePhoto,
  onDeletePhoto,
  onUpdateLogo,
  onRestoreDefaults,
  onExportHtml,
}: AdminUploadModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [defaultCategory, setDefaultCategory] = useState<DecorCategory>('Wedding');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [newPinDraft, setNewPinDraft] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const focusRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && isUnlocked && focusPhotoId && focusRowRef.current) {
      focusRowRef.current.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  }, [isOpen, isUnlocked, focusPhotoId]);

  if (!isOpen) return null;

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === adminPin) {
      setPinError('');
      setPinInput('');
      onUnlock();
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadError('');
    setIsProcessing(true);
    try {
      const results: PendingUpload[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageFile(file);
        results.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl: compressed.dataUrl,
          aspect: compressed.aspect,
          title: titleFromFilename(file.name),
          category: defaultCategory,
        });
      }
      if (results.length === 0) {
        setUploadError('Please select valid image files (JPG, PNG, or WebP).');
      } else {
        setPending((prev) => [...prev, ...results]);
      }
    } catch {
      setUploadError('Could not process one of the selected photos.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLogoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressImageFile(file, 512, 0.92);
      await onUpdateLogo(compressed.dataUrl);
    } catch {
      setUploadError('Could not load logo image. Please try another file.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleSaveBatch = async () => {
    if (pending.length === 0) {
      onClose();
      return;
    }
    setIsSaving(true);
    setUploadError('');
    try {
      const now = Date.now();
      const newItems: PhotoItem[] = pending.map((item, idx) => ({
        id: item.id,
        title: item.title.trim() || `${item.category} Setup`,
        category: item.category,
        src: item.dataUrl,
        aspect: item.aspect,
        isCustom: true,
        createdAt: now + idx,
      }));
      await onAddPhotos(newItems);
      setPending([]);
      onClose();
    } catch {
      setUploadError('Could not save photos to your browser storage.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    const result = onAddCategory(newCategoryName);
    if (!result.ok) {
      setCategoryError(result.error || 'Could not add category.');
      return;
    }
    setCategoryError('');
    setNewCategoryName('');
    if (result.normalized) {
      setDefaultCategory(result.normalized);
    }
  };

  const handleRemoveCategory = (name: string) => {
    onDeleteCategory(name);
    if (defaultCategory === name) {
      setDefaultCategory('Wedding');
    }
    setPending((prev) =>
      prev.map((item) => (item.category === name ? {...item, category: 'Wedding'} : item)),
    );
  };

  const handleExportClick = async () => {
    setIsExporting(true);
    setUploadError('');
    try {
      await onExportHtml();
    } catch {
      setUploadError('Could not export index.html. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveNewPin = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newPinDraft.trim();
    if (trimmed.length < 4) {
      setPinSavedMsg('Use at least 4 digits or characters.');
      return;
    }
    onChangePin(trimmed);
    setNewPinDraft('');
    setPinSavedMsg('PIN updated.');
    window.setTimeout(() => setPinSavedMsg(''), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isUnlocked ? 'Manage Lookbook' : 'Admin Login'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C0D0F]/58 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90svh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E5DACB] shadow-2xl animate-modal-up">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5DACB] bg-white/65">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5C1A24]/10 text-[#5C1A24]">
              {isUnlocked ? (
                <Settings2 className="h-4.5 w-4.5" />
              ) : (
                <Lock className="h-4.5 w-4.5" />
              )}
            </div>
            <div>
              <h2
                className="text-xl font-semibold leading-none text-[#5C1A24]"
                style={{fontFamily: 'var(--font-display)'}}
              >
                {isUnlocked ? 'Manage Lookbook' : 'Admin Login'}
              </h2>
              <p className="mt-1 text-xs text-[#6C5A55]">
                {isUnlocked
                  ? 'Private owner panel — hidden from customers'
                  : 'Enter your PIN to manage photos and categories'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#6C5A55] transition-colors hover:bg-[#EAE0D1] hover:text-[#2B1D1A]"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {!isUnlocked ? (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="block text-xs font-semibold text-[#5C1A24] mb-1.5"
                >
                  Admin PIN
                </label>
                <input
                  id="admin-pin-input"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter PIN"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8C8B4] bg-white px-4 text-sm text-[#2B1D1A] placeholder:text-[#9C8B84] focus:border-[#5C1A24] focus:outline-none focus:ring-2 focus:ring-[#5C1A24]/20"
                />
                {pinError && (
                  <p className="mt-1.5 text-xs font-medium text-[#8B1E24]">{pinError}</p>
                )}
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] cursor-pointer rounded-full bg-[#5C1A24] text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#45121A]"
              >
                Unlock Admin Mode
              </button>
            </form>
          ) : (
            <>
              {/* Export Updated HTML Banner */}
              <div className="rounded-2xl border border-[#C59B27]/55 bg-[#F2ECE1]/75 p-4">
                <p className="text-xs font-semibold text-[#5C1A24]">
                  Publish Changes for All Customers
                </p>
                <p className="mt-1 text-[0.73rem] leading-relaxed text-[#6C5A55]">
                  Saves all current photos (embedded as optimized base64), categories, and titles
                  into one ready-to-upload <span className="font-semibold text-[#2B1D1A]">index.html</span> file
                  for Netlify or Vercel.
                </p>
                <button
                  type="button"
                  onClick={handleExportClick}
                  disabled={isExporting}
                  className="mt-3 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#5C1A24] px-5 text-xs sm:text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#45121A] disabled:opacity-60"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isExporting
                      ? 'Preparing Updated index.html...'
                      : 'Download Updated Website (index.html)'}
                  </span>
                </button>
              </div>

              {/* Categories */}
              <div>
                <span className="block text-xs font-semibold text-[#5C1A24] mb-2">
                  Categories
                </span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = defaultCategory === cat;
                    const isCustomCat = customCategories.includes(cat);
                    return (
                      <div
                        key={cat}
                        className={`inline-flex min-h-[34px] items-center rounded-full transition-colors ${
                          active
                            ? 'bg-[#5C1A24] text-[#FAF7F2]'
                            : 'bg-white text-[#5C1A24] border border-[#E2D5C3] hover:border-[#C59B27]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setDefaultCategory(cat)}
                          className={`min-h-[34px] cursor-pointer text-xs font-medium whitespace-nowrap ${
                            isCustomCat ? 'pl-3.5 pr-1.5' : 'px-3.5'
                          }`}
                        >
                          {cat}
                        </button>
                        {isCustomCat && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCategory(cat)}
                            aria-label={`Remove ${cat} category`}
                            className={`mr-1 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition-colors ${
                              active
                                ? 'text-[#FAF7F2]/80 hover:bg-white/15 hover:text-white'
                                : 'text-[#6C5A55] hover:bg-[#F2ECE1] hover:text-[#8B1E24]'
                            }`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleCreateCategory} className="mt-2.5 flex gap-2">
                  <div className="relative flex-1">
                    <Tag
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9E7B1C]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={newCategoryName}
                      maxLength={24}
                      onChange={(e) => {
                        setNewCategoryName(e.target.value);
                        if (categoryError) setCategoryError('');
                      }}
                      placeholder="Add new category (e.g. Sangeet, Garba)"
                      className="w-full min-h-[38px] rounded-xl border border-[#D8C8B4] bg-white pl-8 pr-3 text-xs text-[#2B1D1A] placeholder:text-[#9C8B84] focus:border-[#5C1A24] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#5C1A24]/25 bg-white px-3.5 text-xs font-semibold text-[#5C1A24] transition-colors hover:border-[#5C1A24] hover:bg-[#5C1A24]/5 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </form>
                {categoryError && (
                  <p className="mt-1.5 text-xs font-medium text-[#8B1E24]">{categoryError}</p>
                )}
              </div>

              {/* Upload New Photos */}
              <div>
                <span className="block text-xs font-semibold text-[#5C1A24] mb-2">
                  Add New Photos to &ldquo;{defaultCategory}&rdquo;
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  className="w-full cursor-pointer rounded-2xl border-2 border-dashed border-[#C59B27]/65 bg-white/85 px-5 py-6 text-center transition-colors hover:bg-[#F2ECE1]/70 hover:border-[#5C1A24]/50 disabled:opacity-60"
                >
                  <Upload className="mx-auto h-5.5 w-5.5 text-[#5C1A24]" />
                  <p className="mt-2 text-sm font-semibold text-[#5C1A24]">
                    {isProcessing ? 'Preparing photos...' : 'Tap to Upload Event Photos'}
                  </p>
                  <p className="mt-1 text-xs text-[#6C5A55]">
                    JPG, PNG, or WebP — auto-compressed for fast mobile loading
                  </p>
                </button>
              </div>

              {uploadError && (
                <p className="text-xs font-medium text-[#8B1E24]">{uploadError}</p>
              )}

              {/* Staged new uploads */}
              {pending.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#5C1A24]">
                      Ready to Save ({pending.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPending([])}
                      className="cursor-pointer text-xs text-[#6C5A55] hover:text-[#5C1A24]"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {pending.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl border border-[#C59B27]/50 bg-white p-2"
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.title}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#F2ECE1]"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <input
                            type="text"
                            value={item.title}
                            maxLength={40}
                            onChange={(e) =>
                              setPending((prev) =>
                                prev.map((p) =>
                                  p.id === item.id ? {...p, title: e.target.value} : p,
                                ),
                              )
                            }
                            placeholder="Photo title"
                            className="w-full rounded-lg border border-[#E5DACB] bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#2B1D1A] focus:border-[#5C1A24] focus:outline-none"
                          />
                          <select
                            value={item.category}
                            onChange={(e) =>
                              setPending((prev) =>
                                prev.map((p) =>
                                  p.id === item.id
                                    ? {...p, category: e.target.value as DecorCategory}
                                    : p,
                                ),
                              )
                            }
                            className="rounded-lg border border-[#E5DACB] bg-[#FAF7F2] px-2 py-0.5 text-xs text-[#5C1A24] focus:border-[#5C1A24] focus:outline-none"
                          >
                            {categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPending((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6C5A55] hover:bg-[#F2ECE1] hover:text-[#8B1E24]"
                          aria-label="Remove staged photo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Edit Existing Photos */}
              {allPhotos.length > 0 && (
                <div className="pt-3 border-t border-[#E5DACB] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#5C1A24]">
                      Edit Existing Photos ({allPhotos.length})
                    </h3>
                    <button
                      type="button"
                      onClick={onToggleManageMode}
                      className={`min-h-[28px] cursor-pointer rounded-full px-3 text-[0.72rem] font-medium transition-colors ${
                        isManageMode
                          ? 'bg-[#5C1A24] text-[#FAF7F2]'
                          : 'border border-[#E2D5C3] bg-white text-[#5C1A24] hover:border-[#C59B27]'
                      }`}
                    >
                      {isManageMode ? 'Grid Edit On' : 'Edit on Grid'}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {allPhotos.map((photo) => {
                      const isFocused = focusPhotoId === photo.id;
                      return (
                        <div
                          key={photo.id}
                          ref={isFocused ? focusRowRef : null}
                          className={`flex items-center gap-2.5 rounded-xl border bg-white p-2 ${
                            isFocused ? 'border-[#C59B27] ring-1 ring-[#C59B27]/50' : 'border-[#E5DACB]'
                          }`}
                        >
                          <img
                            src={photo.src}
                            alt={photo.title}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#F2ECE1]"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <input
                              type="text"
                              value={photo.title}
                              maxLength={40}
                              onChange={(e) =>
                                void onUpdatePhoto(photo, {
                                  title: e.target.value,
                                  category: photo.category,
                                })
                              }
                              className="w-full rounded-lg border border-[#E5DACB] bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#2B1D1A] focus:border-[#5C1A24] focus:outline-none"
                              aria-label={`Title for ${photo.title}`}
                            />
                            <select
                              value={photo.category}
                              onChange={(e) =>
                                void onUpdatePhoto(photo, {
                                  title: photo.title,
                                  category: e.target.value,
                                })
                              }
                              className="rounded-lg border border-[#E5DACB] bg-[#FAF7F2] px-2 py-0.5 text-xs text-[#5C1A24] focus:border-[#5C1A24] focus:outline-none"
                              aria-label={`Category for ${photo.title}`}
                            >
                              {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="button"
                            onClick={() => void onDeletePhoto(photo)}
                            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6C5A55] hover:bg-[#F2ECE1] hover:text-[#8B1E24]"
                            aria-label={`Delete ${photo.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Brand logo upload */}
              <div className="pt-3 border-t border-[#E5DACB] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandCrest customLogoUrl={customLogoUrl} className="h-10 w-10" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#2B1D1A]">Header Logo</p>
                    <p className="truncate text-[0.72rem] text-[#6C5A55]">
                      {customLogoUrl ? 'Custom logo active' : 'Using monogram emblem'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="min-h-[34px] cursor-pointer rounded-full border border-[#E2D5C3] bg-white px-3 text-xs font-medium text-[#5C1A24] hover:border-[#C59B27]"
                  >
                    Upload Logo
                  </button>
                  {customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => void onUpdateLogo(null)}
                      className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full border border-[#E2D5C3] bg-white text-[#6C5A55] hover:text-[#5C1A24]"
                      aria-label="Reset logo to emblem"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {hasHiddenDefaults && (
                <button
                  type="button"
                  onClick={onRestoreDefaults}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 text-xs font-medium text-[#5C1A24] underline underline-offset-2 hover:text-[#45121A]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore hidden sample photos
                </button>
              )}

              {/* Change PIN */}
              <form
                onSubmit={handleSaveNewPin}
                className="pt-3 border-t border-[#E5DACB] space-y-2"
              >
                <label
                  htmlFor="change-pin-input"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B1D1A]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#9E7B1C]" />
                  Change Admin PIN
                </label>
                <div className="flex gap-2">
                  <input
                    id="change-pin-input"
                    type="password"
                    value={newPinDraft}
                    onChange={(e) => setNewPinDraft(e.target.value)}
                    placeholder="New PIN (min 4 characters)"
                    className="flex-1 min-h-[38px] rounded-xl border border-[#D8C8B4] bg-white px-3 text-xs text-[#2B1D1A] focus:border-[#5C1A24] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] cursor-pointer rounded-full border border-[#E2D5C3] bg-white px-4 text-xs font-medium text-[#5C1A24] hover:border-[#C59B27]"
                  >
                    Save
                  </button>
                </div>
                {pinSavedMsg && (
                  <p className="text-[0.72rem] text-[#1B6B43] font-medium">{pinSavedMsg}</p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Footer actions */}
        {isUnlocked && (
          <div className="flex items-center justify-between gap-3 border-t border-[#E5DACB] bg-white/80 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onLock}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#6C5A55] hover:bg-[#F2ECE1] hover:text-[#5C1A24]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock Admin
            </button>
            <button
              type="button"
              onClick={() => void handleSaveBatch()}
              disabled={isSaving}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#5C1A24] px-6 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#45121A] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Check className="h-4 w-4" />
              {isSaving
                ? 'Saving...'
                : pending.length > 0
                  ? `Add ${pending.length} Photo${pending.length > 1 ? 's' : ''}`
                  : 'Done'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
