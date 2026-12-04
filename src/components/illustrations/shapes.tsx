import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/* Hand-drawn decorative pieces shared by the homepage and ordering pages.
   Everything is inline SVG (no image requests) and purely decorative. */

export type Tone = "mint" | "sky" | "gold" | "lavender" | "ink" | "canvas" | "white";

const TONE: Record<Tone, { blob: string; text: string }> = {
  mint: { blob: "bg-mint", text: "text-mint-ink" },
  sky: { blob: "bg-sky", text: "text-sky-ink" },
  gold: { blob: "bg-gold-soft", text: "text-gold-ink" },
  lavender: { blob: "bg-lavender", text: "text-lavender-ink" },
  ink: { blob: "bg-ink", text: "text-white" },
  canvas: { blob: "bg-canvas", text: "text-ink" },
  white: { blob: "bg-white", text: "text-ink" },
};

const BLOB_RADII = [
  "rounded-[46%_54%_52%_48%/55%_46%_54%_45%]",
  "rounded-[54%_46%_44%_56%/47%_56%_44%_53%]",
  "rounded-[50%_50%_42%_58%/58%_44%_56%_42%]",
];

/** A soft pebble shape drawn with CSS, so it stays crisp at any size. */
export function Blob({
  tone = "mint",
  shape = 0,
  className,
  style,
}: {
  tone?: Tone;
  shape?: 0 | 1 | 2;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute", TONE[tone].blob, BLOB_RADII[shape], className)}
      style={style}
    />
  );
}

/** A curved dotted route from "ordered" to "delivered", with a paper plane on it. */
export function FlightPath({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 190" fill="none" aria-hidden="true" className={className}>
      <path
        d="M10 158c92 0 118-118 240-114 122 4 128 124 298 86"
        stroke="var(--color-ink)"
        strokeOpacity="0.3"
        strokeWidth="1.5"
        strokeDasharray="0.5 9"
        strokeLinecap="round"
      />
      <circle cx="10" cy="158" r="5" fill="var(--color-mint-ink)" />
      <circle cx="10" cy="158" r="11" stroke="var(--color-mint-ink)" strokeOpacity="0.25" strokeWidth="1.6" />
      <circle cx="548" cy="130" r="6.5" fill="#ffffff" stroke="var(--color-ink)" strokeWidth="1.7" />
      <circle cx="548" cy="130" r="13.5" stroke="var(--color-ink)" strokeOpacity="0.18" strokeWidth="1.5" />
    </svg>
  );
}

/** Folded paper plane. */
export function PaperPlane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <path
        d="M45 5 3 21l14.5 6L45 5Z"
        fill="#ffffff"
        stroke="var(--color-ink)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M45 5 17.5 27 22 42l6.5-11L45 5Z"
        fill="var(--color-mint)"
        stroke="var(--color-ink)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M45 5 28.5 31" stroke="var(--color-ink)" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/** Circular postal stamp with a short text ring and cancellation lines. */
