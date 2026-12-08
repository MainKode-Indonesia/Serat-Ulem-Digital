import React, { useState } from 'react';
import { Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ROYAL_EASE } from './RoyalMotion';

interface AudioControlProps {
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onChangeVolume: (val: number) => void;
}

export const AudioControl: React.FC<AudioControlProps> = ({
  isPlaying,
  volume,
  isMuted,
  onTogglePlay,
  onToggleMute,
  onChangeVolume,
}) => {
  const [expanded, setExpanded] = useState(false);

  const effectiveVolume = isMuted ? 0 : Math.round(volume * 100);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: ROYAL_EASE }}
            className="bg-[#21150E]/95 backdrop-blur-md border border-[#D4AF6A]/45 rounded-2xl p-4 shadow-xl w-64 text-[#FFF6E5]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-xs font-medium text-[#E2BF78]">Musik Latar</p>
                <p className="text-[11px] text-[#DECBA8]">
                  {isPlaying ? 'Gending Akustik Diputar' : 'Musik Dijeda'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
                className="w-10 h-10 rounded-lg border border-[#D4AF6A]/40 bg-[#2D1D13] flex items-center justify-center text-[#FFF6E5] hover:bg-[#3A2619] transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#DECBA8]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#E2BF78]" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="audio-volume-slider" className="sr-only">
                Volume musik latar
              </label>
              <input
                id="audio-volume-slider"
                type="range"
                min={0}
                max={100}
                value={effectiveVolume}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#D4AF6A] h-2 rounded-lg cursor-pointer"
              />
              <span className="text-xs text-[#DECBA8] tabular-nums w-9 text-right">
                {effectiveVolume}%
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-1.5 bg-[#21150E]/95 backdrop-blur-md border border-[#D4AF6A]/50 rounded-xl p-1 shadow-lg">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
          className="min-h-[44px] min-w-[44px] px-3.5 rounded-lg bg-gradient-to-r from-[#C89B49] to-[#E2BF78] text-[#21150E] flex items-center justify-center gap-2 text-xs font-semibold hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Play className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label="Atur volume musik"
          aria-expanded={expanded}
          className="min-h-[44px] min-w-[44px] rounded-lg text-[#E2BF78] hover:bg-[#332116] flex items-center justify-center transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
