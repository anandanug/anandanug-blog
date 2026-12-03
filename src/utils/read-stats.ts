/**
 * Decides what the reader-metrics sidebar shows. The numbers are real counts; this
 * only chooses which of them are big enough to be worth showing.
 * Definitions of a view and a read live in api/_lib/metrics.ts.
 */

export const MIN_POST_VIEWS = 50 // below this, show only the site total
export const MIN_SITE_VIEWS = 100 // below this, show nothing
export const MIN_VIEWS_FOR_READ_RATE = 50 // read rate needs enough counted views to mean anything

export interface StatsPayload {
  views: number
  countedViews: number
  reads: number
  total: number
}

export interface StatLine {
  value: string
  label: string
  /** Short sentence shown after the date on narrow screens. */
  inline: string
}

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })

export function formatCount(n: number): string {
  return compact.format(n)
}

export function statLines(s: StatsPayload): StatLine[] {
  const lines: StatLine[] = []
  if (s.views >= MIN_POST_VIEWS) {
    const v = formatCount(s.views)
    lines.push({ value: v, label: 'Kali tulisan ini dibaca', inline: `Udah dibaca ${v} kali` })
    if (s.countedViews >= MIN_VIEWS_FOR_READ_RATE) {
      const rate = Math.min(100, Math.round((s.reads / s.countedViews) * 100))
      lines.push({
        value: `${rate}%`,
        label: 'Yang buka, baca sampai kelar',
        inline: `${rate}% baca sampai kelar`
      })
    }
  }
  if (s.total >= MIN_SITE_VIEWS) {
    const t = formatCount(s.total)
    lines.push({
      value: t,
      label: 'Kali tulisan di sini dibaca',
      inline: `Tulisan di sini udah dibaca ${t} kali`
    })
  }
  return lines
}
