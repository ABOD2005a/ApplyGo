'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { applicationsApi, remindersApi } from '@/lib/api'
import { JobApplication, ApplicationStatus, STATUS_ORDER, STATUS_COLORS } from '@/lib/types'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, ArrowLeft, Upload, Bell, Trash2, ExternalLink, Save } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const schema = z.object({
  companyName: z.string().min(1, 'Required'),
  jobTitle: z.string().min(1, 'Required'),
  jobUrl: z.string().url().optional().or(z.literal('')),
  location: z.string().optional(),
  salaryRange: z.string().optional(),
  status: z.string(),
  notes: z.string().optional(),
  appliedDate: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const isNew = id === 'new'

  const [app, setApp] = useState<JobApplication | null>(null)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [reminderTitle, setReminderTitle] = useState('')
  const [reminderDate, setReminderDate] = useState('')

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: 'Wishlist' },
  })

  useEffect(() => {
    if (!isNew) {
      applicationsApi.getById(id)
        .then((res) => {
          setApp(res.data)
          reset({
            ...res.data,
            jobUrl: res.data.jobUrl || '',
            appliedDate: res.data.appliedDate ? format(new Date(res.data.appliedDate), 'yyyy-MM-dd') : '',
          })
        })
        .catch(() => toast.error('Failed to load application'))
        .finally(() => setLoading(false))
    }
  }, [id, isNew, reset])

  async function onSubmit(data: FormData) {
    setSaving(true)
    try {
      if (isNew) {
        const res = await applicationsApi.create({ ...data, status: data.status as ApplicationStatus })
        toast.success('Application created!')
        router.push(`/applications/${res.data.id}`)
      } else {
        const res = await applicationsApi.update(id, { ...data, status: data.status as ApplicationStatus })
        setApp(res.data)
        toast.success('Saved!')
      }
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function handleCVUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || isNew) return
    setUploading(true)
    try {
      const res = await applicationsApi.uploadCV(id, file)
      setApp((prev) => prev ? { ...prev, cvUrl: res.data.url } : prev)
      toast.success('CV uploaded!')
    } catch {
      toast.error('Failed to upload CV')
    } finally {
      setUploading(false)
    }
  }

  async function addReminder() {
    if (!reminderTitle || !reminderDate || isNew) return
    try {
      await remindersApi.create({ applicationId: id, title: reminderTitle, remindAt: reminderDate })
      setReminderTitle('')
      setReminderDate('')
      toast.success('Reminder set!')
    } catch {
      toast.error('Failed to create reminder')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
    </div>
  )

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/applications" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isNew ? 'New Application' : `${app?.jobTitle} at ${app?.companyName}`}</h1>
          {!isNew && app && <p className="text-gray-500 text-sm mt-0.5">Added {format(new Date(app.createdAt), 'MMM d, yyyy')}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Main Info */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Job Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Company Name *</label>
              <input {...register('companyName')} className="input" placeholder="Google" />
              {errors.companyName && <p className="text-red-500 text-xs mt-1">{errors.companyName.message}</p>}
            </div>
            <div>
              <label className="label">Job Title *</label>
              <input {...register('jobTitle')} className="input" placeholder="Software Engineer" />
              {errors.jobTitle && <p className="text-red-500 text-xs mt-1">{errors.jobTitle.message}</p>}
            </div>
            <div>
              <label className="label">Job URL</label>
              <input {...register('jobUrl')} className="input" placeholder="https://..." />
            </div>
            <div>
              <label className="label">Location</label>
              <input {...register('location')} className="input" placeholder="Remote / Cairo, Egypt" />
            </div>
            <div>
              <label className="label">Salary Range</label>
              <input {...register('salaryRange')} className="input" placeholder="$80k - $100k" />
            </div>
            <div>
              <label className="label">Applied Date</label>
              <input {...register('appliedDate')} type="date" className="input" />
            </div>
            <div className="col-span-2">
              <label className="label">Status</label>
              <select {...register('status')} className="input">
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea {...register('notes')} className="input h-28 resize-none" placeholder="Interview notes, contacts, important info..." />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isNew ? 'Create Application' : 'Save Changes'}
        </button>
      </form>

      {/* CV Upload - only for existing */}
      {!isNew && (
        <div className="card p-6 mt-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">CV / Resume</h2>
          {app?.cvUrl ? (
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <div className="flex-1 text-sm text-green-700 font-medium">CV uploaded ✓</div>
              <a href={app.cvUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs py-1">
                <ExternalLink className="w-3 h-3" /> View
              </a>
            </div>
          ) : null}
          <label className="mt-3 flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-xl cursor-pointer transition-colors group">
            {uploading ? <Loader2 className="w-5 h-5 animate-spin text-blue-500" /> : <Upload className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />}
            <span className="text-sm text-gray-500 group-hover:text-blue-600">{uploading ? 'Uploading...' : 'Upload CV (PDF, DOC)'}</span>
            <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleCVUpload} />
          </label>
        </div>
      )}

      {/* Reminder - only for existing */}
      {!isNew && (
        <div className="card p-6 mt-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Bell className="w-4 h-4 text-yellow-500" /> Add Reminder
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Reminder title (e.g. Follow up)"
              value={reminderTitle}
              onChange={(e) => setReminderTitle(e.target.value)}
              className="input col-span-2"
            />
            <input
              type="datetime-local"
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              className="input"
            />
            <button onClick={addReminder} disabled={!reminderTitle || !reminderDate} className="btn-primary justify-center">
              <Bell className="w-4 h-4" /> Set Reminder
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
