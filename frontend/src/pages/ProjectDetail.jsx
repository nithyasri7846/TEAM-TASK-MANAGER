import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const STATUSES = ['To Do', 'In Progress', 'Done']
const PRIORITIES = ['Low', 'Medium', 'High']

export default function ProjectDetail() {
  const { projectId } = useParams()
  const { user } = useAuth()

  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const [showTaskForm, setShowTaskForm] = useState(false)
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    due_date: '',
    assignee_id: '',
  })
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState('member')
  const [busy, setBusy] = useState(false)

  const isAdmin = project?.my_role === 'admin'

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [projRes, tasksRes, dashRes] = await Promise.all([
        api.get(`/api/projects/${projectId}`),
        api.get(`/api/projects/${projectId}/tasks`),
        api.get(`/api/projects/${projectId}/dashboard`),
      ])
      setProject(projRes.data)
      setTasks(tasksRes.data)
      setDashboard(dashRes.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load project')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  const handleCreateTask = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post(`/api/projects/${projectId}/tasks`, {
        title: taskForm.title,
        description: taskForm.description || null,
        priority: taskForm.priority,
        due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
        assignee_id: taskForm.assignee_id ? Number(taskForm.assignee_id) : null,
      })
      setTaskForm({ title: '', description: '', priority: 'Medium', due_date: '', assignee_id: '' })
      setShowTaskForm(false)
      loadAll()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create task')
    } finally {
      setBusy(false)
    }
  }

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status })
      loadAll()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update status')
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return
    try {
      await api.delete(`/api/tasks/${taskId}`)
      loadAll()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not delete task')
    }
  }

  const handleAddMember = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post(`/api/projects/${projectId}/members`, { email: memberEmail, role: memberRole })
      setMemberEmail('')
      setMemberRole('member')
      setShowMemberForm(false)
      loadAll()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not add member')
    } finally {
      setBusy(false)
    }
  }

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member from the project?')) return
    try {
      await api.delete(`/api/projects/${projectId}/members/${userId}`)
      loadAll()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not remove member')
    }
  }

  if (loading) return <div className="page">Loading…</div>
  if (!project) return <div className="page">{error || 'Project not found'}</div>

  return (
    <div className="page">
      <Link to="/projects" className="back-link">
        ← Back to Projects
      </Link>
      <div className="page-header">
        <div>
          <h1>{project.name}</h1>
          <p className="subtitle">{project.description}</p>
        </div>
        <span className={`badge badge-${project.my_role}`}>{project.my_role}</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {dashboard && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{dashboard.total_tasks}</span>
            <span className="stat-label">Total Tasks</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{dashboard.todo}</span>
            <span className="stat-label">To Do</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{dashboard.in_progress}</span>
            <span className="stat-label">In Progress</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{dashboard.done}</span>
            <span className="stat-label">Done</span>
          </div>
          <div className="stat-card stat-card-warn">
            <span className="stat-value">{dashboard.overdue}</span>
            <span className="stat-label">Overdue</span>
          </div>
        </div>
      )}

      <div className="two-column">
        <div className="column-main">
          <div className="section-header">
            <h2>Tasks</h2>
            {isAdmin && (
              <button onClick={() => setShowTaskForm((s) => !s)}>
                {showTaskForm ? 'Cancel' : '+ New Task'}
              </button>
            )}
          </div>

          {showTaskForm && (
            <form className="card form-card" onSubmit={handleCreateTask}>
              <label>Title</label>
              <input
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                required
              />
              <label>Description</label>
              <textarea
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              />
              <div className="form-row">
                <div>
                  <label>Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={taskForm.due_date}
                    onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                  />
                </div>
                <div>
                  <label>Assignee</label>
                  <select
                    value={taskForm.assignee_id}
                    onChange={(e) => setTaskForm({ ...taskForm, assignee_id: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" disabled={busy}>
                {busy ? 'Creating…' : 'Create Task'}
              </button>
            </form>
          )}

          {tasks.length === 0 ? (
            <p className="empty-state">No tasks yet.</p>
          ) : (
            <div className="task-list">
              {tasks.map((t) => {
                const canUpdateStatus = isAdmin || t.assignee_id === user.id
                return (
                  <div className={`task-row ${t.is_overdue ? 'task-overdue' : ''}`} key={t.id}>
                    <div className="task-main">
                      <div className="task-title-row">
                        <strong>{t.title}</strong>
                        <span className={`badge priority-${t.priority.toLowerCase()}`}>{t.priority}</span>
                        {t.is_overdue && <span className="badge badge-overdue">Overdue</span>}
                      </div>
                      {t.description && <p className="task-description">{t.description}</p>}
                      <div className="task-meta">
                        <span>Assignee: {t.assignee_name || 'Unassigned'}</span>
                        {t.due_date && <span>Due: {new Date(t.due_date).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <div className="task-actions">
                      <select
                        value={t.status}
                        disabled={!canUpdateStatus}
                        onChange={(e) => handleStatusChange(t.id, e.target.value)}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      {isAdmin && (
                        <button className="btn-danger" onClick={() => handleDeleteTask(t.id)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="column-side">
          <div className="section-header">
            <h2>Members</h2>
            {isAdmin && (
              <button onClick={() => setShowMemberForm((s) => !s)}>
                {showMemberForm ? 'Cancel' : '+ Add'}
              </button>
            )}
          </div>

          {showMemberForm && (
            <form className="card form-card" onSubmit={handleAddMember}>
              <label>Member email</label>
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
                placeholder="teammate@example.com"
              />
              <label>Role</label>
              <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" disabled={busy}>
                {busy ? 'Adding…' : 'Add Member'}
              </button>
              <p className="hint">The user must already have an account with this email.</p>
            </form>
          )}

          <div className="member-list">
            {project.members.map((m) => (
              <div className="member-row" key={m.id}>
                <div>
                  <strong>{m.name}</strong>
                  <div className="member-email">{m.email}</div>
                </div>
                <div className="member-row-right">
                  <span className={`badge badge-${m.role}`}>{m.role}</span>
                  {isAdmin && m.user_id !== project.creator_id && (
                    <button className="btn-danger btn-small" onClick={() => handleRemoveMember(m.user_id)}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {dashboard && Object.keys(dashboard.tasks_per_user).length > 0 && (
            <>
              <h2>Tasks per User</h2>
              <div className="member-list">
                {Object.entries(dashboard.tasks_per_user).map(([name, count]) => (
                  <div className="member-row" key={name}>
                    <span>{name}</span>
                    <span className="badge">{count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
