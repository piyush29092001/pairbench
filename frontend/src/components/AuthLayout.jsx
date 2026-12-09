import { Link } from 'react-router-dom'
import Logo from './Logo'

// A small, static transcript that shows what the product does.
const Transcript = () => (
    <div className="font-mono text-[12.5px] leading-6 rounded-lg border border-night-line bg-night-panel/70 p-4 text-night-text/90">
        <p><span className="text-night-dim">maya ›</span> @ai express server with a /health route</p>
        <p><span className="text-mint">assistant ›</span> created app.js, package.json</p>
        <p className="text-night-dim">$ npm install &amp;&amp; npm start</p>
        <p><span className="text-night-dim">›</span> listening on :3000 <span className="inline-block w-2 h-3.5 align-middle bg-brand ml-1 animate-pulse" /></p>
    </div>
)

const AuthLayout = ({ title, subtitle, children, footer }) => (
    <div className="min-h-full grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <aside className="hidden lg:flex flex-col justify-between bg-night text-night-text p-10 xl:p-14">
            <Link to="/"><Logo dark /></Link>
            <div className="max-w-md">
                <h1 className="text-[34px] leading-[1.15] font-semibold tracking-tight">
                    One room for the code,<br />the chat, and the running app.
                </h1>
                <p className="mt-4 text-night-dim text-[15px] leading-relaxed">
                    Invite your teammates, ask the assistant to scaffold files, and run them in the browser. Nothing to install.
                </p>
                <div className="mt-8"><Transcript /></div>
            </div>
            <p className="text-xs text-night-dim">Runs on WebContainers. Works best in Chrome or Edge.</p>
        </aside>

        <main className="flex flex-col px-5 py-8 sm:px-10">
            <div className="lg:hidden mb-10"><Logo /></div>
            <div className="w-full max-w-[380px] m-auto">
                <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
                <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
                <div className="mt-8">{children}</div>
                <p className="mt-6 text-sm text-muted">{footer}</p>
            </div>
        </main>
    </div>
)

export default AuthLayout
