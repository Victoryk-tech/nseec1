/**
 * next/image loader.
 *
 * Cloudinary images (all CMS uploads) are resized on Cloudinary's CDN to the
 * exact width the browser asks for, in the best format it supports
 * (AVIF/WebP via f_auto) at an automatic quality (q_auto). That typically cuts
 * image bytes by 70–90% versus serving the original upload.
 *
 * Every other source (local /public files, external og:images from news sites)
 * is returned unchanged, so no remote host ever has to be allow-listed.
 */
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

export default function imageLoader({ src, width, quality }) {
  const m = typeof src === "string" && src.match(CLOUDINARY_UPLOAD);
  if (!m) return src;
  const q = quality ? `q_${quality}` : "q_auto";
  return `${m[1]}f_auto,${q},c_limit,w_${width}/${m[2]}`;
}
