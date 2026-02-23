'use client'
import { useEffect, useState } from 'react'
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd'
import { applicationsApi } from '@/lib/api'
import { JobApplication, ApplicationStatus, STATUS_ORDER, STATUS_COLORS } from '@/lib/types'
import { Loader2, Building2, MapPin, ExternalLink, Plus } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function KanbanPage() {
  const [columns, setColumns] = useState<Record<ApplicationStatus, JobApplication[]>>({} as any)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadApplications()
  }, [])

  async function loadApplications() {
    try {
      const res = await applicationsApi.getAll()
      const grouped = STATUS_ORDER.reduce((acc, status) => {
        acc[status] = res.data.filter((a) => a.status === status)
        return acc
      }, {} as Record<ApplicationStatus, JobApplication[]>)
      setColumns(grouped)
    } catch {
      toast.error('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  async function onDragEnd(result: DropResult) {
    const { source, destination, draggableId } = result
    if (!destination || source.droppableId === destination.droppableId) return

    const fromStatus = source.droppableId as ApplicationStatus
    const toStatus = destination.droppableId as ApplicationStatus
    const app = columns[fromStatus].find((a) => a.id === draggableId)
    if (!app) return

    // Optimistic update
    setColumns((prev) => {
      const fromList = [...prev[fromStatus]]
      const toList = [...prev[toStatus]]
      fromList.splice(source.index, 1)
      toList.splice(destination.index, 0, { ...app, status: toStatus })
      return { ...prev, [fromStatus]: fromList, [toStatus]: toList }
    })

    try {
      await applicationsApi.updateStatus(draggableId, toStatus)
      toast.success(`Moved to ${toStatus}`)
    } catch {
      toast.error('Failed to update status')
      loadApplications() // revert
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
    </div>
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kanban Board</h1>
          <p className="text-gray-500 mt-1">Drag cards to update application status</p>
        </div>
        <Link href="/applications/new" className="btn-primary">
          <Plus className="w-4 h-4" /> New Application
        </Link>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUS_ORDER.map((status) => (
            <div key={status} className="flex-shrink-0 w-72">
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_COLORS[status]}`}>{status}</span>
                </div>
                <span className="text-sm text-gray-400 font-medium">{columns[status]?.length ?? 0}</span>
              </div>

              {/* Cards */}
              <Droppable droppableId={status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-[200px] rounded-xl p-2 transition-colors ${snapshot.isDraggingOver ? 'bg-blue-50 border-2 border-blue-200 border-dashed' : 'bg-gray-100'}`}
                  >
                    {(columns[status] || []).map((app, index) => (
                      <Draggable key={app.id} draggableId={app.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`bg-white rounded-lg p-3 mb-2 shadow-sm border border-gray-200 cursor-grab active:cursor-grabbing transition-all ${snapshot.isDragging ? 'shadow-lg rotate-1' : 'hover:shadow-md'}`}
                          >
                            <p className="font-medium text-sm text-gray-900 line-clamp-1">{app.jobTitle}</p>
                            <div className="flex items-center gap-1 mt-1">
                              <Building2 className="w-3 h-3 text-gray-400" />
                              <p className="text-xs text-gray-500 truncate">{app.companyName}</p>
                            </div>
                            {app.location && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-gray-400" />
                                <p className="text-xs text-gray-400 truncate">{app.location}</p>
                              </div>
                            )}
                            {app.salaryRange && (
                              <p className="text-xs text-green-600 font-medium mt-1">{app.salaryRange}</p>
                            )}
                            <Link
                              href={`/applications/${app.id}`}
                              className="mt-2 text-xs text-blue-600 hover:underline flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="w-3 h-3" /> View details
                            </Link>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {(columns[status] || []).length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-center py-8 text-xs text-gray-400">Drop here</div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>
    </div>
  )
}
