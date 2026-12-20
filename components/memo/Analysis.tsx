'use client'
import { useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { memosSnapshot, parseMemos, memoMaxSize } from '@/lib/memo'
import { analyze, MIN_TRIPS, type Dimension } from '@/lib/analysis'

const BAR = '#1a2b4b'
const noop = () => () => {}

function fmtAvg(v: number) {
  return v.toFixed(1)
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #d0e4f0', borderRadius: 12, padding: '10px 8px', textAlign: 'center' }}>
      <p style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{label}</p>
      <p style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>{value}</p>
    </div>
  )
}

function DimensionCard({ d }: { d: Dimension }) {
  const top = Math.max(...d.bins.map(b => b.avg), 0.0001)
  const reliable = d.bins.filter(b => b.trips >= MIN_TRIPS)
  // 記録が十分な区間が2つ以上あり、1位が単独のときだけ「いちばん」を示す
  const sorted = [...reliable].sort((a, b) => b.avg - a.avg)
  const best = sorted.length >= 2 && sorted[0].avg > sorted[1].avg ? sorted[0] : null

  return (
    <section className="card" style={{ gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{d.title}別</h2>
        <p style={{ fontSize: 11, color: '#64748b' }}>記録あり {d.recorded}件</p>
      </div>
      {d.bins.length === 0 ? (
        <p style={{ fontSize: 12, color: '#94a3b8' }}>まだ{d.title}が記録されたメモがありません</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
          <caption className="sr-only">{d.title}別の1回あたり匹数</caption>
          <thead>
            <tr style={{ fontSize: 10, color: '#94a3b8', textAlign: 'left' }}>
              <th scope="col" style={{ fontWeight: 600, paddingBottom: 2 }}>{d.title}</th>
              <th scope="col" style={{ fontWeight: 600, paddingBottom: 2 }}>1回あたり匹数</th>
              <th scope="col" style={{ fontWeight: 600, paddingBottom: 2, textAlign: 'right' }}>記録 / 合計</th>
            </tr>
          </thead>
          <tbody>
            {d.bins.map(b => {
              const few = b.trips < MIN_TRIPS
              const title = `${b.label}: ${b.trips}回で${b.fish}匹（1回あたり${fmtAvg(b.avg)}匹${b.maxSize ? `・最大${b.maxSize}cm` : ''}）`
              return (
                <tr key={b.label} title={title} style={{ borderTop: '1px solid #eef3f7' }}>
                  <th scope="row" style={{ fontSize: 12, fontWeight: 700, color: '#334155', textAlign: 'left', padding: '6px 6px 6px 0', whiteSpace: 'nowrap', width: '1%' }}>
                    {b.label}
                  </th>
                  <td style={{ padding: '6px 0', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ flex: 1, height: 14 }}>
                        <div style={{
                          width: `${Math.max((b.avg / top) * 100, b.avg > 0 ? 3 : 0)}%`, height: '100%',
                          background: BAR, opacity: few ? 0.35 : 1, borderRadius: '0 4px 4px 0',
                        }} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', minWidth: 28, textAlign: 'right' }}>{fmtAvg(b.avg)}</span>
                    </div>
                    {(best === b || few) && (
                      <p style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                        {best === b ? '★ いちばん釣れている' : `記録${MIN_TRIPS}回未満（参考値）`}
                      </p>
                    )}
                  </td>
                  <td style={{ fontSize: 11, color: '#64748b', textAlign: 'right', paddingLeft: 8, whiteSpace: 'nowrap' }}>
                    {b.trips}回 / {b.fish}匹
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}

export function Analysis() {
  const raw = useSyncExternalStore(noop, memosSnapshot, () => null)
  const memos = useMemo(() => (raw === null ? null : parseMemos(raw)), [raw])
  const dims = useMemo(() => (memos ? analyze(memos) : []), [memos])

  if (memos === null) return <p style={{ color: '#94a3b8', textAlign: 'center', padding: 24 }}>読み込み中…</p>

  if (memos.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 24 }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>まだ記録がありません</p>
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>釣果メモを記録すると、水温・タナ・風などの条件別に集計されます。</p>
        <Link href="/" style={{ display: 'inline-block', marginTop: 12, fontSize: 13, fontWeight: 700, color: '#006399' }}>ホームへ ›</Link>
      </div>
    )
  }

  const fish = memos.reduce((s, m) => s + m.count, 0)
  const sizes = memos.map(m => Number(memoMaxSize(m))).filter(n => !isNaN(n) && n > 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        <Stat label="記録" value={`${memos.length}`} />
        <Stat label="合計" value={`${fish}匹`} />
        <Stat label="1回平均" value={fmtAvg(fish / memos.length)} />
        <Stat label="最大" value={sizes.length ? `${Math.max(...sizes)}cm` : '-'} />
      </div>
      <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.6 }}>
        バーは「メモ1件あたりの匹数」。釣れなかった日も 0匹 で記録しておくと、条件の良し悪しが正確になります。
      </p>
      {dims.map(d => <DimensionCard key={d.key} d={d} />)}
    </div>
  )
}
