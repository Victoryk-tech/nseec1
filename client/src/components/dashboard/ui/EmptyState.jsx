// Hand-drawn SVG illustrations for empty states, in the NSSEC palette.
// Inline SVG: crisp at any size, no extra network requests, ~1–2 KB each.
import { useId } from "react";

const C = {
  ink: "#082c2c",
  deep: "#0e4f6b",
  teal: "#24c2c2",
  mint: "#7de3e3",
  wash: "#e6f8f8",
  paper: "#ffffff",
  line: "#d5e4e6",
  muted: "#9fb8bb",
  amber: "#f6b94a",
  rose: "#f47c86",
};

/** Shared backdrop: soft gradient blob + floating sparkles. */
function Backdrop({ id }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-blob`} cx="50%" cy="55%" r="60%">
          <stop offset="0%" stopColor={C.wash} />
          <stop offset="100%" stopColor="#f4fbfb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C.paper} />
          <stop offset="100%" stopColor="#f3f9f9" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="78" rx="86" ry="62" fill={`url(#${id}-blob)`} />
      <ellipse cx="100" cy="132" rx="54" ry="5" fill={C.ink} opacity="0.06" />
      <g fill={C.teal}>
        <path d="M28 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity="0.55" />
        <circle cx="170" cy="34" r="3" opacity="0.35" />
        <circle cx="176" cy="96" r="2" opacity="0.4" />
        <circle cx="22" cy="98" r="2.5" opacity="0.3" />
      </g>
      <path d="M164 58l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill={C.amber} opacity="0.8" />
    </>
  );
}

