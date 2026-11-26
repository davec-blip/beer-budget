'use client'

import { useMemo } from 'react'
import { getDay, parseISO } from 'date-fns'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from 'recharts'

interface Row {
  date: string
  count: number
}

interface Props {
  data: Row[] // contiguous daily rows (zeros filled), ascending
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function fmt(n: number): string {
  return n.toFixed(1)
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export function DrinkStats({ data }: Props) {
  const stats = useMemo(() => {
    if (data.length === 0) return null

    const total = data.reduce((sum, r) => sum + r.count, 0)
    // Average normalized to a 7-day week, using every day in the window
    const weeklyAvg = (total / data.length) * 7

    // Median of weekly totals: 7-day buckets counted back from the most recent day.
    // A partial leftover at the start is dropped (unless there's no full week at all).
    const weekTotals: number[] = []
    for (let end = data.length; end - 7 >= 0; end -= 7) {
      weekTotals.push(data.slice(end - 7, end).reduce((s, r) => s + r.count, 0))
    }
    const weeklyMedian = weekTotals.length > 0 ? median(weekTotals) : weeklyAvg

    // Day-of-week averages (Mon-first)
    const sums = Array(7).fill(0)
    const counts = Array(7).fill(0)
    for (const r of data) {
      const idx = (getDay(parseISO(r.date)) + 6) % 7
      sums[idx] += r.count
      counts[idx] += 1
    }
    const byDay = DAY_LABELS.map((day, i) => ({
      day,
      avg: counts[i] ? sums[i] / counts[i] : 0,
    }))

    return { weeklyAvg, weeklyMedian, weeks: weekTotals.length, byDay }
  }, [data])

  if (!stats) return null

  return (
    <div className="mb-5">
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="bg-gray-50 rounded-lg px-3 py-2.5">
          <p className="text-xs text-gray-500">Weekly avg</p>
          <p className="text-lg font-medium text-gray-900">{fmt(stats.weeklyAvg)}</p>
        </div>
        <div className="bg-gray-50 rounded-lg px-3 py-2.5">
          <p className="text-xs text-gray-500">Weekly median</p>
          <p className="text-lg font-medium text-gray-900">{fmt(stats.weeklyMedian)}</p>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-3">
        <p className="text-xs text-gray-500 mb-1">Avg by day of week</p>
        <ResponsiveContainer width="100%" height={110}>
          <BarChart data={stats.byDay} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="day"
              tick={{ fontSize: 10, fill: '#9CA3AF' }}
              axisLine={{ stroke: '#D1D5DB' }}
              tickLine={false}
            />
            <YAxis
              width={24}
              tickFormatter={(v: number) => String(Number(v.toFixed(1)))}
              tick={{ fontSize: 10, fill: '#9CA3AF' }}
              axisLine={{ stroke: '#D1D5DB' }}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(0,0,0,0.04)' }}
              formatter={(v: number) => [fmt(v), 'Avg drinks']}
              contentStyle={{ fontSize: 12, border: '1px solid #E5E7EB', borderRadius: 8 }}
            />
            <Bar dataKey="avg" fill="#1D9E75" radius={[2, 2, 0, 0]} barSize={18}>
              <LabelList
                dataKey="avg"
                position="top"
                formatter={(v: number) => (v > 0 ? fmt(v) : '')}
                style={{ fontSize: 10, fill: '#6B7280' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
