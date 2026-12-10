/** Aviso sonoro de novo pedido (gerado no navegador, sem arquivo de áudio). */
let ctx: AudioContext | null = null

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

/** Precisa ser chamado num clique (regra dos navegadores para liberar o som). */
export function unlockSound() {
  const a = audio()
  if (a && a.state === 'suspended') a.resume().catch(() => {})
}

export const soundBlocked = () => !ctx || ctx.state !== 'running'

export function playNewOrderSound() {
  const a = audio()
  if (!a || a.state !== 'running') return false
  const t0 = a.currentTime
  // "ding-dong" curto, repetido duas vezes
  ;[0, 0.55].forEach((offset) => {
    ;[
      [988, 0],
      [740, 0.18],
    ].forEach(([freq, d]) => {
      const osc = a.createOscillator()
      const gain = a.createGain()
      osc.type = 'triangle'
      osc.frequency.value = freq
      const start = t0 + offset + d
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35)
      osc.connect(gain).connect(a.destination)
      osc.start(start)
      osc.stop(start + 0.4)
    })
  })
  return true
}
