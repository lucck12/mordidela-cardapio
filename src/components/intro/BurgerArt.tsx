import type { CSSProperties } from 'react'

/**
 * Ilustração vetorial do hambúrguer em camadas (desconstruído).
 * Cada camada é um <g> independente: na abertura elas chegam separadas
 * e se encaixam; no hero, a hover "desmonta" levemente o lanche.
 *
 * É uma arte PROVISÓRIA da marca enquanto não houver fotografia real
 * (ver `store.heroImage`).
 */

type Mode = 'intro' | 'hero' | 'static'

interface Props {
  mode?: Mode
  className?: string
  title?: string
}

/** y = deslocamento quando desmontado; r = rotação; d = atraso (s) na abertura. */
const L = {
  top: { y: -150, r: -7, d: 0.42 },
  lettuce: { y: -98, r: 4, d: 0.34 },
  tomato: { y: -62, r: -5, d: 0.26 },
  cheese: { y: -30, r: 3, d: 0.18 },
  patty: { y: 6, r: -2, d: 0.1 },
  bottom: { y: 52, r: 2, d: 0.02 },
}

const vars = (l: { y: number; r: number; d: number }) =>
  ({ '--y': `${l.y}px`, '--r': `${l.r}deg`, '--d': `${l.d}s` }) as CSSProperties

export function BurgerArt({ mode = 'static', className = '', title }: Props) {
  return (
    <svg
      viewBox="0 0 480 420"
      className={`burger-art burger-${mode} ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id="bunTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E7A852" />
          <stop offset=".55" stopColor="#C97C2E" />
          <stop offset="1" stopColor="#9C5A1E" />
        </linearGradient>
        <linearGradient id="bunBottom" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D08A3C" />
          <stop offset="1" stopColor="#8E5019" />
        </linearGradient>
        <linearGradient id="patty" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A2617" />
          <stop offset=".5" stopColor="#2E160C" />
          <stop offset="1" stopColor="#1C0C06" />
        </linearGradient>
        <linearGradient id="cheese" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFCB4A" />
          <stop offset="1" stopColor="#E9A21F" />
        </linearGradient>
        <radialGradient id="shadow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse className="burger-shadow" cx="240" cy="392" rx="210" ry="22" fill="url(#shadow)" />

      {/* Pão de baixo */}
      <g className="burger-layer" style={vars(L.bottom)}>
        <path d="M58 318h364c9 0 13 7 10 15l-11 30c-6 15-18 22-34 22H93c-16 0-28-7-34-22l-11-30c-3-8 1-15 10-15z" fill="url(#bunBottom)" />
        <path d="M58 318h364c6 0 10 3 11 7H47c1-4 5-7 11-7z" fill="#F1C27D" opacity=".55" />
      </g>

      {/* Carne */}
      <g className="burger-layer" style={vars(L.patty)}>
        <path d="M44 276c0-14 12-24 26-24h340c14 0 26 10 26 24v24c0 14-12 24-26 24H70c-14 0-26-10-26-24z" fill="url(#patty)" />
        <g stroke="#120704" strokeWidth="5" strokeLinecap="round" opacity=".75">
          <path d="M96 268l26 30M160 266l26 32M224 266l26 32M288 266l26 32M352 266l24 30" />
        </g>
        <g fill="#6B3A22" opacity=".7">
          <circle cx="120" cy="306" r="3" />
          <circle cx="205" cy="312" r="2.5" />
          <circle cx="300" cy="308" r="3" />
          <circle cx="372" cy="312" r="2" />
          <circle cx="250" cy="262" r="2" />
        </g>
        <path d="M70 256h340" stroke="#7A4428" strokeWidth="3" strokeLinecap="round" opacity=".6" />
      </g>

      {/* Queijo */}
      <g className="burger-layer" style={vars(L.cheese)}>
        <path
          d="M52 244h376c6 0 9 6 5 11l-18 10-14 22c-3 5-10 5-12 0l-9-18-26 6-20 30c-3 5-10 4-12-1l-10-27-42 4-12 18c-3 5-10 5-12 0l-9-18-48 2-16 28c-3 5-10 4-12-1l-8-25-40-4-14 14c-4 4-10 2-11-3l-4-16-18-9c-5-4-2-13 5-13z"
          fill="url(#cheese)"
        />
        <path d="M60 246h360" stroke="#FFE08A" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      </g>

      {/* Tomate */}
      <g className="burger-layer" style={vars(L.tomato)}>
        <rect x="70" y="222" width="168" height="24" rx="12" fill="#D62A26" />
        <rect x="244" y="222" width="168" height="24" rx="12" fill="#D62A26" />
        <rect x="80" y="226" width="148" height="12" rx="6" fill="#FF5A4E" />
        <rect x="254" y="226" width="148" height="12" rx="6" fill="#FF5A4E" />
        <g fill="#FFC9A8" opacity=".8">
          <ellipse cx="120" cy="232" rx="6" ry="3" />
          <ellipse cx="185" cy="232" rx="6" ry="3" />
          <ellipse cx="300" cy="232" rx="6" ry="3" />
          <ellipse cx="362" cy="232" rx="6" ry="3" />
        </g>
      </g>

      {/* Alface */}
      <g className="burger-layer" style={vars(L.lettuce)}>
        <path
          d="M40 214c14-12 26 6 40-4s24 8 40-2 24 8 40-2 26 8 40-2 24 8 40-2 26 8 40-2 24 8 40-2 26 8 40-2 22 6 34 2c6 10-2 22-14 24-16 4-24-8-38-2s-24 10-40 2-26 8-40 2-24 8-40 0-26 8-40 2-24 8-40 0-26 8-40 0-22 6-32-2c-10-6-12-14-10-18z"
          fill="#4F9A2E"
        />
        <path d="M56 212c40-6 70 6 110 0s72 6 110 0 70 6 110 0" stroke="#86C755" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />
      </g>

      {/* Pão de cima */}
      <g className="burger-layer burger-top" style={vars(L.top)}>
        <path d="M46 196C46 104 132 58 240 58s194 46 194 138c0 10-7 16-16 16H62c-9 0-16-6-16-16z" fill="url(#bunTop)" />
        <path d="M96 118c26-32 76-48 132-48" stroke="#F8D194" strokeWidth="10" strokeLinecap="round" fill="none" opacity=".45" />
        <g fill="#FBEBC8">
          <ellipse cx="150" cy="120" rx="8" ry="4" transform="rotate(-30 150 120)" />
          <ellipse cx="205" cy="96" rx="8" ry="4" transform="rotate(-10 205 96)" />
          <ellipse cx="262" cy="92" rx="8" ry="4" transform="rotate(15 262 92)" />
          <ellipse cx="320" cy="110" rx="8" ry="4" transform="rotate(30 320 110)" />
          <ellipse cx="236" cy="132" rx="8" ry="4" transform="rotate(5 236 132)" />
          <ellipse cx="176" cy="156" rx="8" ry="4" transform="rotate(-20 176 156)" />
          <ellipse cx="296" cy="150" rx="8" ry="4" transform="rotate(22 296 150)" />
          <ellipse cx="368" cy="148" rx="8" ry="4" transform="rotate(40 368 148)" />
          <ellipse cx="108" cy="160" rx="8" ry="4" transform="rotate(-40 108 160)" />
        </g>
      </g>
    </svg>
  )
}
