import { DetailHeader } from '@/components/layout/DetailHeader'
import { Analysis } from '@/components/memo/Analysis'

export default function AnalysisPage() {
  return (
    <div className="flex flex-col h-dvh bg-lake-50">
      <DetailHeader title="条件別の釣果分析" backHref="/memo" />
      <main
        className="flex-1 overflow-y-auto px-3 py-4 max-w-2xl mx-auto w-full"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        <Analysis />
      </main>
    </div>
  )
}
