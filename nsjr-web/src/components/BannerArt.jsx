import { memo } from 'react'

// Festival-specific hero illustrations (used when no banner image is uploaded).
// Decorations sit on the right so text overlays stay readable on the left/bottom.

const Diya = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="-34" rx="9" ry="20" fill="#fde68a" opacity=".35" />
    <path d="M0 -50 C8 -36 7 -24 0 -18 C-7 -24 -8 -36 0 -50 Z" fill="#fbbf24" />
    <path d="M0 -42 C4 -34 3 -26 0 -22 C-3 -26 -4 -34 0 -42 Z" fill="#fff7ed" />
    <path d="M-34 -14 Q0 -22 34 -14 Q28 14 0 16 Q-28 14 -34 -14 Z" fill="#c2410c" />
    <path d="M-34 -14 Q0 -6 34 -14" fill="none" stroke="#fdba74" strokeWidth="3" />
    <circle cx="-14" cy="2" r="3" fill="#fbbf24" />
    <circle cx="0" cy="5" r="3" fill="#fbbf24" />
    <circle cx="14" cy="2" r="3" fill="#fbbf24" />
  </g>
)

const Firework = ({ x, y, r, c }) => (
  <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="3" strokeLinecap="round">
    {Array.from({ length: 16 }).map((_, i) => {
      const a = (i / 16) * Math.PI * 2
      return <line key={i} x1={Math.cos(a) * r * 0.35} y1={Math.sin(a) * r * 0.35} x2={Math.cos(a) * r} y2={Math.sin(a) * r} opacity={i % 2 ? 0.6 : 1} />
    })}
    <circle r="4" fill={c} stroke="none" />
  </g>
)

const Stars = ({ n = 30, color = '#fff', seed = 1 }) => (
  <g fill={color}>
    {Array.from({ length: n }).map((_, i) => {
      const x = (i * 197 * seed) % 1200
      const y = (i * 89 * seed) % 380
      return <circle key={i} cx={x} cy={y} r={(i % 3) + 1} opacity={0.3 + (i % 5) / 10} />
    })}
  </g>
)

const Lamp = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -150 C10 -132 9 -118 0 -110 C-9 -118 -10 -132 0 -150 Z" fill="#fbbf24" />
    <ellipse cx="0" cy="-130" rx="16" ry="28" fill="#fde68a" opacity=".3" />
    <path d="M-40 -104 Q0 -90 40 -104 L30 -88 Q0 -80 -30 -88 Z" fill="#d97706" />
    <rect x="-6" y="-88" width="12" height="70" fill="#b45309" />
    <circle cy="-52" r="12" fill="#d97706" />
    <path d="M-36 -10 Q0 -26 36 -10 L44 6 L-44 6 Z" fill="#b45309" />
    <rect x="-50" y="6" width="100" height="10" rx="4" fill="#92400e" />
  </g>
)