export function Postmark({
  text = "CHECKLY  •  INTERNATIONAL  •  ",
  className,
}: {
  text?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={className}>
      <defs>
        <path id="checkly-postmark-ring" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0" />
      </defs>
      <circle cx="60" cy="60" r="55.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="60" cy="60" r="30.5" stroke="currentColor" strokeWidth="1.3" />
      <text
        fontSize="9.2"
        fontWeight="600"
        letterSpacing="2.7"
        fill="currentColor"
        fontFamily="var(--font-sans)"
      >
        <textPath href="#checkly-postmark-ring">{text}</textPath>
      </text>
      <path d="M47 53h26M47 60h26M47 67h26" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/** Four-point sparkle. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 1.5c.7 5.9 4.6 9.8 10.5 10.5-5.9.7-9.8 4.6-10.5 10.5C11.3 16.6 7.4 12.7 1.5 12 7.4 11.3 11.3 7.4 12 1.5Z" fill="currentColor" />
    </svg>
  );
}

/** The soft wave that separates two full-width sections. Fill matches the section below it. */
export function Wave({ flip = false, className }: { flip?: boolean; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none text-canvas", flip && "rotate-180", className)}>
      <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="block h-10 w-full sm:h-16">
        <path d="M0 90V46C230 2 470 0 720 30s490 46 720 6v54H0Z" fill="currentColor" />
      </svg>
    </div>
  );
}

/* ---- Spot icons ----------------------------------------------------------
   Drawn in a 64×64 grid, one consistent 2.2px ink stroke, a small accent fill. */

const STROKE = {
  stroke: "var(--color-ink)",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export type SpotIconKind = "pick" | "details" | "preview" | "pay" | "deliver" | "shield";

function SpotGlyph({ kind }: { kind: SpotIconKind }) {
  switch (kind) {
    case "pick": // a stack of checks, the top one chosen
      return (
        <g {...STROKE}>
          <path d="M16 20h26a4 4 0 0 1 4 4v22" opacity="0.35" />
          <path d="M12 16h26a4 4 0 0 1 4 4v22" opacity="0.6" />
          <rect x="8" y="12" width="34" height="22" rx="4" fill="#ffffff" />
          <path d="M14 19h12M14 24h7" />
          <rect x="29" y="17" width="9" height="6" rx="1.2" fill="var(--color-mint)" />
          <path d="m38 41 4.5 4.5L51 35" stroke="var(--color-mint-ink)" />
        </g>
      );
    case "details": // pencil on a form
      return (
        <g {...STROKE}>
          <path d="M12 8h28l8 8v32a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" fill="#ffffff" />
          <path d="M40 8v8h8" />
          <path d="M15 22h14M15 29h20" />
          <path d="M15 40h9" stroke="var(--color-sky-ink)" />
          <path
            d="m28 46 2.6-9.2L47 20.4a3 3 0 0 1 4.2 0l1.4 1.4a3 3 0 0 1 0 4.2L36.2 42.4 27 45Z"
            fill="var(--color-gold)"
          />
          <path d="m44.5 23 5.5 5.5" />
        </g>
      );
    case "preview": // eye over a check
      return (
        <g {...STROKE}>
          <rect x="7" y="14" width="42" height="24" rx="4" fill="#ffffff" />
          <path d="M7 20h42" />
          <path d="M13 30h13" />
          <rect x="31" y="26.5" width="12" height="7" rx="1.4" fill="var(--color-mint)" />
          <path
            d="M14 50s5.5-7.5 14-7.5S42 50 42 50s-5.5 7.5-14 7.5S14 50 14 50Z"
            fill="#ffffff"
          />
          <circle cx="28" cy="50" r="3.2" fill="var(--color-ink)" />
        </g>
      );
    case "pay": // coin with a tick and orbit
      return (
        <g {...STROKE}>
          <circle cx="28" cy="32" r="16" fill="#ffffff" />
          <circle cx="28" cy="32" r="11" strokeDasharray="2 4" opacity="0.6" />
          <path d="m23 32.5 3.5 3.5 6.5-7.5" stroke="var(--color-mint-ink)" />
          <path d="M47 20a22 22 0 0 1 0 24" opacity="0.5" />
          <circle cx="49" cy="16" r="3" fill="var(--color-gold)" />
        </g>
      );
    case "deliver": // parcel on the move with a location pin
      return (
        <g {...STROKE}>
          <path d="M20 18h22l6 6v22a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V18Z" fill="#ffffff" />
          <path d="M42 18v6h6" />
          <path d="M26 30h10M26 36h6" />
          <path d="M6 26h8M4 33h7M7 40h5" opacity="0.5" />
          <path
            d="M44 36c-5 0-9 3.8-9 8.6 0 6.2 9 12.4 9 12.4s9-6.2 9-12.4c0-4.8-4-8.6-9-8.6Z"
            fill="var(--color-lavender)"
          />
          <circle cx="44" cy="44.5" r="2.6" fill="var(--color-ink)" />
        </g>
      );
    default: // shield with a tick
      return (
        <g {...STROKE}>
          <path d="M28 7 44 13v14c0 11-6.8 19-16 23-9.2-4-16-12-16-23V13L28 7Z" fill="#ffffff" />
          <path d="M28 7 44 13v14c0 11-6.8 19-16 23V7Z" fill="var(--color-mint)" stroke="none" />
          <path d="M28 7 44 13v14c0 11-6.8 19-16 23V7Z" />
          <path d="m20.5 29 5.5 5.5 10-11" />
        </g>
      );
  }
}

/** A spot icon: the glyph on a soft pebble of the given tone. */
export function SpotIcon({
  kind,
  tone = "mint",
  shape = 0,
  className,
}: {
  kind: SpotIconKind;
  tone?: Tone;
  shape?: 0 | 1 | 2;
  className?: string;
}) {
  const dark = tone === "ink";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative grid aspect-square w-14 shrink-0 place-items-center sm:w-16",
        TONE[tone].blob,
        BLOB_RADII[shape],
        className
      )}
    >
      <svg
        viewBox="0 0 56 56"
        className="h-8 w-8 sm:h-9 sm:w-9"
        style={dark ? { filter: "invert(1) grayscale(1)" } : undefined}
      >
        <SpotGlyph kind={kind} />
      </svg>
    </div>
  );
}

