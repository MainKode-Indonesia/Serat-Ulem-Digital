import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { InvitationConfig } from '../types/invitation';
import { BatikKawungStrip, JavaneseCorners } from './JavaneseOrnaments';
import { ROYAL_EASE, RoyalReveal } from './RoyalMotion';

interface CountdownSectionProps {
  config: InvitationConfig;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function parseTargetMs(iso: string): number {
  const normalized = iso.includes('+') || iso.endsWith('Z') ? iso : `${iso}:00+07:00`;
  const parsed = new Date(normalized).getTime();
  if (Number.isNaN(parsed)) {
    return new Date('2026-12-26T09:00:00+07:00').getTime();
  }
  return parsed;
}

function computeRemaining(targetMs: number): TimeRemaining {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export const CountdownSection: React.FC<CountdownSectionProps> = ({ config }) => {
  const targetMs = useMemo(
    () => parseTargetMs(config.eventDateIso),
    [config.eventDateIso]
  );

  const [remaining, setRemaining] = useState<TimeRemaining>(() =>
    computeRemaining(targetMs)
  );

  useEffect(() => {
    setRemaining(computeRemaining(targetMs));
    const interval = window.setInterval(() => {
      setRemaining(computeRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [targetMs]);

  const pad = (val: number) => String(val).padStart(2, '0');

  const startUtc = new Date(targetMs)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  const endUtc = new Date(targetMs + 6 * 60 * 60 * 1000)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const googleCalendarUrl =
    'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
    encodeURIComponent(`Pernikahan ${config.coupleShortName}`) +
    `&dates=${startUtc}/${endUtc}&details=` +
    encodeURIComponent(
      `${config.akadTitle} (${config.akadTime}) & ${config.resepsiTitle} (${config.resepsiTime}).`
    ) +
    '&location=' +
    encodeURIComponent(config.venueDisplayName || config.eventCityDisplay);

  const units = [
    { label: 'Dinten · Hari', shortLabel: 'Hari', value: pad(remaining.days) },
    { label: 'Jam', shortLabel: 'Jam', value: pad(remaining.hours) },
    { label: 'Menit', shortLabel: 'Menit', value: pad(remaining.minutes) },
    { label: 'Detik', shortLabel: 'Detik', value: pad(remaining.seconds) },
  ];

  return (
    <section
      aria-labelledby="countdown-heading"
      className="keraton-velvet-bg text-[#FFF6E5] border-y border-[#D4AF6A]/40 overflow-hidden"
    >
      <BatikKawungStrip dark />

      <div className="py-14 sm:py-18 px-4 sm:px-6 max-w-5xl mx-auto">
        <RoyalReveal className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
          <div className="max-w-md">
            <p className="text-xs tracking-[0.14em] text-[#E2BF78] mb-2">
              {config.countdownEyebrow}
            </p>
            <h2
              id="countdown-heading"
              className="font-serif text-3xl sm:text-4xl font-medium text-[#FFF6E5] leading-tight"
            >
              {remaining.isPast ? 'Dinten Pahargyan Sampun Dumugi' : config.countdownHeading}
            </h2>
            <p className="text-sm text-[#DECBA8] mt-3 leading-relaxed">
              {config.eventDateDisplay} · {config.eventTimeDisplay}. Kehadiran serta doa restu Anda merupakan kehormatan ageng bagi kami.
            </p>
            <a
              href={googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] border border-[#D4AF6A]/55 bg-[#2D1D13] text-xs font-medium text-[#F7EBD5] rounded-lg hover:bg-[#3A2619] transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-4 h-4 text-[#E2BF78]" aria-hidden="true" />
              <span>Simpan ke Kalender</span>
            </a>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:gap-4 w-full lg:w-auto lg:min-w-[460px]">
            {units.map((unit, idx) => (
              <motion.div
                key={unit.shortLabel}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: ROYAL_EASE }}
                className="relative border border-[#D4AF6A]/40 bg-[#180F0A]/85 rounded-xl py-4 px-2 sm:py-6 sm:px-4 text-center"
              >
                <JavaneseCorners dark />
                <div className="font-serif text-3xl sm:text-5xl font-semibold text-[#E2BF78] tabular-nums leading-none">
                  {unit.value}
                </div>
                <div className="text-[11px] sm:text-xs text-[#DECBA8] mt-2 tracking-wide">
                  <span className="sm:hidden">{unit.shortLabel}</span>
                  <span className="hidden sm:inline">{unit.label}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </RoyalReveal>
      </div>

      <BatikKawungStrip dark />
    </section>
  );
};