const scenes = {
  diwali: (
    <>
      <defs>
        <linearGradient id="bg-diwali" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b1640" />
          <stop offset=".6" stopColor="#4a1d6b" />
          <stop offset="1" stopColor="#7c2d12" />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-diwali)" />
      <Stars n={40} color="#fde68a" />
      <Firework x={880} y={140} r={90} c="#fbbf24" />
      <Firework x={1080} y={230} r={70} c="#f472b6" />
      <Firework x={720} y={90} r={50} c="#a78bfa" />
      <circle cx="960" cy="470" r="120" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="6 10" opacity=".5" />
      <circle cx="960" cy="470" r="80" fill="none" stroke="#f472b6" strokeWidth="3" strokeDasharray="2 8" opacity=".6" />
      {[740, 860, 980, 1100].map((x, i) => <Diya key={x} x={x} y={545 - (i % 2) * 18} s={1.1} />)}
    </>
  ),
  pongal: (
    <>
      <defs>
        <linearGradient id="bg-pongal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset=".55" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#fef3c7" />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-pongal)" />
      <circle cx="950" cy="170" r="90" fill="#fff7ed" opacity=".8" />
      <circle cx="950" cy="170" r="120" fill="#fff7ed" opacity=".25" />
      {/* sugarcane */}
      {[1110, 1140].map((x, i) => (
        <g key={x} transform={`rotate(${i ? 8 : -6} ${x} 560)`}>
          <rect x={x - 7} y="200" width="14" height="360" rx="6" fill="#65a30d" />
          {[250, 310, 370, 430, 490].map((y) => <rect key={y} x={x - 8} y={y} width="16" height="5" fill="#365314" />)}
          <path d={`M${x} 205 q-40 -60 -70 -50 M${x} 205 q30 -70 60 -70 M${x} 205 q-5 -70 10 -110`} stroke="#4d7c0f" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* pongal pot */}
      <g transform="translate(900 420)">
        <path d="M-60 -60 Q-70 -110 -20 -118 Q0 -150 25 -120 Q70 -118 60 -60 Z" fill="#fff" />
        <circle cx="-30" cy="-112" r="22" fill="#fff" />
        <circle cx="30" cy="-108" r="20" fill="#fff" />
        <path d="M-95 0 Q-100 -70 -55 -70 L55 -70 Q100 -70 95 0 Q90 80 0 90 Q-90 80 -95 0 Z" fill="#b45309" />
        <rect x="-70" y="-82" width="140" height="18" rx="9" fill="#92400e" />
        <path d="M-92 -10 Q0 20 92 -10" stroke="#fbbf24" strokeWidth="8" fill="none" />
        <path d="M-80 30 Q0 55 80 30" stroke="#16a34a" strokeWidth="6" fill="none" strokeDasharray="10 8" />
        <path d="M-40 -52 q10 -30 40 -24 q-6 30 -40 24z M40 -52 q-10 -30 -40 -24" fill="#15803d" />
      </g>
      {/* kolam dots */}
      <g fill="#fff">
        {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={680 + i * 30} cy={560} r="4" />)}
      </g>
      <path d="M680 560 Q770 500 860 560 Q770 620 680 560" fill="none" stroke="#fff" strokeWidth="3" />
    </>
  ),
  tamilnewyear: (
    <>
      <rect width="1200" height="600" fill="#065f46" />
      <circle cx="960" cy="260" r="220" fill="#fbbf24" opacity=".15" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M${700 + i * 75} 0 q-20 80 0 140 q20 -60 0 -140`} fill="#4ade80" stroke="#15803d" strokeWidth="3" />
      ))}
      <path d="M680 30 Q940 70 1200 30" stroke="#fbbf24" strokeWidth="6" fill="none" />
      <g transform="translate(960 420)">
        <circle r="110" fill="#fde68a" />
        <circle r="80" fill="#f59e0b" />
        <circle r="40" fill="#b91c1c" />
      </g>
    </>
  ),
  ayudha: (
    <>
      <defs>
        <linearGradient id="bg-ayudha" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7f1d1d" />
          <stop offset="1" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-ayudha)" />
      {/* marigold garland */}
      <path d="M620 20 Q900 160 1200 20" fill="none" stroke="#f59e0b" strokeWidth="18" strokeDasharray="1 20" strokeLinecap="round" />
      <path d="M620 20 Q900 160 1200 20" fill="none" stroke="#ea580c" strokeWidth="10" strokeDasharray="1 20" strokeDashoffset="10" strokeLinecap="round" />
      {[700, 800, 900, 1000, 1100].map((x, i) => (
        <path key={x} d={`M${x} ${20 + Math.sin((i / 4) * Math.PI) * 100} q-12 30 0 60 q12 -30 0 -60`} fill="#22c55e" />
      ))}
      <Lamp x={820} y={560} s={1.25} />
      <Lamp x={1060} y={560} s={1.25} />
      <circle cx="940" cy="430" r="70" fill="none" stroke="#fde68a" strokeWidth="4" strokeDasharray="4 10" />
      <path d="M940 380 l12 36 l38 0 l-30 22 l12 36 l-32 -22 l-32 22 l12 -36 l-30 -22 l38 0 z" fill="#fde68a" opacity=".8" />
    </>
  ),
  christmas: (
    <>
      <defs>
        <linearGradient id="bg-xmas" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14532d" />
          <stop offset="1" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-xmas)" />
      <Stars n={50} />
      <g transform="translate(950 560)">
        <path d="M0 -440 L120 -240 L60 -240 L160 -100 L80 -100 L190 40 L-190 40 L-80 -100 L-160 -100 L-60 -240 L-120 -240 Z" fill="#166534" stroke="#052e16" strokeWidth="4" />
        <path d="M0 -455 l10 28 l30 0 l-24 18 l9 28 l-25 -17 l-25 17 l9 -28 l-24 -18 l30 0 z" fill="#fbbf24" />
        <path d="M-90 -170 Q0 -130 90 -190 M-140 -40 Q0 10 140 -60" stroke="#fbbf24" strokeWidth="5" fill="none" />
        {[[-40, -300], [50, -260], [-70, -200], [70, -150], [-100, -60], [0, -80], [110, -20], [-130, 10]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="11" fill={['#ef4444', '#fbbf24', '#f8fafc', '#a855f7'][i % 4]} />
        ))}
        <rect x="-22" y="40" width="44" height="40" fill="#78350f" />
      </g>
      <g transform="translate(700 520)">
        <rect x="-50" y="-40" width="100" height="80" rx="6" fill="#dc2626" />
        <rect x="-8" y="-40" width="16" height="80" fill="#fbbf24" />
        <path d="M0 -40 q-30 -40 -40 -10 M0 -40 q30 -40 40 -10" stroke="#fbbf24" strokeWidth="7" fill="none" />
      </g>
      <g transform="translate(1140 530)">
        <rect x="-40" y="-30" width="80" height="60" rx="6" fill="#f8fafc" />
        <rect x="-6" y="-30" width="12" height="60" fill="#dc2626" />
      </g>
    </>
  ),
  newyear: (
    <>
      <rect width="1200" height="600" fill="#0f172a" />
      <Stars n={60} color="#e0e7ff" seed={3} />
      <Firework x={860} y={180} r={110} c="#fbbf24" />
      <Firework x={1080} y={110} r={70} c="#38bdf8" />
      <Firework x={1040} y={380} r={90} c="#f472b6" />
      <Firework x={720} y={360} r={60} c="#a3e635" />
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={620 + ((i * 131) % 580)} y={(i * 71) % 600} width="10" height="4" rx="2" transform={`rotate(${i * 37} ${620 + ((i * 131) % 580)} ${(i * 71) % 600})`} fill={['#fbbf24', '#f472b6', '#38bdf8', '#a3e635'][i % 4]} />
      ))}
    </>
  ),
  independence: null,
  republic: null,
  summer: (
    <>
      <defs>
        <linearGradient id="bg-summer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-summer)" />
      <circle cx="980" cy="170" r="100" fill="#fde047" />
      <g stroke="#fde047" strokeWidth="8" strokeLinecap="round">
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2
          return <line key={i} x1={980 + Math.cos(a) * 125} y1={170 + Math.sin(a) * 125} x2={980 + Math.cos(a) * 160} y2={170 + Math.sin(a) * 160} />
        })}
      </g>
      <path d="M0 470 Q150 430 300 470 T600 470 T900 470 T1200 470 V600 H0 Z" fill="#0ea5e9" />
      <path d="M0 520 Q150 480 300 520 T600 520 T900 520 T1200 520 V600 H0 Z" fill="#0284c7" />
      <path d="M760 470 q60 -150 140 -160 q-50 30 -60 160 z" fill="#f97316" />
    </>
  ),
  eos: (
    <>
      <rect width="1200" height="600" fill="#be123c" />
      <circle cx="1000" cy="120" r="220" fill="#fb7185" opacity=".35" />
      <circle cx="820" cy="520" r="160" fill="#fda4af" opacity=".25" />
      <g transform="translate(940 330) rotate(-14)">
        <path d="M-150 -80 L110 -80 L170 0 L110 80 L-150 80 Z" fill="#fef3c7" />
        <circle cx="105" cy="0" r="14" fill="#be123c" />
        <text x="-30" y="22" textAnchor="middle" fontSize="72" fontWeight="800" fill="#be123c" fontFamily="system-ui">%</text>
      </g>
    </>
  ),
  generic: (
    <>
      <defs>
        <linearGradient id="bg-gen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--hero-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--hero-2)' }} />
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#bg-gen)" />
      <g fill="none" style={{ stroke: 'var(--hero-accent)' }} opacity=".4">
        <circle cx="935" cy="300" r="250" />
        <circle cx="935" cy="300" r="310" strokeDasharray="3 9" />
      </g>
      <circle cx="935" cy="300" r="190" style={{ fill: 'var(--hero-disc)' }} />
      <g style={{ stroke: 'var(--hero-line)' }} strokeWidth="4" strokeLinejoin="round">
        {/* t-shirt */}
        <path d="M870 185 L905 168 Q935 196 965 168 L1000 185 L1045 232 L1017 262 L998 246 L998 380 L872 380 L872 246 L853 262 L825 232 Z" style={{ fill: 'var(--hero-main)' }} />
        <path d="M905 168 Q935 196 965 168" fill="none" />
        {/* vest */}
        <path d="M772 280 L790 280 Q813 330 836 280 L854 280 Q857 326 880 348 L880 468 L746 468 L746 348 Q769 326 772 280 Z" fill="#ffffff" />
        {/* shorts */}
        <path d="M984 350 L1108 350 L1122 462 L1064 468 L1046 408 L1028 468 L970 462 Z" style={{ fill: 'var(--hero-accent)' }} />
        <path d="M984 368 L1108 368" fill="none" />
      </g>
    </>
  ),
}

const Tricolor = (
  <>
    <rect width="1200" height="600" fill="#fff7ed" />
    <path d="M560 0 H1200 V200 Q900 260 560 160 Z" fill="#f97316" />
    <path d="M560 600 H1200 V420 Q900 360 560 470 Z" fill="#16a34a" />
    <g transform="translate(920 300)" stroke="#1e3a8a" fill="none">
      <circle r="78" strokeWidth="8" />
      <circle r="10" fill="#1e3a8a" />
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i / 24) * Math.PI * 2
        return <line key={i} x1="0" y1="0" x2={Math.cos(a) * 76} y2={Math.sin(a) * 76} strokeWidth="2.5" />
      })}
    </g>
  </>
)
scenes.independence = Tricolor
scenes.republic = Tricolor

export const LIGHT_BANNERS = new Set(['pongal', 'summer', 'independence', 'republic'])

function BannerArt({ festival = 'generic', className = '' }) {
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMaxYMid slice" className={`h-full w-full ${className}`} aria-hidden="true">
      {scenes[festival] || scenes.generic}
    </svg>
  )
}

export default memo(BannerArt)
