import React from 'react';

/**
 * Royal Javanese Keraton Gunungan (Kayon) crest & filigree divider
 */
export const GununganDivider: React.FC<{
  dark?: boolean;
  className?: string;
}> = ({ dark = false, className = '' }) => {
  const stroke = dark ? '#D4AF6A' : '#8A6024';
  const line = dark ? 'rgba(212,175,106,0.38)' : 'rgba(138,96,36,0.35)';

  return (
    <div
      className={`flex items-center justify-center gap-4 w-full max-w-md mx-auto ${className}`}
      aria-hidden="true"
    >
      <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${line}, transparent)` }} />
      <svg
        width="56"
        height="42"
        viewBox="0 0 56 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {/* Outer Gunungan silhouette */}
        <path
          d="M28 2C24 10 14 18 14 29C14 35.5 20.5 39 28 39C35.5 39 42 35.5 42 29C42 18 32 10 28 2Z"
          stroke={stroke}
          strokeWidth="1.4"
        />
        {/* Inner sacred tree flame */}
        <path
          d="M28 8C25.5 14 19 20 19 28.5C19 32.8 23 35.5 28 35.5C33 35.5 37 32.8 37 28.5C37 20 30.5 14 28 8Z"
          stroke={stroke}
          strokeWidth="1"
          opacity="0.78"
        />
        {/* Central spine & crown diamond */}
        <path d="M28 12V35" stroke={stroke} strokeWidth="1" opacity="0.7" />
        <path
          d="M28 18L31.5 22L28 26L24.5 22L28 18Z"
          fill={stroke}
          fillOpacity="0.22"
          stroke={stroke}
          strokeWidth="1"
        />
        {/* Side ukiran scrolls */}
        <path
          d="M12 29C8 29 5 26 6 23C7 20.5 10 21.5 10.5 23.5M44 29C48 29 51 26 50 23C49 20.5 46 21.5 45.5 23.5"
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${line}, transparent)` }} />
    </div>
  );
};

/**
 * Royal Javanese Mahkota / Kuluk & Ukiran Keraton Crest
 */
export const KeratonCrownCrest: React.FC<{
  dark?: boolean;
  className?: string;
}> = ({ dark = false, className = '' }) => {
  const gold = dark ? '#E2BF78' : '#8A6024';

  return (
    <svg
      width="88"
      height="36"
      viewBox="0 0 88 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Side wing filigree */}
      <path
        d="M4 26C13 26 19 21 24 14C20 20 19 25 25 27M84 26C75 26 69 21 64 14C68 20 69 25 63 27"
        stroke={gold}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Royal Crown */}
      <path
        d="M31 27L28 13L37 19L44 7L51 19L60 13L57 27H31Z"
        fill={gold}
        fillOpacity="0.16"
        stroke={gold}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Base band */}
      <path
        d="M29 31H59"
        stroke={gold}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Center jewel */}
      <circle cx="44" cy="4" r="2" fill={gold} />
    </svg>
  );
};

/**
 * Javanese Ukiran Gebyok Corner Ornaments for royal frames & cards
 */
export const JavaneseCorners: React.FC<{
  dark?: boolean;
}> = ({ dark = false }) => {
  const stroke = dark ? '#D4AF6A' : '#9E702B';

  const CornerSvg = ({ rotateClass }: { rotateClass: string }) => (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none ${rotateClass}`}
      aria-hidden="true"
    >
      <path
        d="M2 22V6C2 3.8 3.8 2 6 2H22"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M6 16C6 9.5 9.5 6 16 6"
        stroke={stroke}
        strokeWidth="1"
        opacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M7 7L12 12M6 3L9 6M3 6L6 9"
        stroke={stroke}
        strokeWidth="1"
        opacity="0.8"
        strokeLinecap="round"
      />
      <circle cx="6.5" cy="6.5" r="1.5" fill={stroke} />
    </svg>
  );

  return (
    <>
      <div className="absolute top-2.5 left-2.5 pointer-events-none">
        <CornerSvg rotateClass="" />
      </div>
      <div className="absolute top-2.5 right-2.5 pointer-events-none">
        <CornerSvg rotateClass="rotate-90" />
      </div>
      <div className="absolute bottom-2.5 right-2.5 pointer-events-none">
        <CornerSvg rotateClass="rotate-180" />
      </div>
      <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
        <CornerSvg rotateClass="-rotate-90" />
      </div>
    </>
  );
};

/**
 * Repeating Batik Kawung Heritage Band
 */
export const BatikKawungStrip: React.FC<{
  dark?: boolean;
  className?: string;
}> = ({ dark = false, className = '' }) => {
  const fill = dark ? '#D4AF6A' : '#8A6024';

  return (
    <div
      className={`w-full h-5 overflow-hidden select-none opacity-45 ${className}`}
      aria-hidden="true"
    >
      <svg width="100%" height="20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={dark ? 'kawung-dark' : 'kawung-light'}
            width="28"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="14" cy="10" r="1.4" fill={fill} />
            <ellipse
              cx="8"
              cy="10"
              rx="4.2"
              ry="2.2"
              stroke={fill}
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="20"
              cy="10"
              rx="4.2"
              ry="2.2"
              stroke={fill}
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="14"
              cy="4.5"
              rx="2.2"
              ry="3.6"
              stroke={fill}
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="14"
              cy="15.5"
              rx="2.2"
              ry="3.6"
              stroke={fill}
              strokeWidth="0.9"
              fill="none"
            />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="20"
          fill={`url(#${dark ? 'kawung-dark' : 'kawung-light'})`}
        />
      </svg>
    </div>
  );
};
