import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../config/axios'
import { useUser } from '../context/user.context'

// Shared email + password form for sign in and sign up.
const AuthForm = ({ endpoint, submitLabel, minPassword = 0 }) => {
    const [ email, setEmail ] = useState('')
    const [ password, setPassword ] = useState('')
    const [ showPassword, setShowPassword ] = useState(false)
    const [ error, setError ] = useState('')
    const [ busy, setBusy ] = useState(false)
    const { signIn } = useUser()
    const navigate = useNavigate()
    const location = useLocation()

    const submit = async (e) => {
        e.preventDefault()
        if (minPassword && password.length < minPassword) {
            return setError(`Password must be at least ${minPassword} characters.`)
        }
        setBusy(true)
        setError('')
        try {
            const res = await api.post(endpoint, { email, password })
            signIn(res.data)
            navigate(location.state?.from || '/', { replace: true })
        } catch (err) {
            setError(errorMessage(err))
            setBusy(false)
        }
    }

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            {error && (
                <div role="alert" className="flex gap-2 items-start text-sm rounded-md border border-brand/30 bg-brand-soft text-[#8A2C0B] px-3 py-2.5">
                    <i className="ri-error-warning-line mt-px" />
                    <span>{error}</span>
                </div>
            )}
            <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" required autoFocus
                    className="field" placeholder="you@company.com"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
                <div className="flex items-baseline justify-between">
                    <label className="label" htmlFor="password">Password</label>
                    {minPassword > 0 && <span className="text-xs text-muted">{minPassword}+ characters</span>}
                </div>
                <div className="relative">
                    <input id="password" type={showPassword ? 'text' : 'password'} required
                        autoComplete={minPassword ? 'new-password' : 'current-password'}
                        className="field pr-10"
                        value={password} onChange={(e) => setPassword(e.target.value)} />
                    <button type="button" onClick={() => setShowPassword(s => !s)}
                        className="absolute right-1 top-1 h-8 w-8 grid place-items-center rounded text-muted hover:text-ink"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}>
                        <i className={showPassword ? 'ri-eye-off-line' : 'ri-eye-line'} />
                    </button>
                </div>
            </div>
            <button type="submit" disabled={busy || !email || !password} className="btn-primary w-full h-10">
                {busy && <span className="h-3.5 w-3.5 rounded-full border-2 border-paper/30 border-t-paper animate-spin" />}
                {submitLabel}
            </button>
        </form>
    )
}

export default AuthForm
