import React, { useCallback, useEffect, useState } from 'react';
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { AdminPage } from './components/AdminPage';
import { AudioControl } from './components/AudioControl';
import { CountdownSection } from './components/CountdownSection';
import { CoverScreen } from './components/CoverScreen';
import { GallerySection } from './components/GallerySection';
import {
  BatikKawungStrip,
  GununganDivider,
  JavaneseCorners,
  KeratonCrownCrest,
} from './components/JavaneseOrnaments';
import { LocationMapSection } from './components/LocationMapSection';
import { ROYAL_EASE, RoyalFloat, RoyalReveal } from './components/RoyalMotion';
import { RsvpGuestbookSection } from './components/RsvpGuestbookSection';
import { StoryTimelineSection } from './components/StoryTimelineSection';
import { OperationType, db, handleFirestoreError } from './firebase';
import { DEFAULT_INVITATION_CONFIG, InvitationConfig } from './types/invitation';
import { weddingAudio } from './utils/audioSynth';

function readGuestNameFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('to') || params.get('tamu') || params.get('guest');
  if (!raw) return 'Tamu Undangan';
  const cleaned = raw.replace(/\+/g, ' ').trim().slice(0, 80);
  return cleaned || 'Tamu Undangan';
}

function isAdminPath(): boolean {
  const cleanPath = window.location.pathname.replace(/\/+$/, '');
  const cleanHash = window.location.hash.replace(/\/+$/, '');
  return cleanPath === '/admin' || cleanHash === '#/admin';
}

function mergeConfig(data: Partial<InvitationConfig>): InvitationConfig {
  return {
    ...DEFAULT_INVITATION_CONFIG,
    ...data,
    galleryImages: Array.isArray(data.galleryImages)
      ? data.galleryImages
      : DEFAULT_INVITATION_CONFIG.galleryImages,
    galleryCaptions: Array.isArray(data.galleryCaptions)
      ? data.galleryCaptions
      : DEFAULT_INVITATION_CONFIG.galleryCaptions,
    loveStoryItems: Array.isArray(data.loveStoryItems)
      ? data.loveStoryItems
      : DEFAULT_INVITATION_CONFIG.loveStoryItems,
  };
}

