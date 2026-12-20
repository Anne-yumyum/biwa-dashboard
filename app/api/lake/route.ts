import { fetchWaterTemp } from '@/lib/waterTemp'
import { fetchLakeLevel } from '@/lib/lakeLevel'
import { fetchDischarge } from '@/lib/discharge'

export interface LakeSnapshot {
  waterTemp: number | null // ℃（今津 表層）
  lakeLevel: number | null // cm（BSL基準）
  discharge: number | null // m³/s（瀬田川洗堰）
}

// 釣果メモ保存時に水温・水位・放流量を記録するための API。
// 取得元は国交省サイト（CORS 不可・http）なのでサーバー側で取りまとめる。
// 個々の fetch は各 lib 側の revalidate でキャッシュされる。
export async function GET() {
  const [t, l, d] = await Promise.all([fetchWaterTemp(), fetchLakeLevel(), fetchDischarge()])
  const body: LakeSnapshot = {
    waterTemp: t.success ? t.data.current : null,
    lakeLevel: l.success ? l.data.current : null,
    discharge: d.success ? d.data.current : null,
  }
  return Response.json(body)
}
