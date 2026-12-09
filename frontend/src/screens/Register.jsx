import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import AuthForm from '../components/AuthForm'

const Register = () => (
    <AuthLayout
        title="Create your account"
        subtitle="Free to use. You only need an email."
        footer={<>Already have an account? <Link to="/login" className="text-ink font-medium underline underline-offset-4 decoration-line hover:decoration-ink">Sign in</Link></>}
    >
        <AuthForm endpoint="/users/register" submitLabel="Create account" minPassword={6} />
    </AuthLayout>
)

export default Register
