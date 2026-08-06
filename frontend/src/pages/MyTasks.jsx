import { useEffect, useState } from 'react'
import api from '../api/axios'

const STATUSES = ['To Do', 'In Progress', 'Done']

export default function MyTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/tasks/my')
      setTasks(res.data)
    } catch (err) {
      setError('Could not load your tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status })
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update status')
    }
  }

  return (
    <div className="page">
      <h1>My Tasks</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <p>Loading…</p>
      ) : tasks.length === 0 ? (
        <p className="empty-state">No tasks assigned to you yet.</p>
      ) : (
        <div className="task-list">
          {tasks.map((t) => (
            <div className={`task-row ${t.is_overdue ? 'task-overdue' : ''}`} key={t.id}>
              <div className="task-main">
                <div className="task-title-row">
                  <strong>{t.title}</strong>
                  <span className={`badge priority-${t.priority.toLowerCase()}`}>{t.priority}</span>
                  {t.is_overdue && <span className="badge badge-overdue">Overdue</span>}
                </div>
                {t.description && <p className="task-description">{t.description}</p>}
                {t.due_date && (
                  <div className="task-meta">
                    <span>Due: {new Date(t.due_date).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              <div className="task-actions">
                <select value={t.status} onChange={(e) => handleStatusChange(t.id, e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
