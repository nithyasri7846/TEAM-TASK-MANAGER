import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const loadProjects = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/projects')
      setProjects(res.data)
    } catch (err) {
      setError('Could not load projects')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post('/api/projects', { name, description })
      setName('')
      setDescription('')
      setShowForm(false)
      loadProjects()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create project')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Your Projects</h1>
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : '+ New Project'}</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <form className="card form-card" onSubmit={handleCreate}>
          <label>Project name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Website Relaunch" />
          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this project about?"
          />
          <button type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create Project'}
          </button>
        </form>
      )}

      {loading ? (
        <p>Loading projects…</p>
      ) : projects.length === 0 ? (
        <p className="empty-state">You're not part of any project yet. Create one to get started.</p>
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <Link to={`/projects/${p.id}`} key={p.id} className="card project-card">
              <div className="project-card-top">
                <h3>{p.name}</h3>
                <span className={`badge badge-${p.my_role}`}>{p.my_role}</span>
              </div>
              <p>{p.description || 'No description'}</p>
              <div className="project-card-footer">{p.member_count} member(s)</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
