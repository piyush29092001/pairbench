import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../config/axios'
import { useUser } from '../context/user.context'
import Logo from '../components/Logo'
import Modal from '../components/Modal'

const timeAgo = (date) => {
    if (!date) return '—'
    const s = Math.floor((Date.now() - new Date(date)) / 1000)
    if (s < 60) return 'just now'
    const units = [ [ 'year', 31536000 ], [ 'month', 2592000 ], [ 'day', 86400 ], [ 'hour', 3600 ], [ 'minute', 60 ] ]
    for (const [ name, secs ] of units) {
        const n = Math.floor(s / secs)
        if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`
    }
}

const NewProjectModal = ({ onClose, onCreated }) => {
    const [ name, setName ] = useState('')
    const [ error, setError ] = useState('')
    const [ busy, setBusy ] = useState(false)

    const create = async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
            const res = await api.post('/projects/create', { name })
            onCreated(res.data.project)
        } catch (err) {
            setError(errorMessage(err))
            setBusy(false)
        }
    }

    return (
        <Modal title="New project" onClose={onClose}>
            <form onSubmit={create}>
                <label className="label" htmlFor="pname">Name</label>
                <input id="pname" className="field font-mono" autoFocus maxLength={40}
                    placeholder="e.g. todo-api" value={name}
                    onChange={(e) => setName(e.target.value.replace(/\s+/g, '-').toLowerCase())} />
                <p className={`mt-2 text-xs ${error ? 'text-brand' : 'text-muted'}`}>
                    {error || 'Lowercase, dashes instead of spaces. You can invite people after it is created.'}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
                    <button type="submit" className="btn-primary" disabled={busy || name.length < 2}>Create project</button>
                </div>
            </form>
        </Modal>
    )
}

const Home = () => {
    const { user, signOut } = useUser()
    const [ projects, setProjects ] = useState(null)
    const [ loadError, setLoadError ] = useState('')
    const [ showNew, setShowNew ] = useState(false)
    const [ query, setQuery ] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        api.get('/projects/all')
            .then(res => setProjects(res.data.projects))
            .catch(err => { setLoadError(errorMessage(err)); setProjects([]) })
    }, [])

    const visible = useMemo(
        () => (projects || []).filter(p => p.name.includes(query.trim().toLowerCase())),
        [ projects, query ]
    )

    return (
        <div className="min-h-full">
            <header className="border-b border-line bg-card">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
                    <Link to="/"><Logo /></Link>
                    <div className="flex items-center gap-1 sm:gap-3">
                        <span className="hidden sm:block text-sm text-muted truncate max-w-[220px]">{user?.email}</span>
                        <button className="btn-ghost h-8 px-3" onClick={signOut}>
                            <i className="ri-logout-box-r-line" /> Sign out
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
                        <p className="text-sm text-muted mt-1">Rooms you own or were invited to.</p>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-56">
                            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm" />
                            <input className="field h-9 pl-8" placeholder="Filter" value={query} onChange={(e) => setQuery(e.target.value)} />
                        </div>
                        <button className="btn-accent" onClick={() => setShowNew(true)}>
                            <i className="ri-add-line text-base" /> New project
                        </button>
                    </div>
                </div>

                {loadError && <p className="mt-6 text-sm text-brand">{loadError}</p>}

                <section className="mt-8 rounded-lg border border-line bg-card overflow-hidden">
                    <div className="hidden sm:grid grid-cols-[1fr_140px_160px_40px] gap-4 px-5 py-2.5 text-xs font-medium text-muted border-b border-line bg-paper/50">
                        <span>Name</span><span>Members</span><span>Last updated</span><span />
                    </div>

                    {projects === null && [ 0, 1, 2 ].map(i => (
                        <div key={i} className="px-5 py-4 border-b border-line last:border-0">
                            <div className="h-4 w-40 rounded bg-line/70 animate-pulse" />
                        </div>
                    ))}

                    {projects?.length === 0 && !loadError && (
                        <div className="px-6 py-16 text-center">
                            <div className="mx-auto mb-4 h-10 w-10 rounded-md bg-paper border border-line grid place-items-center">
                                <i className="ri-folder-add-line text-lg text-muted" />
                            </div>
                            <p className="font-medium">No projects yet</p>
                            <p className="text-sm text-muted mt-1 mb-5">Create one, then ask the assistant to scaffold your first files.</p>
                            <button className="btn-primary" onClick={() => setShowNew(true)}>Create a project</button>
                        </div>
                    )}

                    {projects?.length > 0 && visible.length === 0 && (
                        <p className="px-5 py-8 text-sm text-muted text-center">Nothing matches “{query}”.</p>
                    )}

                    {visible.map(p => (
                        <Link key={p._id} to={`/project/${p._id}`}
                            className="group grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_140px_160px_40px] items-center gap-4 px-5 py-3.5 border-b border-line last:border-0 hover:bg-paper/70 transition-colors">
                            <span className="flex items-center gap-3 min-w-0">
                                <span className="h-8 w-8 shrink-0 rounded-md bg-ink text-paper grid place-items-center font-mono text-xs uppercase">
                                    {p.name.slice(0, 2)}
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-mono text-[14px] truncate">{p.name}</span>
                                    <span className="sm:hidden text-xs text-muted">{p.users.length} member{p.users.length === 1 ? '' : 's'} · {timeAgo(p.updatedAt)}</span>
                                </span>
                            </span>
                            <span className="hidden sm:flex items-center gap-1.5 text-sm text-muted">
                                <i className="ri-user-3-line" /> {p.users.length}
                            </span>
                            <span className="hidden sm:block text-sm text-muted">{timeAgo(p.updatedAt)}</span>
                            <i className="ri-arrow-right-line text-muted group-hover:text-ink group-hover:translate-x-0.5 transition" />
                        </Link>
                    ))}
                </section>
            </main>

            {showNew && (
                <NewProjectModal
                    onClose={() => setShowNew(false)}
                    onCreated={(project) => navigate(`/project/${project._id}`)}
                />
            )}
        </div>
    )
}

export default Home