/* ---- Scene illustrations ------------------------------------------------- */

/** An envelope carrying a check, with a stamp, a postmark and travel lines. */
export function EnvelopeIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 230" fill="none" aria-hidden="true" className={className}>
      {/* travel lines */}
      <path d="M14 96h30M4 112h24M18 128h20" stroke="var(--color-ink)" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
      {/* envelope back */}
      <rect x="44" y="84" width="236" height="130" rx="12" fill="#ffffff" stroke="var(--color-ink)" strokeWidth="2" />
      {/* the check peeking out */}
      <g transform="rotate(-4 160 92)">
        <rect x="70" y="26" width="186" height="86" rx="5" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.6" />
        <path d="M70 26h9v86h-9a5 5 0 0 1-5-5V31a5 5 0 0 1 5-5Z" fill="var(--color-mint)" />
        <path d="M90 42h62M90 51h38" stroke="var(--color-ink)" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        <rect x="212" y="40" width="32" height="14" rx="2.5" stroke="var(--color-ink)" strokeWidth="1.6" />
        <path d="M90 92h104" stroke="var(--color-ink)" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M90 82c22-6 40 6 62 0s42-6 58 0" stroke="var(--color-ink)" strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* stamp */}
      <g transform="rotate(6 262 44)">
        <rect x="240" y="22" width="46" height="54" fill="#ffffff" stroke="var(--color-ink)" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="246.5" y="28.5" width="33" height="33" rx="3" fill="var(--color-lavender)" />
        <path d="M253 52 272 38l-5 17-4.5-6.5-9.5 3.5Z" fill="#ffffff" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M250 69h26" stroke="var(--color-ink)" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(196 8) scale(0.52)" style={{ color: "var(--color-sky-ink)" }}>
        <circle cx="60" cy="60" r="55.5" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="60" cy="60" r="30.5" stroke="currentColor" strokeWidth="2.4" />
        <path d="M43 52h34M43 60h34M43 68h34" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M6 84c30-10 78-10 108 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="5 7" />
      </g>
      {/* envelope front */}
      <path
        d="M44 96.5V202a12 12 0 0 0 12 12h212a12 12 0 0 0 12-12V96.5l-101 66a20 20 0 0 1-22 0l-113-66Z"
        fill="#ffffff"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m50 208 84-60M274 208l-84-60" stroke="var(--color-ink)" strokeOpacity="0.22" strokeWidth="1.6" />
      {/* delivery pin */}
      <path
        d="M262 166c-11 0-20 8.4-20 18.9 0 13.6 20 27.1 20 27.1s20-13.5 20-27.1c0-10.5-9-18.9-20-18.9Z"
        fill="var(--color-mint)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="262" cy="185" r="5.6" fill="var(--color-ink)" />
    </svg>
  );
}

