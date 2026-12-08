import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { InvitationConfig } from '../types/invitation';
import { GununganDivider, JavaneseCorners } from './JavaneseOrnaments';
import { ROYAL_EASE, RoyalReveal } from './RoyalMotion';

interface GallerySectionProps {
  config: InvitationConfig;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ config }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const items = useMemo(() => {
    const spans = [
      'sm:col-span-2 md:row-span-2 h-52 sm:h-64 md:h-full',
      'md:col-span-1 md:row-span-2 h-56 sm:h-64 md:h-full',
      'h-48 sm:h-52 md:h-full',
      'h-48 sm:h-52 md:h-full',
      'sm:col-span-2 md:col-span-1 h-48 sm:h-52 md:h-full',
      'h-48 sm:h-52 md:h-full',
    ];
    return config.galleryImages.map((src, idx) => ({
      id: `gal-${idx}`,
      src,
      caption: config.galleryCaptions[idx] || `Momen ${idx + 1}`,
      spanClass: spans[idx % spans.length],
    }));
  }, [config.galleryImages, config.galleryCaptions]);

  const handleClose = useCallback(() => setActiveIndex(null), []);

  const handlePrev = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + items.length) % items.length
    );
  }, [items.length]);

  const handleNext = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
  }, [items.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, handleClose, handlePrev, handleNext]);

  if (!config.showGallery || items.length === 0) return null;

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <section id="galeri" aria-labelledby="gallery-heading" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <RoyalReveal>
          <GununganDivider className="mb-10" />
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-2">
                Galeri Momen Keraton
              </p>
              <h2
                id="gallery-heading"
                className="font-serif text-3xl sm:text-5xl font-medium text-[#21150E]"
              >
                {config.galleryHeading}
              </h2>
            </div>
            <p className="text-sm text-[#5A4434] max-w-sm">
              Ketuk foto untuk melihat tampilan layar penuh.
            </p>
          </div>
        </RoyalReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 md:auto-rows-[210px] gap-4">
          {items.map((item, idx) => (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.7, delay: idx * 0.06, ease: ROYAL_EASE }}
              onClick={() => setActiveIndex(idx)}
              className={`group relative overflow-hidden rounded-2xl border border-[#B8893A]/45 bg-[#21150E] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6024] shadow-sm ${item.spanClass}`}
            >
              {failedImages[item.id] ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#2B1B12] text-[#F7EBD5]">
                  <span className="font-serif text-lg">{item.caption}</span>
                </div>
              ) : (
                <img
                  src={item.src}
                  alt={item.caption}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                  }
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              )}

              <div
                className="absolute inset-0 bg-gradient-to-t from-[#180F0A]/85 via-[#180F0A]/15 to-transparent opacity-85 group-hover:opacity-95 transition-opacity"
                aria-hidden="true"
              />

              <div className="opacity-70 group-hover:opacity-100 transition-opacity">
                <JavaneseCorners dark />
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between gap-3 text-[#FFF6E5]">
                <p className="font-serif text-sm sm:text-base leading-snug">
                  {item.caption}
                </p>
                <span className="w-8 h-8 rounded-lg bg-[#21150E]/70 border border-[#D4AF6A]/45 flex items-center justify-center shrink-0">
                  <Expand className="w-3.5 h-3.5 text-[#E2BF78]" aria-hidden="true" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Smooth Fullscreen Lightbox */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.caption}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: ROYAL_EASE }}
            className="fixed inset-0 z-50 bg-[#140C07]/95 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-8"
          >
            <div className="flex items-center justify-between text-[#FFF6E5]">
              <p className="font-serif text-lg sm:text-2xl text-[#E2BF78]">
                {activeItem.caption}
              </p>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup galeri"
                className="w-11 h-11 rounded-lg bg-[#2B1B12] border border-[#D4AF6A]/40 hover:bg-[#3A2619] flex items-center justify-center text-[#FFF6E5] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: ROYAL_EASE }}
              className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            >
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Foto sebelumnya"
                className="absolute left-1 sm:left-4 z-10 w-11 h-11 rounded-lg bg-[#21150E]/80 border border-[#D4AF6A]/40 hover:bg-[#21150E] text-[#E2BF78] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <img
                src={activeItem.src}
                alt={activeItem.caption}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain rounded-xl border border-[#D4AF6A]/35"
              />

              <button
                type="button"
                onClick={handleNext}
                aria-label="Foto berikutnya"
                className="absolute right-1 sm:right-4 z-10 w-11 h-11 rounded-lg bg-[#21150E]/80 border border-[#D4AF6A]/40 hover:bg-[#21150E] text-[#E2BF78] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </motion.div>

            <div className="flex items-center justify-center gap-2">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat foto ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'w-8 bg-[#E2BF78]'
                      : 'w-2 bg-[#D4AF6A]/35 hover:bg-[#D4AF6A]/70'
                  }`}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
