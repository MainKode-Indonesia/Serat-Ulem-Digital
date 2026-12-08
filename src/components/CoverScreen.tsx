import React from 'react';
import { MailOpen } from 'lucide-react';
import { motion } from 'motion/react';
import { InvitationConfig } from '../types/invitation';
import {
  BatikKawungStrip,
  GununganDivider,
  JavaneseCorners,
  KeratonCrownCrest,
} from './JavaneseOrnaments';
import { ROYAL_EASE, RoyalFloat } from './RoyalMotion';

interface CoverScreenProps {
  guestName: string;
  config: InvitationConfig;
  onOpen: () => void;
}

export const CoverScreen: React.FC<CoverScreenProps> = ({
  guestName,
  config,
  onOpen,
}) => {
  const coverSrc = config.coverImageUrl || config.heroImageUrl;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -32, scale: 1.015 }}
      transition={{ duration: 0.75, ease: ROYAL_EASE }}
      className="fixed inset-0 z-50 keraton-velvet-bg text-[#F7EBD5] overflow-y-auto overflow-x-clip"
    >
      <div className="min-h-full flex flex-col lg:grid lg:grid-cols-12 relative">
        {/* Top Batik Kawung Strip on mobile */}
        <div className="lg:hidden">
          <BatikKawungStrip dark />
        </div>

        {/* Left / Mobile Stacked Royal Keraton Content */}
        <div className="lg:col-span-6 relative flex flex-col justify-between px-5 py-6 sm:px-10 sm:py-10 lg:px-14 lg:py-12 gap-5">
          <JavaneseCorners dark />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: ROYAL_EASE }}
            className="shrink-0 flex items-center justify-between pt-2"
          >
            <span className="font-serif text-base sm:text-lg tracking-wider text-[#E2BF78] whitespace-nowrap">
              {config.coupleShortName}
            </span>
          </motion.div>

          {/* Mobile compact photo framed safely above text */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.08, ease: ROYAL_EASE }}
            className="lg:hidden relative rounded-2xl overflow-hidden border border-[#D4AF6A]/45 bg-[#160D08] h-44 sm:h-56 w-full shrink-0 shadow-lg"
          >
            <img
              src={coverSrc}
              alt={`Potret ${config.coupleShortName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#160D08]/60 via-transparent to-transparent pointer-events-none"
              aria-hidden="true"
            />
          </motion.div>

          {/* Center Invitation Info & Open Button */}
          <div className="my-auto max-w-lg w-full shrink-0 py-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.14, ease: ROYAL_EASE }}
            >
              <RoyalFloat className="mb-3">
                <KeratonCrownCrest dark />
              </RoyalFloat>

              <p className="text-xs tracking-[0.14em] text-[#D4AF6A] mb-2">
                {config.coverEyebrow}
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.25rem] font-medium tracking-wide text-[#FFF6E5] leading-[1.14] mb-3">
                {config.coupleShortName}
              </h1>
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-[#DECBA8] mb-5">
                <span>{config.eventDateDisplay}</span>
                <span aria-hidden="true" className="text-[#D4AF6A]">
                  ·
                </span>
                <span>{config.eventCityDisplay}</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.24, ease: ROYAL_EASE }}
              className="relative border border-[#D4AF6A]/35 bg-[#180F0A]/70 rounded-2xl px-5 py-4 sm:py-5 mb-6"
            >
              <p className="text-xs text-[#D4AF6A] mb-1">
                {config.coverGuestPrefix}
              </p>
              <p className="font-serif text-xl sm:text-2xl font-medium text-[#FFF6E5] break-words">
                {guestName}
              </p>
              <p className="text-xs text-[#DECBA8]/90 mt-2.5 leading-relaxed">
                {config.greetingText}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.32, ease: ROYAL_EASE }}
            >
              <button
                type="button"
                onClick={onOpen}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 min-h-[48px] bg-gradient-to-r from-[#C89B49] via-[#E2BF78] to-[#C89B49] text-[#21150E] text-sm font-semibold rounded-lg hover:brightness-105 active:scale-[0.985] transition-all duration-200 cursor-pointer shadow-md"
              >
                <MailOpen className="w-4 h-4" aria-hidden="true" />
                <span>{config.coverButtonText}</span>
              </button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="shrink-0 pb-2"
          >
            <GununganDivider dark className="mb-3 opacity-80" />
            <p className="text-[11px] text-[#DECBA8]/75 text-center sm:text-left">
              {config.musicEnabled
                ? `Ketuk ${config.coverButtonText} untuk masuk dan memutar alunan gamelan & piano.`
                : `Ketuk ${config.coverButtonText} untuk membuka detail undangan.`}
            </p>
          </motion.div>
        </div>

        {/* Desktop-only Right Column Royal Photograph */}
        <div className="hidden lg:block lg:col-span-6 relative lg:h-screen lg:sticky lg:top-0 bg-[#160D08] border-l border-[#D4AF6A]/30">
          <img
            src={coverSrc}
            alt={`Potret ${config.coupleShortName}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#160D08]/85 via-[#160D08]/20 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <JavaneseCorners dark />
          <div className="absolute bottom-10 left-10 right-10 text-[#FFF6E5]">
            <p className="text-xs tracking-[0.14em] text-[#E2BF78]">
              {config.akadTitle} · {config.resepsiTitle}
            </p>
            <p className="font-serif text-2xl mt-1.5">{config.eventDateDisplay}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
