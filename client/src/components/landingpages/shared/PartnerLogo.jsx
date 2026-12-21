import Image from "next/image";

/**
 * Partner logos come in every shape: long wordmarks (UNICEF, Save the Children)
 * and round seals (NBTE, UBEC, USAID), often with empty margins baked into the
 * file. Two things make them look like one well-set family:
 *
 *  1. Cropping — `logo.crop` (measured at build time, see lib/server/partners)
 *     is the logo's real content box; the empty margin is clipped away.
 *  2. Optical sizing — each logo gets roughly the same *visual area*: width
 *     grows with √(aspect ratio), so a 4:1 wordmark is twice as wide as a
 *     square seal but half as tall, and they read as equals.
 */

const ratioOf = (logo) => (logo.crop?.width || logo.width || 1) / (logo.crop?.height || logo.height || 1);

/**
 * Width (as % of a box whose width:height is `boxRatio`) for a logo, balanced
 * by area and never taller than `maxHeightPct` of the box.
 */
export function logoWidthPercent(logo, { squareWidth = 58, boxRatio = 1.5, maxHeightPct = 92 } = {}) {
  const r = ratioOf(logo);
  return Math.min(100, squareWidth * Math.sqrt(r), (maxHeightPct * r) / boxRatio);
}

/** Pixel box for a logo, balanced the same way (homepage strip). */
export function logoBox(logo, { squareSide = 72, maxWidth = 160, maxHeight = 74 } = {}) {
  const r = ratioOf(logo);
  let h = Math.min(maxHeight, squareSide / Math.sqrt(r));
  let w = h * r;
  if (w > maxWidth) {
    w = maxWidth;
    h = w / r;
  }
  return { width: Math.round(w), height: Math.round(h) };
}

/**
 * The logo cropped to its content box. The wrapper takes the content's aspect
 * ratio; the full image is scaled/offset inside it so margins fall outside.
 */
export function CroppedLogo({ logo, style, sizes, priority = false, decorative = false, loading }) {
  const c = logo.crop || { x: 0, y: 0, width: logo.width, height: logo.height };
  return (
    <span
      className="relative block overflow-hidden"
      style={{ aspectRatio: `${c.width} / ${c.height}`, ...style }}
    >
      <Image
        src={logo.src}
        alt={decorative ? "" : `${logo.name} logo`}
        width={logo.width}
        height={logo.height}
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : loading}
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: `${(logo.width / c.width) * 100}%`,
          height: "auto",
          left: `${(-c.x / c.width) * 100}%`,
          top: `${(-c.y / c.height) * 100}%`,
        }}
      />
    </span>
  );
}

/** A logo centred in its (relatively positioned) parent tile. */
export default function PartnerLogo({ logo, sizes = "(max-width: 640px) 45vw, 280px", priority = false }) {
  return (
    <div className="absolute inset-[10%] flex items-center justify-center">
      <CroppedLogo logo={logo} sizes={sizes} priority={priority} style={{ width: `${logoWidthPercent(logo)}%` }} />
    </div>
  );
}
