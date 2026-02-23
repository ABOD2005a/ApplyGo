'use client'
import { useEffect, useState } from 'react'
import { applicationsApi } from '@/lib/api'
import { JobApplication, ApplicationStatus, STATUS_COLORS, STATUS_ORDER } from '@/lib/types'
import { Plus, Search, Filter, Loader2, Trash2, ExternalLink, Building2 } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function ApplicationsPage() {
  const [apps, setApps] = useState<JobApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  useEffect(() => {
    loadApps()
  }, [search, statusFilter])

  async function loadApps() {
    try {
      const res = await applicationsApi.getAll({ search, status: statusFilter || undefined })
      setApps(res.data)
    } catch {
      toast.error('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  async function deleteApp(id: string, e: React.MouseEvent) {
    e.preventDefault()
    if (!confirm('Delete this application?')) return
    try {
      await applicationsApi.delete(id)
      setApps((prev) => prev.filter((a) => a.id !== id))
      toast.success('Application deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
          <p className="text-gray-500 mt-1">{apps.length} total applications</p>
        </div>
        <Link href="/applications/new" className="btn-primary">
          <Plus className="w-4 h-4" /> New Application
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search company or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input pl-9 pr-8 appearance-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : apps.length === 0 ? (
        <div className="card p-16 text-center">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">No applications found</p>
          <p className="text-gray-400 text-sm mt-1">Start tracking your job search journey</p>
          <Link href="/applications/new" className="btn-primary mt-4 inline-flex">
            <Plus className="w-4 h-4" /> Add First Application
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Company / Role</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Location</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Applied</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Salary</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <Link href={`/applications/${app.id}`} className="block">
                      <p className="font-medium text-gray-900 hover:text-blue-600">{app.jobTitle}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <p className="text-sm text-gray-500">{app.companyName}</p>
                        {app.jobUrl && (
                          <a href={app.jobUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                            <ExternalLink className="w-3 h-3 text-gray-400 hover:text-blue-500" />
                          </a>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS[app.status]}`}>{app.status}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{app.location || '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {app.appliedDate ? format(new Date(app.appliedDate), 'MMM d, yyyy') : '—'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{app.salaryRange || '—'}</td>
                  <td className="px-6 py-4">
                    <button onClick={(e) => deleteApp(app.id, e)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
