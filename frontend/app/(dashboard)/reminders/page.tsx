'use client'
import { useEffect, useState } from 'react'
import { remindersApi } from '@/lib/api'
import { Reminder } from '@/lib/types'
import { Bell, Trash2, Loader2, Calendar, Building2 } from 'lucide-react'
import { format, isPast, isFuture } from 'date-fns'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    remindersApi.getAll()
      .then((res) => setReminders(res.data))
      .catch(() => toast.error('Failed to load reminders'))
      .finally(() => setLoading(false))
  }, [])

  async function deleteReminder(id: string) {
    try {
      await remindersApi.delete(id)
      setReminders((prev) => prev.filter((r) => r.id !== id))
      toast.success('Reminder deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const upcoming = reminders.filter((r) => !r.isSent && isFuture(new Date(r.remindAt)))
  const sent = reminders.filter((r) => r.isSent || isPast(new Date(r.remindAt)))

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
    </div>
  )

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Reminders</h1>
        <p className="text-gray-500 mt-1">Email reminders for follow-ups and interviews. Set them from the application detail page.</p>
      </div>

      {reminders.length === 0 ? (
        <div className="card p-16 text-center">
          <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">No reminders set</p>
          <p className="text-gray-400 text-sm mt-1">Open any application and add a reminder from there.</p>
          <Link href="/applications" className="btn-primary mt-4 inline-flex">Go to Applications</Link>
        </div>
      ) : (
        <div className="space-y-6">
          {upcoming.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Upcoming ({upcoming.length})</h2>
              <div className="space-y-2">
                {upcoming.map((r) => <ReminderCard key={r.id} reminder={r} onDelete={deleteReminder} />)}
              </div>
            </section>
          )}
          {sent.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Sent / Past ({sent.length})</h2>
              <div className="space-y-2 opacity-60">
                {sent.map((r) => <ReminderCard key={r.id} reminder={r} onDelete={deleteReminder} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function ReminderCard({ reminder, onDelete }: { reminder: Reminder; onDelete: (id: string) => void }) {
  return (
    <div className="card p-4 flex items-center gap-4">
      <div className={`p-2 rounded-lg ${reminder.isSent ? 'bg-gray-100' : 'bg-yellow-50'}`}>
        <Bell className={`w-5 h-5 ${reminder.isSent ? 'text-gray-400' : 'text-yellow-500'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-gray-900">{reminder.title}</p>
        {reminder.application && (
          <div className="flex items-center gap-1 mt-0.5">
            <Building2 className="w-3 h-3 text-gray-400" />
            <p className="text-xs text-gray-500">{reminder.application.companyName} — {reminder.application.jobTitle}</p>
          </div>
        )}
      </div>
      <div className="text-right">
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <Calendar className="w-3 h-3" />
          {format(new Date(reminder.remindAt), 'MMM d, yyyy h:mm a')}
        </div>
        {reminder.isSent && <span className="text-xs text-green-600 font-medium">✓ Sent</span>}
      </div>
      <button onClick={() => onDelete(reminder.id)} className="text-gray-300 hover:text-red-500 transition-colors">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}
