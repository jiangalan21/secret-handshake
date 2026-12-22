import type { ReactNode } from 'react'
import { nameFor } from '../lib/judge'
import type { LevelId } from '../types'

// Every scene shares one 320x200 canvas with the hands meeting at (160, 105).
// The student is always the lime hand on the left, the company the purple one.

type Side = 'you' | 'them'

const Capsule = (p: { x: number; y: number; w: number; h: number; turn?: number }) => (
  <rect
    x={p.x}
    y={p.y}
    width={p.w}
    height={p.h}
    rx={Math.min(p.w, p.h) / 2}
    transform={p.turn ? `rotate(${p.turn} ${p.x + p.w / 2} ${p.y + p.h / 2})` : undefined}
  />
)

const Sleeve = ({ to }: { to: number }) => (
  <>
    <rect className="sleeve" x={-1200} y={-25} width={1200 + to - 8} height={50} />
    <rect className="cuff" x={to - 14} y={-30} width={14} height={60} rx={4} />
  </>
)

/** Draws in a space where the hand points right and (0, 0) is where hands meet. */
function Arm({ side, turn = 0, children }: { side: Side; turn?: number; children: ReactNode }) {
  const flip = side === 'them' ? 'scale(-1 1) ' : ''
  return (
    <g transform={`translate(160 105) ${flip}rotate(${turn})`}>
      <g className={`arm ${side}`}>{children}</g>
    </g>
  )
}

const Fist = () => (
  <>
    <Sleeve to={-54} />
    <rect x={-56} y={-27} width={44} height={54} rx={14} />
    {[-29, -14.5, 0, 14.5].map((y) => (
      <Capsule key={y} x={-30} y={y} w={30} h={15} />
    ))}
    <Capsule x={-48} y={-10} w={32} h={15} turn={24} />
  </>
)

const OpenHand = () => (
  <g className="waving">
    <Sleeve to={-38} />
    <Capsule x={-24} y={-46} w={15} h={42} turn={-28} />
    <Capsule x={8} y={-27} w={48} h={14} turn={-9} />
    <Capsule x={10} y={-13} w={54} h={14} turn={-2} />
    <Capsule x={10} y={1} w={50} h={14} turn={5} />
    <Capsule x={6} y={14} w={42} h={13} turn={13} />
    <rect x={-40} y={-27} width={58} height={54} rx={16} />
  </g>
)

function Clasp({ turn }: { turn: number }) {
  return (
    <>
      <Arm side="them" turn={turn}>
        <Sleeve to={-50} />
        <rect x={-52} y={-25} width={70} height={50} rx={16} />
      </Arm>
      <Arm side="you" turn={turn}>
        <Sleeve to={-50} />
        <rect x={-52} y={-25} width={66} height={50} rx={16} />
        <Capsule x={-14} y={-35} w={44} h={16} turn={20} />
      </Arm>
      <Arm side="them" turn={turn}>
        {[-18, -5, 8].map((y, i) => (
          <Capsule key={y} x={4 - i * 2} y={y} w={34} h={14} />
        ))}
      </Arm>
    </>
  )
}

const Hook = ({ d }: { d: string }) => (
  <>
    <path className="hook-edge" d={d} />
    <path className="hook" d={d} />
  </>
)

const HookedFist = () => (
  <g transform="translate(-26 14)">
    <Sleeve to={-54} />
    <Hook d="M-24 -20 H 22 a 13 13 0 0 1 0 26 H 14" />
    <rect x={-56} y={-27} width={44} height={54} rx={14} />
    {[-12, 1, 14].map((y) => (
      <Capsule key={y} x={-32} y={y} w={27} h={14} />
    ))}
    <Capsule x={-50} y={-6} w={32} h={15} turn={24} />
  </g>
)

const Sparks = ({ many = false }: { many?: boolean }) => (
  <g className="sparks">
    <path d="M160 42 V20 M132 48 L122 28 M188 48 L198 28" />
    {many && <path d="M110 62 L92 48 M210 62 L228 48 M160 170 V186 M130 166 L122 182 M190 166 L198 182" />}
  </g>
)

const scenes: Record<LevelId | 'hanging', ReactNode> = {
  wave: (
    <>
      <g transform="translate(-66 10)"><Arm side="you" turn={-62}><OpenHand /></Arm></g>
      <g transform="translate(66 10)"><Arm side="them" turn={-62}><OpenHand /></Arm></g>
    </>
  ),
  bump: (
    <>
      <Arm side="you"><Fist /></Arm>
      <Arm side="them"><Fist /></Arm>
      <Sparks />
    </>
  ),
  grip: (
    <>
      <Clasp turn={0} />
      <Sparks />
    </>
  ),
  dap: (
    <>
      <Clasp turn={-38} />
      <Sparks />
    </>
  ),
  secret: (
    <>
      <Arm side="you"><HookedFist /></Arm>
      <Arm side="them"><HookedFist /></Arm>
      <Sparks many />
    </>
  ),
  hanging: (
    <>
      <g transform="translate(-30 0)"><Arm side="you"><OpenHand /></Arm></g>
      <path className="missing" d="M214 80 h70 M214 130 h70 M214 80 a25 25 0 0 0 0 50" />
    </>
  ),
}

export function Hands({ level, still = false }: { level: LevelId | null; still?: boolean }) {
  const scene = level ?? 'hanging'
  return (
    <svg className={`hands scene-${scene}${still ? ' still' : ''}`} viewBox="0 0 320 200" role="img" aria-label={nameFor(level)}>
      {scenes[scene]}
    </svg>
  )
}
