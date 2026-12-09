import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../config/axios'
import { useUser } from '../context/user.context'
import { initializeSocket, receiveMessage, sendMessage, disconnectSocket } from '../config/socket'
import { getWebContainer } from '../config/webContainer'
import Logo from '../components/Logo'
import CodeEditor from '../components/CodeEditor'
import ChatPanel, { Avatar } from '../components/ChatPanel'
import InviteModal from '../components/InviteModal'
import { Splash } from '../auth/UserAuth'

const fileIcon = (name) => {
    const ext = name.split('.').pop()
    if (name === 'package.json') return 'ri-npmjs-line text-[#E06C5B]'
    return {
        js: 'ri-javascript-line text-[#E5B567]', jsx: 'ri-reactjs-line text-[#8FC1E3]',
        ts: 'ri-file-code-line text-[#8FC1E3]', json: 'ri-braces-line text-[#E5B567]',
        html: 'ri-html5-line text-[#F0825C]', css: 'ri-css3-line text-[#8FC1E3]',
        md: 'ri-markdown-line text-night-dim',
    }[ ext ] || 'ri-file-text-line text-night-dim'
}

// Strip ANSI escape codes and spinner frames from process output
// eslint-disable-next-line no-control-regex
const clean = (chunk) => chunk.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/[\\|/-]\r/g, '').replace(/\r/g, '')