/** USD and NGN passing between each other, with a "today's rate" tag. */
export function FxIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" fill="none" aria-hidden="true" className={className}>
      <path
        d="M36 150c70 44 178 44 248 0"
        stroke="var(--color-ink)"
        strokeOpacity="0.3"
        strokeWidth="1.8"
        strokeDasharray="1 8"
        strokeLinecap="round"
      />
      {/* USD coin */}
      <circle cx="106" cy="106" r="62" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
      <circle cx="106" cy="106" r="52" stroke="var(--color-ink)" strokeOpacity="0.28" strokeWidth="1.4" strokeDasharray="2 5" />
      <text
        x="106"
        y="100"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontSize="40"
        fill="var(--color-ink)"
      >
        US$
      </text>
      <path d="M84 122h44" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" />
      <text x="106" y="140" textAnchor="middle" fontFamily="var(--font-sans)" fontSize="10.5" fontWeight="600" letterSpacing="2" fill="var(--color-ink-soft)">
        YOU SEE
      </text>
      {/* NGN coin */}
      <circle cx="214" cy="112" r="62" fill="var(--color-ink)" stroke="var(--color-ink)" strokeWidth="2" />
      <circle cx="214" cy="112" r="52" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" strokeDasharray="2 5" />
      <text x="214" y="106" textAnchor="middle" fontFamily="var(--font-display)" fontSize="40" fill="#ffffff">
        ₦
      </text>
      <path d="M192 122h44" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
      <text x="214" y="140" textAnchor="middle" fontFamily="var(--font-sans)" fontSize="10.5" fontWeight="600" letterSpacing="2" fill="#ffffff" fillOpacity="0.75">
        YOU PAY
      </text>
      {/* exchange arrows */}
      <path
        d="M132 50c22-22 46-26 66-12"
        stroke="var(--color-mint-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m190 30 10 8-13 4" stroke="var(--color-mint-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M190 176c-22 18-48 18-66 4"
        stroke="var(--color-gold-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m132 192-10-9 13-4" stroke="var(--color-gold-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* rate tag */}
      <g transform="rotate(-6 250 40)">
        <rect x="216" y="26" width="92" height="30" rx="15" fill="var(--color-gold-soft)" stroke="var(--color-gold-line)" />
        <circle cx="231" cy="41" r="3" fill="var(--color-gold-ink)" />
        <path d="M241 41h54" stroke="var(--color-gold-ink)" strokeWidth="2" strokeLinecap="round" strokeDasharray="9 6" />
      </g>
    </svg>
  );
}

/** A shield under a lock — payments are verified on the server, never faked. */
export function ShieldIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" fill="none" aria-hidden="true" className={className}>
      <path
        d="M148 16c40 0 92 10 100 48 8 38-20 84-62 102-42 18-98 6-124-24C36 112 30 70 48 42 66 14 108 16 148 16Z"
        fill="var(--color-canvas)"
      />
      <path
        d="M150 30l72 25v58c0 44-30 74-72 91-42-17-72-47-72-91V55l72-25Z"
        fill="#ffffff"
        stroke="var(--color-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M150 30v184c42-17 72-47 72-91V55l-72-25Z" fill="var(--color-mint)" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M150 30v184" stroke="var(--color-ink)" strokeWidth="2.2" />
      <path
        d="m118 118 22 22 44-46"
        stroke="var(--color-ink)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* lock */}
      <g transform="translate(214 134)">
        <circle cx="44" cy="44" r="42" fill="var(--color-gold-soft)" stroke="var(--color-gold-line)" />
        <rect x="28" y="42" width="32" height="26" rx="7" fill="#ffffff" stroke="var(--color-ink)" strokeWidth="2.2" />
        <path d="M34 42v-8a10 10 0 0 1 20 0v8" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="44" cy="53" r="3.2" fill="var(--color-ink)" />
      </g>
      <path d="M44 196c4-6 8-6 12 0M270 34c3-4.5 6-4.5 9 0M282 186c3-4.5 6-4.5 9 0" stroke="var(--color-ink)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
