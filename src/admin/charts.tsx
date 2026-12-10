import { useState } from 'react'

/**
 * Gráficos simples em SVG/HTML (uma série só, cor da marca).
 * Barras finas com topo arredondado, grade discreta e dica ao passar o mouse/tocar.
 */
export function ColumnChart({
  data,
  format = (v) => String(v),
  height = 180,
  color = '#FF3130',
  label,
}: {
  data: { key: string; label: string; value: number; sub?: string }[]
  format?: (v: number) => string
  height?: number
  color?: string
  label: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.value))
  const nice = niceMax(max)
  const ticks = [0, nice / 2, nice]
  const showEvery = Math.ceil(data.length / 12)
  return (
    <figure className="w-full" aria-label={label}>
      <div className="relative flex gap-2" style={{ height }}>
        <div className="flex w-12 shrink-0 flex-col-reverse justify-between pb-5 text-right text-[10px] tabular-nums text-black/40" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t}>{compact(t, format)}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 bottom-5 top-0" aria-hidden="true">
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-black/[.06]" style={{ bottom: `${(t / nice) * 100}%` }} />
            ))}
          </div>
          <div className="absolute inset-0 flex items-end gap-[2px] pb-5">
            {data.map((d, i) => (
              <div
                key={d.key}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(hover === i ? null : i)}
              >
                <div
                  className="w-full max-w-[28px] rounded-t-[4px] transition-opacity"
                  style={{ height: `${(d.value / nice) * 100}%`, minHeight: d.value > 0 ? 2 : 0, background: color, opacity: hover === null || hover === i ? 1 : 0.45 }}
                />
                {i % showEvery === 0 && (
                  <span className="absolute -bottom-5 whitespace-nowrap text-[10px] text-black/45" aria-hidden="true">
                    {d.label}
                  </span>
                )}
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md bg-brand-ink px-2.5 py-1.5 text-xs text-white shadow-lg">
                    <b>{d.label}</b>
                    <br />
                    {format(d.value)}
                    {d.sub && <span className="text-white/60"> · {d.sub}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* versão em tabela para leitores de tela */}
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th>{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </figure>
  )
}

/** Ranking em barras horizontais com rótulo e valor em texto. */
export function RankBars({ rows, format, color = '#A00012', empty = 'Sem dados no período.' }: { rows: { name: string; value: number; sub?: string }[]; format: (v: number) => string; color?: string; empty?: string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-black/45">{empty}</p>
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ol className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.name + i}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">
              <span className="mr-2 text-xs tabular-nums text-black/35">{i + 1}</span>
              {r.name}
            </span>
            <span className="shrink-0 tabular-nums text-black/70">
              {format(r.value)}
              {r.sub && <span className="text-xs text-black/40"> · {r.sub}</span>}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-black/[.05]">
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function niceMax(v: number) {
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10
  return n * exp
}
const compact = (v: number, format: (v: number) => string) => {
  if (!format(1).includes('R$')) return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : format(v).replace(',00', '')
}
