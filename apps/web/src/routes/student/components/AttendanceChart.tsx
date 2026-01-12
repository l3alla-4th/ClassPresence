import type { ComponentType } from 'react'
import Card from '@/components/ui/Card'
import {
  Area as RawArea,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RawTooltip,
  XAxis as RawXAxis,
  YAxis as RawYAxis,
} from 'recharts'

type ChartComponent = ComponentType<Record<string, unknown>>

const XAxis = RawXAxis as unknown as ChartComponent
const YAxis = RawYAxis as unknown as ChartComponent
const Tooltip = RawTooltip as unknown as ChartComponent
const Area = RawArea as unknown as ChartComponent

const data = [
  { week: 'S32', presence: 95 },
  { week: 'S33', presence: 88 },
  { week: 'S34', presence: 92 },
  { week: 'S35', presence: 100 },
  { week: 'S36', presence: 94 },
]

const AttendanceChart = () => (
  <Card title="Historique présences" description="Synchronisé avec Supabase" className="h-80">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="presence" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#4766ff" stopOpacity={0.8} />
            <stop offset="95%" stopColor="#4766ff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="week" stroke="#9ca3af" />
        <YAxis tickFormatter={(value: number) => `${value}%`} stroke="#9ca3af" />
        <Tooltip
          cursor={{ stroke: '#475569' }}
          contentStyle={{ background: '#020617', borderRadius: 16, border: '1px solid rgba(255,255,255,0.1)' }}
        />
        <Area type="monotone" dataKey="presence" stroke="#93c5fd" fillOpacity={1} fill="url(#presence)" />
      </AreaChart>
    </ResponsiveContainer>
  </Card>
)

export default AttendanceChart