const Card = ({ id, x, y, w, h, r = 8 }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-card)`} stroke={C.line} strokeWidth="1.5" />
);

const ART = {
  inbox: (id) => (
    <>
      <Card id={id} x={52} y={38} w={96} h={66} r={10} />
      <path d="M52 72h28l6 10h28l6-10h28" fill="none" stroke={C.line} strokeWidth="1.5" />
      <path d="M52 72h28l6 10h28l6-10h28v22a10 10 0 0 1-10 10H62a10 10 0 0 1-10-10z" fill={C.wash} />
      <rect x="70" y="26" width="60" height="38" rx="6" fill={C.paper} stroke={C.teal} strokeWidth="1.5" transform="rotate(-6 100 45)" />
      <path d="M74 31l26 17 26-17" fill="none" stroke={C.teal} strokeWidth="1.5" transform="rotate(-6 100 45)" />
      <circle cx="142" cy="32" r="9" fill={C.teal} />
      <path d="M138 32l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  people: (id) => (
    <>
      <Card id={id} x={46} y={46} w={108} h={64} r={12} />
      <circle cx="80" cy="70" r="11" fill={C.mint} />
      <path d="M62 100c2-11 10-17 18-17s16 6 18 17" fill={C.mint} />
      <circle cx="120" cy="66" r="13" fill={C.teal} />
      <path d="M99 100c2-13 11-20 21-20s19 7 21 20" fill={C.teal} />
      <circle cx="150" cy="44" r="10" fill={C.paper} stroke={C.teal} strokeWidth="1.5" />
      <path d="M150 39v10M145 44h10" stroke={C.teal} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  bell: (id) => (
    <>
      <circle cx="100" cy="70" r="40" fill={C.paper} stroke={C.line} strokeWidth="1.5" />
      <path d="M84 84V68a16 16 0 0 1 32 0v16l5 6H79z" fill={C.teal} />
      <rect x="95" y="46" width="10" height="6" rx="3" fill={C.deep} />
      <path d="M94 92a6 6 0 0 0 12 0" fill={C.deep} />
      <path d="M68 60c-4 4-6 9-6 15M132 60c4 4 6 9 6 15" fill="none" stroke={C.mint} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="128" cy="44" r="8" fill={C.paper} stroke={C.teal} strokeWidth="1.5" />
      <path d="M124.5 44l2.5 2.5 4.5-5" fill="none" stroke={C.teal} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  documents: (id) => (
    <>
      <Card id={id} x={58} y={40} w={64} h={80} />
      <rect x="78" y="30" width="64" height="80" rx="8" fill={C.paper} stroke={C.teal} strokeWidth="1.5" />
      <path d="M126 30v14a4 4 0 0 0 4 4h12" fill={C.wash} stroke={C.teal} strokeWidth="1.5" />
      <rect x="88" y="58" width="40" height="5" rx="2.5" fill={C.mint} />
      <rect x="88" y="69" width="44" height="4" rx="2" fill={C.line} />
      <rect x="88" y="78" width="34" height="4" rx="2" fill={C.line} />
      <rect x="88" y="87" width="40" height="4" rx="2" fill={C.line} />
      <circle cx="140" cy="102" r="11" fill={C.teal} />
      <path d="M140 97v10M135 102h10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  search: (id) => (
    <>
      <Card id={id} x={48} y={44} w={92} h={60} />
      <rect x="60" y="58" width="44" height="5" rx="2.5" fill={C.line} />
      <rect x="60" y="70" width="60" height="5" rx="2.5" fill={C.line} />
      <rect x="60" y="82" width="34" height="5" rx="2.5" fill={C.line} />
      <circle cx="128" cy="76" r="20" fill={C.paper} fillOpacity="0.9" stroke={C.teal} strokeWidth="4" />
      <path d="M142 91l14 14" stroke={C.deep} strokeWidth="6" strokeLinecap="round" />
      <path d="M121 72q7-6 14 0" fill="none" stroke={C.mint} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  shield: () => (
    <>
      <path d="M100 26l38 14v26c0 24-16 42-38 50-22-8-38-26-38-50V40z" fill={C.paper} stroke={C.line} strokeWidth="1.5" />
      <path d="M100 36l28 10v20c0 18-12 31-28 37-16-6-28-19-28-37V46z" fill={C.teal} />
      <path d="M88 70l8 8 16-17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="140" y="80" width="26" height="18" rx="4" fill={C.paper} stroke={C.teal} strokeWidth="1.5" />
      <path d="M146 80v-5a7 7 0 0 1 14 0v5" fill="none" stroke={C.teal} strokeWidth="1.5" />
    </>
  ),
  school: (id) => (
    <>
      <path d="M100 30l46 22H54z" fill={C.deep} />
      <Card id={id} x={60} y={52} w={80} h={56} r={4} />
      <rect x="92" y="80" width="16" height="28" rx="2" fill={C.teal} />
      {[68, 116].map((x) => (
        <g key={x}>
          <rect x={x} y="62" width="16" height="12" rx="2" fill={C.wash} stroke={C.mint} />
          <rect x={x} y="84" width="16" height="12" rx="2" fill={C.wash} stroke={C.mint} />
        </g>
      ))}
      <path d="M100 18v12" stroke={C.ink} strokeWidth="1.5" />
      <path d="M100 18h12l-3 4 3 4h-12z" fill={C.amber} />
    </>
  ),
  tags: (id) => (
    <>
      <path d="M58 54h44l24 24-30 30-38-38z" fill={C.paper} stroke={C.line} strokeWidth="1.5" />
      <path d="M76 40h44l24 24-30 30-38-38z" fill={C.teal} />
      <circle cx="92" cy="56" r="5" fill="#fff" />
      <path d="M98 72h22M104 81h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <Card id={id} x={128} y={92} w={32} h={20} r={6} />
      <path d="M136 102h16" stroke={C.mint} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  gallery: (id) => (
    <>
      <rect x="50" y="46" width="78" height="60" rx="8" fill={C.paper} stroke={C.line} strokeWidth="1.5" transform="rotate(-6 89 76)" />
      <Card id={id} x={70} y={36} w={84} h={64} />
      <rect x="78" y="44" width="68" height="48" rx="5" fill={C.wash} />
      <circle cx="96" cy="58" r="6" fill={C.amber} />
      <path d="M80 90l18-20 12 12 10-9 24 17z" fill={C.teal} />
      <path d="M118 73l10-9 18 26h-16z" fill={C.deep} opacity="0.85" />
    </>
  ),
  checklist: (id) => (
    <>
      <Card id={id} x={62} y={32} w={76} h={92} />
      <rect x="84" y="26" width="32" height="12" rx="4" fill={C.deep} />
      {[52, 72, 92].map((y, i) => (
        <g key={y}>
          <rect x="74" y={y} width="12" height="12" rx="3" fill={i < 2 ? C.teal : C.paper} stroke={C.teal} strokeWidth="1.5" />
          {i < 2 && <path d={`M77 ${y + 6}l2.5 2.5 4.5-5`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="92" y={y + 4} width={i === 1 ? 26 : 34} height="4" rx="2" fill={C.line} />
        </g>
      ))}
    </>
  ),
  chart: (id) => (
    <>
      <Card id={id} x={46} y={36} w={108} h={76} r={10} />
      {[[62, 88, 16], [82, 74, 30], [102, 82, 22], [122, 60, 44]].map(([x, y, h]) => (
        <rect key={x} x={x} y={y} width="14" height={h} rx="3" fill={x === 122 ? C.teal : C.mint} />
      ))}
      <path d="M60 80l22-14 20 8 26-22" fill="none" stroke={C.deep} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="128" cy="52" r="4" fill={C.amber} />
    </>
  ),
};

/**
 * Friendly empty state with illustration.
 *   art     inbox | people | bell | documents | search | shield | school | tags | gallery | checklist | chart
 *   size    "md" (tables/pages) | "sm" (panels)
 *   action  optional <button>/<Link> rendered below
 */
export default function EmptyState({ art = "inbox", title, description, action, size = "md", className = "" }) {
  const id = useId().replace(/:/g, "");
  const draw = ART[art] || ART.inbox;
  const sm = size === "sm";
  return (
    <div className={`flex flex-col items-center justify-center text-center ${sm ? "py-8 px-4" : "py-14 px-6"} ${className}`}>
      <svg viewBox="0 0 200 140" className={sm ? "w-32 h-auto" : "w-44 sm:w-52 h-auto"} role="img" aria-hidden="true">
        <Backdrop id={id} />
        {draw(id)}
      </svg>
      {title && <p className={`mt-3 font-semibold text-gray-800 ${sm ? "text-sm" : "text-base"}`}>{title}</p>}
      {description && <p className={`mt-1 text-gray-500 max-w-sm ${sm ? "text-xs" : "text-sm"}`}>{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
