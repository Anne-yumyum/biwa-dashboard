export interface MemoConditions {
  area: string
  windSpeed?: number
  windGust?: number
  windDirection?: string
  weather?: string
  temperature?: number
  tideHigh?: string
  tideLow?: string
  /** 表層水温 ℃（国交省 今津） */
  waterTemp?: number
  /** 琵琶湖水位 cm（BSL基準） */
  lakeLevel?: number
  /** 瀬田川洗堰 放流量 m³/s */
  discharge?: number
}

export interface Memo {
  id: string
  createdAt: string
  lat?: number
  lon?: number
  spot: string
  fish: string
  count: number
  maxSize?: string
  /** 旧形式（1匹ごとのサイズ / 1件1サイズ）。読み込み互換のため残す */
  sizes?: string[]
  size?: string
  tackle: string
  /** タナ（m）。集計用に数値で持つ */
  tana?: number
  note: string
  conditions: MemoConditions
}

const KEY = 'biwamasu-navi:memos'

export function newMemoId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** useSyncExternalStore 用: 生の保存文字列（変わらなければ同一値） */
export function memosSnapshot(): string {
  return localStorage.getItem(KEY) ?? '[]'
}

export function parseMemos(raw: string): Memo[] {
  try { return JSON.parse(raw) as Memo[] } catch { return [] }
}

export function loadMemos(): Memo[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Memo[]) : []
  } catch {
    return []
  }
}

function saveMemos(memos: Memo[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(memos))
    return true
  } catch {
    return false
  }
}

export function addMemo(memo: Memo): boolean {
  return saveMemos([memo, ...loadMemos()])
}

export function deleteMemo(id: string): boolean {
  return saveMemos(loadMemos().filter(m => m.id !== id))
}

export function importMemos(incoming: Memo[]): number {
  const current = loadMemos()
  const ids = new Set(current.map(m => m.id))
  const added = incoming.filter(m => m && m.id && !ids.has(m.id))
  saveMemos([...added, ...current].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  return added.length
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ja-JP', {
    month: 'numeric', day: 'numeric', weekday: 'short',
    hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo',
  })
}

export function memoMaxSize(m: Memo): string | null {
  if (m.maxSize) return m.maxSize
  const nums = (m.sizes ?? (m.size ? [m.size] : []))
    .map(s => parseFloat(s))
    .filter(n => !isNaN(n))
  return nums.length ? String(Math.max(...nums)) : null
}

export function catchSummary(m: Memo): string {
  const max = memoMaxSize(m)
  return `${m.fish} ${m.count}匹${max ? `（最大${max}cm）` : ''}`
}

export function formatLatLon(m: Memo): string | null {
  if (m.lat === undefined || m.lon === undefined) return null
  return `北緯 ${m.lat.toFixed(5)}° / 東経 ${m.lon.toFixed(5)}°`
}

export function formatLake(c: MemoConditions): string | null {
  const parts: string[] = []
  if (c.waterTemp !== undefined) parts.push(`水温${c.waterTemp}℃`)
  if (c.lakeLevel !== undefined) parts.push(`水位${c.lakeLevel > 0 ? '+' : ''}${c.lakeLevel}cm`)
  if (c.discharge !== undefined) parts.push(`放流${c.discharge}m³/s`)
  return parts.length ? parts.join(' / ') : null
}

/** タナ（m）。新形式は数値欄、旧形式は「スプーン赤金 / 25m」のような自由入力から読み取る */
export function memoTana(m: Memo): number | null {
  if (typeof m.tana === 'number') return m.tana
  const hit = m.tackle?.match(/(\d+(?:\.\d+)?)\s*(?:m|ｍ|メートル)(?![a-zA-Z])/)
  if (!hit) return null
  const v = parseFloat(hit[1])
  return v >= 0 && v <= 100 ? v : null
}

export function tackleLine(m: Memo): string | null {
  const parts = [m.tackle, m.tana !== undefined ? `タナ${m.tana}m` : ''].filter(Boolean)
  return parts.length ? parts.join(' / ') : null
}

export function memoToText(m: Memo): string {
  const c = m.conditions
  const lines = [
    `【ビワマスナビ 釣果メモ】`,
    `📅 ${formatDateTime(m.createdAt)}`,
    `📍 ${m.spot || '（スポット未入力）'}（${c.area}）`,
  ]
  const ll = formatLatLon(m)
  if (ll) lines.push(`🧭 ${ll}`)
  lines.push(`🐟 ${catchSummary(m)}`)
  const tk = tackleLine(m)
  if (tk) lines.push(`🎣 ${tk}`)
  const wind = c.windSpeed !== undefined
    ? `🌬 ${c.windDirection ?? ''} ${c.windSpeed}m/s（突風${c.windGust ?? '-'}m/s）`
    : null
  if (wind) lines.push(wind)
  if (c.weather) lines.push(`🌤 ${c.weather}${c.temperature !== undefined ? ` ${c.temperature}℃` : ''}`)
  const lake = formatLake(c)
  if (lake) lines.push(`💧 ${lake}`)
  if (c.tideHigh || c.tideLow) lines.push(`🌊 満潮${c.tideHigh ?? '-'} / 干潮${c.tideLow ?? '-'}`)
  if (m.note) lines.push(`📝 ${m.note}`)
  return lines.join('\n')
}