const Project = () => {
    const { projectId } = useParams()
    const { user } = useUser()

    const [ project, setProject ] = useState(null)
    const [ loadError, setLoadError ] = useState('')
    const [ fileTree, setFileTree ] = useState({})
    const [ openFiles, setOpenFiles ] = useState([])
    const [ currentFile, setCurrentFile ] = useState(null)
    const [ saveState, setSaveState ] = useState('saved') // saved | dirty | saving | error

    const [ messages, setMessages ] = useState([])
    const [ aiTyping, setAiTyping ] = useState(false)
    const [ connected, setConnected ] = useState(false)

    const [ container, setContainer ] = useState(null)
    const [ containerError, setContainerError ] = useState('')
    const [ runState, setRunState ] = useState('idle') // idle | installing | running
    const [ logs, setLogs ] = useState('')
    const [ showTerminal, setShowTerminal ] = useState(false)
    const [ previewUrl, setPreviewUrl ] = useState(null)
    const [ previewKey, setPreviewKey ] = useState(0)

    const [ showInvite, setShowInvite ] = useState(false)
    const [ showMembers, setShowMembers ] = useState(false)
    const [ mobileView, setMobileView ] = useState('chat') // chat | code | preview (small screens)

    const containerRef = useRef(null)
    const runProcess = useRef(null)
    const saveTimer = useRef(null)
    const termRef = useRef(null)

    const appendLog = useCallback((text) => setLogs(prev => (prev + clean(text)).slice(-40000)), [])

    // --- Load project, connect socket, boot WebContainer ---
    useEffect(() => {
        let alive = true

        api.get(`/projects/get-project/${projectId}`)
            .then(res => {
                if (!alive) return
                setProject(res.data.project)
                const tree = res.data.project.fileTree || {}
                setFileTree(tree)
                const first = Object.keys(tree)[ 0 ]
                if (first) { setOpenFiles([ first ]); setCurrentFile(first) }
            })
            .catch(err => alive && setLoadError(errorMessage(err, 'Could not open this project.')))

        const socket = initializeSocket(projectId)
        socket.on('connect', () => { setConnected(true); setAiTyping(false) })
        socket.on('disconnect', () => setConnected(false))
        socket.on('connect_error', () => setConnected(false))
        receiveMessage('ai-typing', setAiTyping)
        receiveMessage('project-message', data => {
            if (data.sender._id === 'ai') {
                try {
                    const parsed = JSON.parse(data.message)
                    if (parsed.fileTree && Object.keys(parsed.fileTree).length) {
                        setFileTree(prev => ({ ...prev, ...parsed.fileTree }))
                        const names = Object.keys(parsed.fileTree)
                        setOpenFiles(prev => [ ...new Set([ ...prev, ...names ]) ])
                        setCurrentFile(cur => cur || names[ 0 ])
                        containerRef.current?.mount(parsed.fileTree)
                    }
                } catch { /* plain text reply */ }
            }
            setMessages(prev => [ ...prev, data ])
        })

        getWebContainer()
            .then(wc => {
                if (!alive) return
                containerRef.current = wc
                setContainer(wc)
                wc.on('server-ready', (port, url) => {
                    setPreviewUrl(url)
                    setMobileView(v => (v === 'code' ? 'preview' : v))
                })
            })
            .catch(err => alive && setContainerError(
                window.crossOriginIsolated === false
                    ? 'The in-browser runtime needs cross-origin isolation. Open this page in Chrome or Edge.'
                    : err.message
            ))

        return () => {
            alive = false
            disconnectSocket()
            clearTimeout(saveTimer.current)
        }
    }, [ projectId ])

    useEffect(() => {
        if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight
    }, [ logs ])

    // --- Persist edits (debounced) ---
    const persist = useCallback((tree) => {
        clearTimeout(saveTimer.current)
        setSaveState('dirty')
        saveTimer.current = setTimeout(async () => {
            setSaveState('saving')
            try {
                await api.put('/projects/update-file-tree', { projectId, fileTree: tree })
                setSaveState('saved')
            } catch {
                setSaveState('error')
            }
        }, 800)
    }, [ projectId ])

    const editFile = (contents) => {
        const tree = { ...fileTree, [ currentFile ]: { file: { contents } } }
        setFileTree(tree)
        persist(tree)
    }

    const openFile = (name) => {
        setOpenFiles(prev => [ ...new Set([ ...prev, name ]) ])
        setCurrentFile(name)
        setMobileView('code')
    }

    const closeFile = (name) => {
        const rest = openFiles.filter(f => f !== name)
        setOpenFiles(rest)
        if (currentFile === name) setCurrentFile(rest[ rest.length - 1 ] || null)
    }

    const send = (message) => {
        sendMessage('project-message', { message })
        setMessages(prev => [ ...prev, { message, sender: user, at: Date.now() } ])
    }

    // --- Run in the browser: mount → npm install → npm start ---
    const run = async () => {
        if (!container) return
        if (!fileTree[ 'package.json' ]) {
            setShowTerminal(true)
            setLogs('No package.json in this project. Ask the assistant to generate one, e.g. "@ai create an express server".\n')
            return
        }
        setShowTerminal(true)
        setLogs('')
        runProcess.current?.kill()
        setRunState('installing')
        try {
            await container.mount(fileTree)
            appendLog('$ npm install\n')
            const install = await container.spawn('npm', [ 'install' ])
            install.output.pipeTo(new WritableStream({ write: appendLog }))
            const code = await install.exit
            if (code !== 0) {
                appendLog(`\nnpm install exited with code ${code}\n`)
                setRunState('idle')
                return
            }
            appendLog('\n$ npm start\n')
            const proc = await container.spawn('npm', [ 'start' ])
            proc.output.pipeTo(new WritableStream({ write: appendLog }))
            runProcess.current = proc
            setRunState('running')
            proc.exit.then(c => {
                if (runProcess.current === proc) {
                    appendLog(`\nprocess exited (${c})\n`)
                    setRunState('idle')
                }
            })
        } catch (err) {
            appendLog(`\n${err.message}\n`)
            setRunState('idle')
        }
    }

    const stop = () => {
        runProcess.current?.kill()
        runProcess.current = null
        setRunState('idle')
        setPreviewUrl(null)
        appendLog('\nstopped\n')
    }

    if (loadError) {
        return (
            <div className="h-full grid place-items-center px-6 text-center">
                <div>
                    <p className="font-medium">{loadError}</p>
                    <p className="text-sm text-muted mt-1">It may have been removed, or you are not a member.</p>
                    <Link to="/" className="btn-primary mt-5">Back to projects</Link>
                </div>
            </div>
        )
    }
    if (!project) return <Splash />

    const files = Object.keys(fileTree).sort((a, b) => a.localeCompare(b))
    // With the preview open, give the editor room by folding the file list into a picker until xl.
    const wide = previewUrl ? 'xl' : 'md'
    const saveLabel = { saved: 'Saved', dirty: 'Edited', saving: 'Saving…', error: 'Not saved' }[ saveState ]

    const tabBtn = (key, label, icon) => (
        <button key={key} onClick={() => setMobileView(key)}
            className={`flex-1 h-10 text-[13px] flex items-center justify-center gap-1.5 ${mobileView === key ? 'text-night-text border-b-2 border-brand' : 'text-night-dim'}`}>
            <i className={icon} /> {label}
        </button>
    )

    return (
        <div className="h-full flex flex-col bg-night text-night-text">
            {/* Top bar */}
            <header className="h-12 shrink-0 flex items-center gap-2 px-3 border-b border-night-line bg-night-panel">
                <Link to="/" className="btn-dark-ghost px-2" title="All projects"><Logo dark className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" /></Link>
                <span className="text-night-line">/</span>
                <span className="font-mono text-[13px] truncate min-w-0">{project.name}</span>
                <span className={`hidden md:inline text-[11px] ml-2 ${saveState === 'error' ? 'text-brand' : 'text-night-dim'}`}>{files.length ? saveLabel : ''}</span>

                <div className="ml-auto flex items-center gap-1.5">
                    <button onClick={() => setShowMembers(s => !s)} className="hidden sm:flex items-center -space-x-1.5 mr-1 px-1 py-1 rounded hover:bg-white/5" title="Members">
                        {project.users.slice(0, 4).map(u => <span key={u._id} className="ring-2 ring-night-panel rounded-full"><Avatar person={u} size={24} /></span>)}
                        {project.users.length > 4 && <span className="text-[11px] text-night-dim pl-2.5">+{project.users.length - 4}</span>}
                    </button>
                    <button className="btn-dark" onClick={() => setShowInvite(true)}><i className="ri-user-add-line" /><span className="hidden sm:inline">Invite</span></button>
                    <button className="btn-dark-ghost hidden md:inline-flex" onClick={() => setShowTerminal(s => !s)} title="Toggle terminal">
                        <i className="ri-terminal-box-line text-base" />
                    </button>
                    {runState === 'idle' ? (
                        <button className="btn h-8 px-3 text-[13px] bg-brand text-white hover:bg-brand-hover" onClick={run} disabled={!container}
                            title={containerError || (container ? 'Install and start' : 'Starting runtime…')}>
                            <i className="ri-play-fill" /> Run
                        </button>
                    ) : (
                        <button className="btn h-8 px-3 text-[13px] bg-night-raise border border-night-line text-night-text hover:border-brand/60" onClick={stop}>
                            {runState === 'installing'
                                ? <><span className="h-3 w-3 rounded-full border-2 border-night-dim/40 border-t-brand animate-spin" /> Installing</>
                                : <><i className="ri-stop-fill text-brand" /> Stop</>}
                        </button>
                    )}
                </div>
            </header>

            {containerError && (
                <div className="px-4 py-1.5 text-[12px] bg-[#3A2418] text-[#F3B79F] border-b border-night-line flex items-center gap-2">
                    <i className="ri-information-line" /> {containerError} Chat and editing still work.
                </div>
            )}

            {/* Small-screen view switcher */}
            <nav className="lg:hidden flex border-b border-night-line bg-night-panel">
                {tabBtn('chat', 'Chat', 'ri-chat-3-line')}
                {tabBtn('code', 'Code', 'ri-code-s-slash-line')}
                {previewUrl && tabBtn('preview', 'Preview', 'ri-window-line')}
            </nav>

            <div className="flex-1 min-h-0 flex">
                {/* Chat */}
                <aside className={`${mobileView === 'chat' ? 'flex' : 'hidden'} lg:flex w-full lg:w-[300px] xl:w-[360px] shrink-0 flex-col border-r border-night-line bg-night-panel relative`}>
                    <div className="h-9 shrink-0 flex items-center justify-between px-4 border-b border-night-line text-[12px] text-night-dim">
                        <span className="flex items-center gap-2">
                            <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-mint' : 'bg-night-dim'}`} />
                            {connected ? 'Live' : 'Offline'}
                        </span>
                        <button className="hover:text-night-text" onClick={() => setShowMembers(s => !s)}>
                            {project.users.length} member{project.users.length === 1 ? '' : 's'}
                        </button>
                    </div>
                    <div className="flex-1 min-h-0">
                        <ChatPanel messages={messages} me={user} aiTyping={aiTyping} connected={connected} onSend={send} />
                    </div>

                    {showMembers && (
                        <div className="absolute inset-0 z-10 bg-night-panel flex flex-col">
                            <div className="h-11 flex items-center justify-between px-4 border-b border-night-line">
                                <span className="text-[13px] font-medium">Members</span>
                                <button className="btn-dark-ghost h-7 w-7 px-0" onClick={() => setShowMembers(false)} aria-label="Close"><i className="ri-close-line" /></button>
                            </div>
                            <ul className="p-2 overflow-y-auto scroll-thin">
                                {project.users.map(u => (
                                    <li key={u._id} className="flex items-center gap-3 px-2 py-2 rounded-md text-[13px]">
                                        <Avatar person={u} size={28} />
                                        <span className="truncate flex-1">{u.email}</span>
                                        {u._id === user._id && <span className="text-[11px] text-night-dim">you</span>}
                                    </li>
                                ))}
                            </ul>
                            <div className="p-3 mt-auto border-t border-night-line">
                                <button className="btn-dark w-full" onClick={() => setShowInvite(true)}><i className="ri-user-add-line" /> Invite people</button>
                            </div>
                        </div>
                    )}
                </aside>

                {/* Explorer + editor + terminal */}
                <section className={`${mobileView === 'code' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0`}>
                    <nav className={`hidden ${wide === 'xl' ? 'xl:flex' : 'md:flex'} w-52 shrink-0 flex-col border-r border-night-line bg-night`}>
                        <div className="h-9 flex items-center px-4 text-[11px] uppercase tracking-wider text-night-dim border-b border-night-line">Files</div>
                        <ul className="flex-1 overflow-y-auto scroll-thin py-1">
                            {files.length === 0 && <li className="px-4 py-3 text-[12px] text-night-dim leading-relaxed">No files yet. Ask <span className="font-mono text-mint">@ai</span> in the chat to generate some.</li>}
                            {files.map(name => (
                                <li key={name}>
                                    <button onClick={() => openFile(name)}
                                        className={`w-full flex items-center gap-2 px-4 h-7 text-[13px] font-mono text-left truncate ${currentFile === name ? 'bg-white/[.06] text-night-text' : 'text-night-text/75 hover:bg-white/[.03]'}`}>
                                        <i className={`${fileIcon(name)} text-[14px]`} />
                                        <span className="truncate">{name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="flex-1 min-w-0 flex flex-col">
                        <div className="h-9 shrink-0 flex items-end border-b border-night-line bg-night-panel overflow-x-auto scroll-thin">
                            {/* compact file picker on small screens */}
                            {files.length > 0 && (
                                <select className={`${wide === 'xl' ? 'xl:hidden' : 'md:hidden'} h-full bg-transparent px-3 text-[13px] font-mono text-night-text bg-night-panel outline-none border-r border-night-line`}
                                    value={currentFile || ''} onChange={(e) => openFile(e.target.value)}>
                                    {files.map(f => <option key={f} value={f}>{f}</option>)}
                                </select>
                            )}
                            <div className={`hidden ${wide === 'xl' ? 'xl:flex' : 'md:flex'} h-full`}>
                                {openFiles.filter(f => fileTree[ f ]).map(name => (
                                    <div key={name}
                                        className={`group h-full flex items-center gap-2 pl-3 pr-1.5 border-r border-night-line text-[12.5px] font-mono cursor-pointer ${currentFile === name ? 'bg-night text-night-text shadow-[inset_0_2px_0_#D9481C]' : 'text-night-dim hover:text-night-text'}`}
                                        onClick={() => setCurrentFile(name)}>
                                        <i className={`${fileIcon(name)} text-[13px]`} />
                                        {name}
                                        <button onClick={(e) => { e.stopPropagation(); closeFile(name) }}
                                            className="h-5 w-5 grid place-items-center rounded opacity-0 group-hover:opacity-100 hover:bg-white/10" aria-label={`Close ${name}`}>
                                            <i className="ri-close-line text-[12px]" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1 min-h-0">
                            {currentFile && fileTree[ currentFile ] ? (
                                <CodeEditor value={fileTree[ currentFile ].file?.contents ?? ''} fileName={currentFile} onChange={editFile} />
                            ) : (
                                <div className="h-full grid place-items-center text-center px-6">
                                    <div className="text-[13px] text-night-dim max-w-xs leading-relaxed">
                                        <i className="ri-code-s-slash-line text-2xl block mb-2 text-night-line" />
                                        {files.length ? 'Pick a file from the list to edit it.' : 'This project is empty. Ask the assistant in the chat to scaffold something, then press Run.'}
                                    </div>
                                </div>
                            )}
                        </div>

                        {showTerminal && (
                            <div className="h-48 shrink-0 flex flex-col border-t border-night-line bg-[#11100E]">
                                <div className="h-8 flex items-center justify-between pl-4 pr-1 border-b border-night-line text-[11px] uppercase tracking-wider text-night-dim">
                                    <span>Terminal</span>
                                    <div className="flex">
                                        <button className="btn-dark-ghost h-6 px-2 text-[11px] normal-case" onClick={() => setLogs('')}>Clear</button>
                                        <button className="btn-dark-ghost h-6 w-6 px-0" onClick={() => setShowTerminal(false)} aria-label="Hide terminal"><i className="ri-close-line" /></button>
                                    </div>
                                </div>
                                <pre ref={termRef} className="flex-1 overflow-auto scroll-thin px-4 py-2 font-mono text-[12px] leading-5 text-night-text/85 whitespace-pre-wrap">{logs || 'Press Run to install dependencies and start the app.'}</pre>
                            </div>
                        )}
                    </div>
                </section>

                {/* Preview */}
                {previewUrl && (
                    <section className={`${mobileView === 'preview' ? 'flex' : 'hidden'} lg:flex w-full lg:w-[36%] lg:min-w-[320px] shrink-0 flex-col border-l border-night-line bg-white`}>
                        <div className="h-9 shrink-0 flex items-center gap-1 px-2 bg-night-panel border-b border-night-line">
                            <button className="btn-dark-ghost h-7 w-7 px-0" onClick={() => setPreviewKey(k => k + 1)} title="Reload"><i className="ri-refresh-line" /></button>
                            <input value={previewUrl} onChange={(e) => setPreviewUrl(e.target.value)}
                                className="flex-1 min-w-0 h-7 px-2.5 rounded bg-night text-[12px] font-mono text-night-dim outline-none focus:text-night-text" />
                            <a href={previewUrl} target="_blank" rel="noreferrer" className="btn-dark-ghost h-7 w-7 px-0" title="Open in new tab"><i className="ri-external-link-line" /></a>
                            <button className="btn-dark-ghost h-7 w-7 px-0" onClick={() => setPreviewUrl(null)} title="Close preview"><i className="ri-close-line" /></button>
                        </div>
                        <iframe key={previewKey} src={previewUrl} title="App preview" className="flex-1 w-full bg-white" />
                    </section>
                )}
            </div>

            {showInvite && (
                <InviteModal project={project} onClose={() => setShowInvite(false)}
                    onAdded={(p) => { setProject(p); setShowInvite(false) }} />
            )}
        </div>
    )
}

export default Project
