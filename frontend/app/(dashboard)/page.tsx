'use client'
import { useEffect, useState } from 'react'
import { statsApi } from '@/lib/api'
import { DashboardStats, STATUS_COLORS } from '@/lib/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { Briefcase, TrendingUp, Clock, CheckCircle, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

const PIE_COLORS = ['#94a3b8', '#3b82f6', '#eab308', '#8b5cf6', '#22c55e', '#ef4444', '#10b981']

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    statsApi.getDashboard()
      .then((res) => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
    </div>
  )

  if (!stats) return <div className="text-gray-500">Failed to load stats.</div>

  const pieData = Object.entries(stats.byStatus)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }))

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Your job search at a glance</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Briefcase className="w-5 h-5 text-blue-600" />} label="Total Applications" value={stats.total} bg="bg-blue-50" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-purple-600" />} label="This Month" value={stats.applicationsThisMonth} bg="bg-purple-50" />
        <StatCard icon={<Clock className="w-5 h-5 text-yellow-600" />} label="This Week" value={stats.applicationsThisWeek} bg="bg-yellow-50" />
        <StatCard icon={<CheckCircle className="w-5 h-5 text-green-600" />} label="Response Rate" value={`${stats.responseRate}%`} bg="bg-green-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Line Chart */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Applications Over Time (30 days)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={stats.dailyApplications}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Status Breakdown</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Recent Activity</h2>
          <Link href="/applications" className="text-sm text-blue-600 hover:underline">View all</Link>
        </div>
        <div className="space-y-3">
          {stats.recentActivity.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-4">No applications yet. <Link href="/applications" className="text-blue-600">Add one!</Link></p>
          ) : stats.recentActivity.map((app) => (
            <Link key={app.id} href={`/applications/${app.id}`} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div>
                <p className="text-sm font-medium text-gray-900">{app.jobTitle}</p>
                <p className="text-xs text-gray-500">{app.companyName} · {formatDistanceToNow(new Date(app.updatedAt), { addSuffix: true })}</p>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[app.status]}`}>{app.status}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, bg }: { icon: React.ReactNode; label: string; value: string | number; bg: string }) {
  return (
    <div className="card p-5">
      <div className={`inline-flex p-2 rounded-lg ${bg} mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-0.5">{label}</p>
    </div>
  )
}
