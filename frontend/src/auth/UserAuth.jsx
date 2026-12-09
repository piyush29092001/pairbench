import { Navigate, useLocation } from 'react-router-dom'
import { useUser } from '../context/user.context'

export const Splash = () => (
    <div className="h-full grid place-items-center">
        <div className="flex items-center gap-3 text-muted text-sm">
            <span className="h-4 w-4 rounded-full border-2 border-line border-t-ink animate-spin" />
            Loading
        </div>
    </div>
)

// Protected route: waits for the session check, then redirects guests to /login.
const UserAuth = ({ children }) => {
    const { user, status } = useUser()
    const location = useLocation()

    if (status === 'checking') return <Splash />
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
    return children
}

// Public-only route (login/register): signed-in users go to their projects.
export const GuestOnly = ({ children }) => {
    const { user, status } = useUser()
    if (status === 'checking') return <Splash />
    if (user) return <Navigate to="/" replace />
    return children
}

export default UserAuth
