import { useEffect, useMemo, useState } from 'react'
import api, { errorMessage } from '../config/axios'
import Modal from './Modal'

const InviteModal = ({ project, onClose, onAdded }) => {
    const [ users, setUsers ] = useState(null)
    const [ selected, setSelected ] = useState(new Set())
    const [ query, setQuery ] = useState('')
    const [ error, setError ] = useState('')
    const [ busy, setBusy ] = useState(false)

    useEffect(() => {
        api.get('/users/all').then(res => setUsers(res.data.users)).catch(err => setError(errorMessage(err)))
    }, [])

    const memberIds = useMemo(() => new Set(project.users.map(u => u._id)), [ project ])
    const list = (users || []).filter(u => u.email.includes(query.toLowerCase()))

    const toggle = (id) => setSelected(prev => {
        const next = new Set(prev)
        next.has(id) ? next.delete(id) : next.add(id)
        return next
    })

    const add = async () => {
        setBusy(true)
        try {
            const res = await api.put('/projects/add-user', { projectId: project._id, users: [ ...selected ] })
            onAdded(res.data.project)
        } catch (err) {
            setError(errorMessage(err))
            setBusy(false)
        }
    }

    return (
        <Modal
            title="Invite people"
            onClose={onClose}
            footer={<>
                <button className="btn-ghost" onClick={onClose}>Cancel</button>
                <button className="btn-primary" disabled={!selected.size || busy} onClick={add}>
                    Add {selected.size || ''} {selected.size === 1 ? 'person' : 'people'}
                </button>
            </>}
        >
            <input className="field" placeholder="Search by email" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} />
            {error && <p className="mt-2 text-xs text-brand">{error}</p>}
            <ul className="mt-3 max-h-72 overflow-y-auto -mx-1">
                {users === null && !error && <li className="px-2 py-6 text-sm text-muted text-center">Loading people…</li>}
                {users?.length === 0 && <li className="px-2 py-6 text-sm text-muted text-center">No one else has signed up yet.</li>}
                {list.map(u => {
                    const already = memberIds.has(u._id)
                    const on = selected.has(u._id)
                    return (
                        <li key={u._id}>
                            <button disabled={already} onClick={() => toggle(u._id)}
                                className={`w-full flex items-center gap-3 px-2 py-2 rounded-md text-left text-sm transition-colors ${on ? 'bg-paper' : 'hover:bg-paper/70'} disabled:opacity-50`}>
                                <span className={`h-4 w-4 rounded border grid place-items-center ${on || already ? 'bg-ink border-ink text-paper' : 'border-line bg-card'}`}>
                                    {(on || already) && <i className="ri-check-line text-[11px]" />}
                                </span>
                                <span className="flex-1 truncate">{u.email}</span>
                                {already && <span className="text-xs text-muted">Member</span>}
                            </button>
                        </li>
                    )
                })}
            </ul>
        </Modal>
    )
}

export default InviteModal
