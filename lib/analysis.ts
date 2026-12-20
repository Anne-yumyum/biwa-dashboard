import { memoMaxSize, memoTana, type Memo } from './memo'

export interface Bin {
  label: string
  trips: number // 記録数
  fish: number // 合計匹数
  avg: number // 1記録あたり匹数
  maxSize: number | null
}

export interface Dimension {
  key: string
  title: string
  unit: string
  recorded: number // この項目が記録されているメモ数
  bins: Bin[]
}

interface BinDef {
  label: string
  test: (v: number) => boolean
}

function range(lo: number | null, hi: number | null, fmt: (v: number) => string, unit: string): BinDef {
  const label = lo === null ? `〜${fmt(hi!)}${unit}` : hi === null ? `${fmt(lo)}${unit}〜` : `${fmt(lo)}〜${fmt(hi)}${unit}`
  return { label, test: v => (lo === null || v >= lo) && (hi === null || v < hi) }
}

/** 実際の値の範囲に合わせて等幅の区間を作る（端は開区間） */
function stepBins(values: number[], step: number, unit: string, fmt = (v: number) => String(v)): BinDef[] {
  if (!values.length) return []
  const lo = Math.floor(Math.min(...values) / step) * step
  const hi = Math.floor(Math.max(...values) / step) * step
  const defs: BinDef[] = []
  for (let x = lo; x <= hi; x += step) defs.push(range(x, x + step, fmt, unit))
  return defs
}

function aggregate(memos: Memo[], pick: (m: Memo) => number | null, defs: BinDef[]): Bin[] {
  return defs.map(d => {
    const hit = memos.filter(m => { const v = pick(m); return v !== null && d.test(v) })
    const fish = hit.reduce((s, m) => s + m.count, 0)
    const sizes = hit.map(m => Number(memoMaxSize(m))).filter(n => !isNaN(n) && n > 0)
    return {
      label: d.label,
      trips: hit.length,
      fish,
      avg: hit.length ? fish / hit.length : 0,
      maxSize: sizes.length ? Math.max(...sizes) : null,
    }
  }).filter(b => b.trips > 0)
}

function numeric(
  memos: Memo[], key: string, title: string, unit: string,
  pick: (m: Memo) => number | null, defs: (values: number[]) => BinDef[],
): Dimension {
  const values = memos.map(pick).filter((v): v is number => v !== null)
  return { key, title, unit, recorded: values.length, bins: aggregate(memos, pick, defs(values)) }
}

const num = (v: number | undefined) => (typeof v === 'number' && !isNaN(v) ? v : null)

export function analyze(memos: Memo[]): Dimension[] {
  const areas = [...new Set(memos.map(m => m.conditions.area).filter(Boolean))]
  const areaDim: Dimension = {
    key: 'area', title: 'エリア', unit: '', recorded: memos.filter(m => m.conditions.area).length,
    bins: areas.map(a => {
      const hit = memos.filter(m => m.conditions.area === a)
      return aggregate(hit, () => 0, [{ label: a, test: () => true }])[0]
    }).filter(Boolean),
  }

  return [
    numeric(memos, 'waterTemp', '水温', '℃', m => num(m.conditions.waterTemp), v => stepBins(v, 2, '℃')),
    numeric(memos, 'tana', 'タナ', 'm', memoTana, v => stepBins(v, 5, 'm')),
    numeric(memos, 'wind', '風速', 'm/s', m => num(m.conditions.windSpeed), () => [
      range(null, 2.5, String, 'm/s'), range(2.5, 3.5, String, 'm/s'), range(3.5, null, String, 'm/s'),
    ]),
    areaDim,
    numeric(memos, 'discharge', '放流量', 'm³/s', m => num(m.conditions.discharge), () => [
      range(null, 50, String, 'm³/s'), range(50, 100, String, 'm³/s'), range(100, 200, String, 'm³/s'), range(200, null, String, 'm³/s'),
    ]),
    numeric(memos, 'lakeLevel', '水位', 'cm', m => num(m.conditions.lakeLevel), v => stepBins(v, 10, 'cm', x => (x > 0 ? `+${x}` : String(x)))),
  ]
}

export const MIN_TRIPS = 3
