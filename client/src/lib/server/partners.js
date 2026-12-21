import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Partner logos, discovered from /public/partners at build time.
 *
 * To add a partner: drop the logo file (png/jpg/webp/svg) into public/partners.
 * It appears on the homepage strip and the Development Partners page on the
 * next build. Add an entry to NAMES below for a proper display name / order.
 */
const DIR = path.join(process.cwd(), "public", "partners");
const EXT = /\.(png|jpe?g|webp|avif|svg)$/i;

// key (lowercased file name without extension) → full name. Order here = display order.
const NAMES = {
  fme: "Federal Ministry of Education",
  unicef: "UNICEF",
  worldbank: "World Bank Group",
  usaid: "USAID",
  savethechildren: "Save the Children",
  ubec: "Universal Basic Education Commission",
  nerdc: "Nigerian Educational Research and Development Council",
  nbte: "National Board for Technical Education",
  noun: "National Open University of Nigeria",
  nti: "National Teachers' Institute",
  coderina: "Coderina EdTech",
};
const ORDER = Object.keys(NAMES);

const prettify = (key) =>
  key.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\b\w/g, (c) => c.toUpperCase());

/** @returns {Promise<{ name: string, src: string, width: number, height: number }[]>} */
export async function getPartnerLogos() {
  let files = [];
  try {
    files = (await fs.readdir(DIR)).filter((f) => EXT.test(f));
  } catch {
    return [];
  }

  const logos = await Promise.all(
    files.map(async (file) => {
      const base = file.replace(EXT, "");
      const key = base.toLowerCase();
      let width = 300;
      let height = 150;
      let crop = null;
      try {
        const full = path.join(DIR, file);
        const meta = await sharp(full).metadata();
        width = meta.width || width;
        height = meta.height || height;
        // Find the logo's real content box (ignores empty margins baked into
        // the file) so every logo is framed tightly, whatever the upload.
        const { info } = await sharp(full).trim({ threshold: 40 }).toBuffer({ resolveWithObject: true });
        const x = -(info.trimOffsetLeft || 0);
        const y = -(info.trimOffsetTop || 0);
        if (info.width > 8 && info.height > 8 && (info.width < width || info.height < height)) {
          crop = { x, y, width: info.width, height: info.height };
        }
      } catch {
        /* unreadable or untrimmable image: show it whole */
      }
      return {
        key,
        name: NAMES[key] || prettify(base),
        src: `/partners/${encodeURIComponent(file)}`,
        width,
        height,
        crop: crop || { x: 0, y: 0, width, height },
      };
    })
  );

  const rank = (k) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length);
  return logos
    .sort((a, b) => rank(a.key) - rank(b.key) || a.name.localeCompare(b.name))
    .map(({ key, ...logo }) => logo);
}
