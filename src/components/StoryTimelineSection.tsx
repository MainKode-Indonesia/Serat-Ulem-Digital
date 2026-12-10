import React from 'react';
import { motion } from 'motion/react';
import { InvitationConfig } from '../types/invitation';
import {
  BatikKawungStrip,
  GununganDivider,
  JavaneseCorners,
  KeratonCrownCrest,
} from './JavaneseOrnaments';
import { ROYAL_EASE, RoyalReveal } from './RoyalMotion';

interface StoryTimelineSectionProps {
  config: InvitationConfig;
}

export const StoryTimelineSection: React.FC<StoryTimelineSectionProps> = ({
  config,
}) => {
  const milestones = (config.loveStoryItems || []).filter(
    (item) => item && (item.title.trim() || item.story.trim())
  );

  if (!config.showLoveStory || milestones.length === 0) {
    return null;
  }

  return (
    <section
      id="kisah-cinta"
      aria-labelledby="love-story-heading"
      className="py-16 sm:py-24 px-4 sm:px-6 keraton-velvet-bg text-[#FFF6E5] border-y border-[#D4AF6A]/35 relative overflow-x-clip"
    >
      <div className="max-w-5xl mx-auto">
        <RoyalReveal>
          <GununganDivider dark className="mb-10" />
          <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
            <div className="flex justify-center mb-3">
              <KeratonCrownCrest dark />
            </div>
            {config.loveStoryEyebrow && (
              <p className="text-xs tracking-[0.16em] text-[#E2BF78] mb-2">
                {config.loveStoryEyebrow}
              </p>
            )}
            <h2
              id="love-story-heading"
              className="font-serif text-3xl sm:text-5xl font-medium text-[#FFF6E5] text-balance"
            >
              {config.loveStoryHeading}
            </h2>
          </div>
        </RoyalReveal>

        {/* Responsive Royal Timeline Spine + Alternating Editorial Chapters */}
        <div className="relative">
          {/* Vertical Spine: Left rail on mobile, centered axis on desktop */}
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-4 md:left-1/2 md:-translate-x-1/2 w-px bg-gradient-to-b from-transparent via-[#D4AF6A]/55 to-transparent"
          />

          <ol className="space-y-10 md:space-y-12">
            {milestones.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              const chapterNumber = String(idx + 1).padStart(2, '0');

              return (
                <motion.li
                  key={`${idx}-${item.period}-${item.title}`}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.75,
                    delay: idx * 0.08,
                    ease: ROYAL_EASE,
                  }}
                  className="relative grid grid-cols-1 md:grid-cols-2 md:gap-14 items-start"
                >
                  {/* Diamond Node on Spine */}
                  <div
                    aria-hidden="true"
                    className="absolute left-4 md:left-1/2 top-7 -translate-x-1/2 z-10 w-5 h-5 flex items-center justify-center"
                  >
                    <span className="w-3.5 h-3.5 rotate-45 bg-[#21150E] border border-[#E2BF78] shadow-sm flex items-center justify-center">
                      <span className="w-1.5 h-1.5 bg-[#E2BF78]" />
                    </span>
                  </div>

                  {/* Card Column (alternates left/right on md+) */}
                  <div
                    className={`pl-11 md:pl-0 ${
                      isLeft
                        ? 'md:col-start-1 md:text-right'
                        : 'md:col-start-2 md:text-left'
                    }`}
                  >
                    <article className="relative bg-[#1B100A]/85 border border-[#D4AF6A]/40 rounded-2xl p-6 sm:p-8 shadow-md">
                      <JavaneseCorners dark />

                      {/* Clean unboxed typographic metadata */}
                      <div
                        className={`flex flex-wrap items-center gap-2 text-xs text-[#E2BF78] mb-2.5 ${
                          isLeft ? 'md:justify-end' : 'md:justify-start'
                        }`}
                      >
                        <span className="font-serif tabular-nums tracking-wider">
                          {chapterNumber}
                        </span>
                        {item.period && (
                          <>
                            <span aria-hidden="true" className="text-[#D4AF6A]/55">
                              ·
                            </span>
                            <span className="font-medium tracking-wide">
                              {item.period}
                            </span>
                          </>
                        )}
                        {item.location && (
                          <>
                            <span aria-hidden="true" className="text-[#D4AF6A]/55">
                              ·
                            </span>
                            <span className="text-[#DECBA8]">{item.location}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#FFF6E5] mb-3 leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-sm text-[#DECBA8] leading-relaxed">
                        {item.story}
                      </p>
                    </article>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>

        <RoyalReveal delay={0.15}>
          <div className="mt-14 pt-6">
            <BatikKawungStrip dark />
          </div>
        </RoyalReveal>
      </div>
    </section>
  );
};
