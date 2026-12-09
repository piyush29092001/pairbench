import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import AuthForm from '../components/AuthForm'

const Login = () => (
    <AuthLayout
        title="Sign in"
        subtitle="Welcome back. Pick up where your team left off."
        footer={<>New here? <Link to="/register" className="text-ink font-medium underline underline-offset-4 decoration-line hover:decoration-ink">Create an account</Link></>}
    >
        <AuthForm endpoint="/users/login" submitLabel="Sign in" />
    </AuthLayout>
)

export default Login