export default function App() {
  const [adminMode, setAdminMode] = useState<boolean>(() => isAdminPath());
  const [config, setConfig] = useState<InvitationConfig>(DEFAULT_INVITATION_CONFIG);
  const [configLoadedFromServer, setConfigLoadedFromServer] = useState<boolean>(false);
  const [serverUpdatedLabel, setServerUpdatedLabel] = useState<string | null>(null);
  const [guestName, setGuestName] = useState<string>(() => readGuestNameFromUrl());
  const [coverOpen, setCoverOpen] = useState<boolean>(true);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  // Audio state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(DEFAULT_INVITATION_CONFIG.defaultVolume / 100);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      setAdminMode(isAdminPath());
      setGuestName(readGuestNameFromUrl());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const applyServerSnapshotData = useCallback((rawData: Record<string, unknown>) => {
    const data = rawData as Partial<InvitationConfig> & {
      updatedAt?: { toDate?: () => Date } | null;
    };
    const merged = mergeConfig(data);
    setConfig(merged);
    setConfigLoadedFromServer(true);

    if (data.updatedAt && typeof data.updatedAt.toDate === 'function') {
      setServerUpdatedLabel(
        new Intl.DateTimeFormat('id-ID', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(data.updatedAt.toDate())
      );
    }

    if (typeof data.defaultVolume === 'number') {
      const nextVol = Math.max(0, Math.min(1, data.defaultVolume / 100));
      setVolume(nextVol);
      weddingAudio.setVolume(nextVol);
    }
  }, []);

  // Subscribe to live invitation config from Firestore + pull authoritative server copy
  useEffect(() => {
    const configRef = doc(db, 'invitation_config', 'main');

    const fetchFreshFromServer = () => {
      void getDocFromServer(configRef)
        .then((snap) => {
          if (snap.exists()) {
            applyServerSnapshotData(snap.data());
          } else {
            setConfigLoadedFromServer(true);
          }
        })
        .catch(() => {
          // onSnapshot listener below handles fatal read errors
        });
    };

    fetchFreshFromServer();

    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          applyServerSnapshotData(snap.data());
        } else {
          setConfigLoadedFromServer(true);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'invitation_config/main');
      }
    );

    // Cross-tab instant sync trigger when admin saves in another tab
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('undangan_config_sync');
      channel.onmessage = () => {
        fetchFreshFromServer();
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'undangan_sync_ping') {
        fetchFreshFromServer();
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      unsub();
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [applyServerSnapshotData]);

  useEffect(() => {
    document.title = adminMode
      ? `Admin — ${config.coupleShortName}`
      : `${config.coupleShortName} — Pawiwahan Agung Adat Jawa`;
  }, [adminMode, config.coupleShortName]);

  useEffect(() => {
    if (!config.musicEnabled && isPlaying) {
      weddingAudio.pause();
      setIsPlaying(false);
    }
  }, [config.musicEnabled, isPlaying]);

  useEffect(() => {
    return () => {
      weddingAudio.pause();
    };
  }, []);

  const handleOpenInvitation = useCallback(() => {
    setCoverOpen(false);
    if (config.musicEnabled) {
      const initialVol = Math.max(0, Math.min(1, config.defaultVolume / 100));
      setVolume(initialVol);
      weddingAudio.setVolume(isMuted ? 0 : initialVol);
      weddingAudio.start();
      setIsPlaying(true);
    }
  }, [config.musicEnabled, config.defaultVolume, isMuted]);

  const handleTogglePlay = useCallback(() => {
    if (!config.musicEnabled) return;
    if (isPlaying) {
      weddingAudio.pause();
      setIsPlaying(false);
    } else {
      weddingAudio.setVolume(isMuted ? 0 : volume);
      weddingAudio.start();
      setIsPlaying(true);
    }
  }, [config.musicEnabled, isPlaying, isMuted, volume]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      weddingAudio.setVolume(next ? 0 : volume);
      return next;
    });
  }, [volume]);

  const handleChangeVolume = useCallback((nextVol: number) => {
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    weddingAudio.setVolume(nextVol);
  }, []);

  if (adminMode) {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPage
          liveConfig={config}
          configLoadedFromServer={configLoadedFromServer}
          serverUpdatedLabel={serverUpdatedLabel}
          onConfigSaved={(saved) => {
            setConfig(saved);
            setConfigLoadedFromServer(true);
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen keraton-batik-bg text-[#21150E] overflow-x-clip">
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <AnimatePresence>
          {coverOpen && (
            <CoverScreen
              guestName={guestName}
              config={config}
              onOpen={handleOpenInvitation}
            />
          )}
        </AnimatePresence>

        {/* Top Batik Kawung Ornament Band (No Header/Navbar) */}
        <BatikKawungStrip />

        <main>
          {/* Royal Javanese Hero Section */}
          <section id="beranda" className="py-10 sm:py-16 lg:py-20 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: ROYAL_EASE }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <RoyalFloat className="mb-3">
                  <KeratonCrownCrest />
                </RoyalFloat>

                <div className="text-xs tracking-[0.14em] text-[#8A6024] mb-2.5">
                  {config.coverEyebrow} ·{' '}
                  <span className="text-[#21150E] font-semibold">{guestName}</span>
                </div>

                <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-wide text-[#21150E] leading-[1.14] mb-4">
                  {config.coupleShortName}
                </h1>

                <p className="text-sm sm:text-base text-[#5A4434] leading-relaxed max-w-lg mb-6">
                  {config.greetingText}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5A4434] pb-6 border-b border-[#B8893A]/35 mb-6">
                  <span>{config.eventDateDisplay}</span>
                  <span aria-hidden="true" className="text-[#8A6024]">
                    ·
                  </span>
                  <span>{config.eventTimeDisplay}</span>
                  <span aria-hidden="true" className="text-[#8A6024]">
                    ·
                  </span>
                  <span>{config.eventCityDisplay}</span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(config.showRsvp || config.showGuestbook) && (
                    <a
                      href="#rsvp"
                      className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors whitespace-nowrap"
                    >
                      Konfirmasi Kehadiran
                    </a>
                  )}
                  {config.showMap && (
                    <a
                      href="#lokasi"
                      className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] border border-[#B8893A]/50 bg-[#FFFBF4] text-[#21150E] text-sm font-medium rounded-lg hover:bg-[#EFE5D3] transition-colors whitespace-nowrap"
                    >
                      Lihat Peta Lokasi
                    </a>
                  )}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, delay: 0.1, ease: ROYAL_EASE }}
                className="lg:col-span-6"
              >
                <div className="relative rounded-2xl overflow-hidden border-2 border-[#B8893A]/55 bg-[#21150E] h-60 sm:h-76 lg:h-[420px] w-full shadow-lg">
                  <img
                    src={config.heroImageUrl}
                    alt={`Potret ${config.coupleShortName}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#160D08]/55 via-transparent to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <JavaneseCorners dark />
                </div>
              </motion.div>
            </div>
          </section>

          {/* Live Countdown */}
          <CountdownSection config={config} />

          {/* Couple Profile (Sang Raja & Ratu) & Event Schedule */}
          <section id="acara" aria-labelledby="event-heading" className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto">
              <RoyalReveal>
                <GununganDivider className="mb-12" />
              </RoyalReveal>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-16">
                <RoyalReveal className="lg:col-span-5">
                  <div className="relative rounded-2xl overflow-hidden border-2 border-[#B8893A]/55 bg-[#21150E] h-72 sm:h-88 lg:h-[440px] w-full max-w-md mx-auto lg:max-w-none shadow-lg">
                    <img
                      src={config.coupleImageUrl}
                      alt={`Potret ${config.coupleShortName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#160D08]/45 via-transparent to-transparent pointer-events-none"
                      aria-hidden="true"
                    />
                    <JavaneseCorners dark />
                  </div>
                </RoyalReveal>

                <RoyalReveal delay={0.08} className="lg:col-span-7 flex flex-col justify-center">
                  <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-2">
                    {config.coupleEyebrow}
                  </p>
                  <h2
                    id="event-heading"
                    className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#21150E] mb-8 leading-tight"
                  >
                    {config.coupleHeading}
                  </h2>

                  <div className="space-y-6">
                    <div className="relative bg-[#FFFBF4] border border-[#B8893A]/40 rounded-2xl p-5 sm:p-6">
                      <JavaneseCorners />
                      <p className="text-[11px] tracking-[0.12em] text-[#8A6024] mb-1">
                        Putri Kinasih · Sang Ratu
                      </p>
                      <h3 className="font-serif text-xl sm:text-2xl text-[#21150E]">
                        {config.brideName}
                      </h3>
                      <p className="text-xs text-[#5A4434] mt-1.5 leading-relaxed">
                        {config.brideParents}
                      </p>
                    </div>

                    <div className="relative bg-[#FFFBF4] border border-[#B8893A]/40 rounded-2xl p-5 sm:p-6">
                      <JavaneseCorners />
                      <p className="text-[11px] tracking-[0.12em] text-[#8A6024] mb-1">
                        Putra Kinasih · Sang Raja
                      </p>
                      <h3 className="font-serif text-xl sm:text-2xl text-[#21150E]">
                        {config.groomName}
                      </h3>
                      <p className="text-xs text-[#5A4434] mt-1.5 leading-relaxed">
                        {config.groomParents}
                      </p>
                    </div>
                  </div>
                </RoyalReveal>
              </div>

              {/* Rangkaian Acara: Akad & Resepsi */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <RoyalReveal delay={0.05}>
                  <article className="relative bg-[#FFFBF4] border border-[#B8893A]/50 rounded-2xl overflow-hidden flex flex-col h-full shadow-sm">
                    {config.akadImageUrl && (
                      <div className="relative h-48 sm:h-56 w-full bg-[#21150E] overflow-hidden border-b border-[#B8893A]/40">
                        <img
                          src={config.akadImageUrl}
                          alt={config.akadTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                        <JavaneseCorners dark />
                      </div>
                    )}
                    <div className="relative p-6 sm:p-8 flex-1">
                      <p className="text-xs tracking-[0.12em] text-[#8A6024] mb-2">
                        {config.akadLabel}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#21150E] mb-4">
                        {config.akadTitle}
                      </h3>
                      <div className="space-y-2.5 text-sm text-[#5A4434]">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.akadDate}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.akadTime}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.akadLocation}</span>
                        </div>
                        {config.akadNote && (
                          <p className="text-xs text-[#5A4434] pt-3 mt-3 border-t border-[#B8893A]/25">
                            {config.akadNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                </RoyalReveal>

                <RoyalReveal delay={0.12}>
                  <article className="relative bg-[#FFFBF4] border border-[#B8893A]/50 rounded-2xl overflow-hidden flex flex-col h-full shadow-sm">
                    {config.resepsiImageUrl && (
                      <div className="relative h-48 sm:h-56 w-full bg-[#21150E] overflow-hidden border-b border-[#B8893A]/40">
                        <img
                          src={config.resepsiImageUrl}
                          alt={config.resepsiTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                        <JavaneseCorners dark />
                      </div>
                    )}
                    <div className="relative p-6 sm:p-8 flex-1">
                      <p className="text-xs tracking-[0.12em] text-[#8A6024] mb-2">
                        {config.resepsiLabel}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#21150E] mb-4">
                        {config.resepsiTitle}
                      </h3>
                      <div className="space-y-2.5 text-sm text-[#5A4434]">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.resepsiDate}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.resepsiTime}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-[#8A6024] shrink-0" aria-hidden="true" />
                          <span>{config.resepsiLocation}</span>
                        </div>
                        {config.resepsiNote && (
                          <p className="text-xs text-[#5A4434] pt-3 mt-3 border-t border-[#B8893A]/25">
                            {config.resepsiNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                </RoyalReveal>
              </div>
            </div>
          </section>

          {/* Love Story Timeline (Perjalanan Cinta) */}
          <StoryTimelineSection config={config} />

          {/* Photo Gallery */}
          <GallerySection config={config} />

          {/* Interactive Google Maps Location & Routing */}
          {config.showMap && (
            <LocationMapSection
              venueQuery={config.venueSearchQuery}
              venueDisplayName={config.venueDisplayName}
              venueDisplayAddress={config.venueDisplayAddress}
            />
          )}

          {/* Real-time RSVP & Online Guestbook */}
          <RsvpGuestbookSection
            personalizedGuestName={guestName}
            coupleShortName={config.coupleShortName}
            showRsvp={config.showRsvp}
            showGuestbook={config.showGuestbook}
          />
        </main>

        {/* Royal Keraton Footer */}
        <footer className="keraton-velvet-bg text-[#FFF6E5] border-t border-[#D4AF6A]/40">
          <BatikKawungStrip dark />
          <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="max-w-xl">
              <KeratonCrownCrest dark className="mb-3" />
              <p className="font-serif text-2xl text-[#E2BF78]">{config.coupleShortName}</p>
              <p className="text-xs text-[#DECBA8] mt-1.5 leading-relaxed">
                {config.closingText}
              </p>
              <p className="text-[11px] text-[#DECBA8]/75 mt-2">
                {config.eventDateDisplay} · {config.eventCityDisplay} · Katur: {guestName}
              </p>
            </div>

            <a
              href="#beranda"
              className="px-4 py-2 border border-[#D4AF6A]/45 rounded-lg text-xs text-[#E2BF78] hover:bg-[#2D1D13] transition-colors shrink-0"
            >
              Kembali ke Atas
            </a>
          </div>
        </footer>

        {/* Background Music Controller */}
        {config.musicEnabled && (
          <AudioControl
            isPlaying={isPlaying}
            volume={volume}
            isMuted={isMuted}
            onTogglePlay={handleTogglePlay}
            onToggleMute={handleToggleMute}
            onChangeVolume={handleChangeVolume}
          />
        )}
      </div>
    </MotionConfig>
  );
}
