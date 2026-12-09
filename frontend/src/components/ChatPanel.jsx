import { useEffect, useRef, useState } from 'react'
import Markdown from 'markdown-to-jsx'
import hljs from '../config/highlight'

const parseAi = (raw) => {
    try {
        const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
        return obj?.text ?? ''
    } catch {
        return String(raw)
    }
}

const HighlightedCode = ({ className, children, ...rest }) => {
    const ref = useRef(null)
    useEffect(() => {
        if (ref.current && className?.startsWith('lang-')) {
            ref.current.removeAttribute('data-highlighted')
            try { hljs.highlightElement(ref.current) } catch { /* unknown language */ }
        }
    }, [ className, children ])
    return <code ref={ref} className={className} {...rest}>{children}</code>
}

const initials = (email = '') => email.slice(0, 2).toUpperCase()

// Stable, muted avatar colour per person
const tones = [ '#8FC1E3', '#E5B567', '#9FCB8B', '#D9A0C8', '#C9B79C', '#A9B4F0' ]
export const toneFor = (id = '') => tones[ [ ...id ].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length ]

export const Avatar = ({ person, size = 24 }) => (
    <span
        title={person.email}
        className="inline-grid place-items-center rounded-full font-medium text-night shrink-0"
        style={{ width: size, height: size, fontSize: size * 0.4, background: toneFor(person._id) }}
    >
        {initials(person.email)}
    </span>
)

const Message = ({ msg, mine }) => {
    const isAi = msg.sender._id === 'ai'
    if (isAi) {
        return (
            <div className="px-4 py-3 border-l-2 border-mint/70 bg-white/[.02]">
                <div className="flex items-center gap-2 mb-1.5 text-xs">
                    <span className="h-5 w-5 grid place-items-center rounded bg-mint/15 text-mint"><i className="ri-sparkling-line text-[11px]" /></span>
                    <span className="font-medium text-night-text">Assistant</span>
                </div>
                <div className="prose-chat text-[13.5px] leading-relaxed text-night-text/90 break-words">
                    <Markdown options={{ overrides: { code: HighlightedCode } }}>{parseAi(msg.message)}</Markdown>
                </div>
            </div>
        )
    }
    return (
        <div className={`flex gap-2.5 px-4 py-2 ${mine ? 'flex-row-reverse' : ''}`}>
            {!mine && <Avatar person={msg.sender} />}
            <div className={`max-w-[80%] ${mine ? 'text-right' : ''}`}>
                {!mine && <div className="text-[11px] text-night-dim mb-0.5">{msg.sender.email}</div>}
                <div className={`inline-block text-left text-[13.5px] leading-snug px-3 py-2 rounded-lg whitespace-pre-wrap break-words ${mine ? 'bg-brand text-white rounded-tr-sm' : 'bg-night-raise text-night-text rounded-tl-sm'}`}>
                    {msg.message.split(/(@ai)/g).map((part, i) =>
                        part === '@ai' ? <span key={i} className={`font-mono text-[12px] px-1 rounded ${mine ? 'bg-white/20' : 'bg-mint/15 text-mint'}`}>@ai</span> : part
                    )}
                </div>
            </div>
        </div>
    )
}

const ChatPanel = ({ messages, me, aiTyping, connected, onSend }) => {
    const [ text, setText ] = useState('')
    const listRef = useRef(null)

    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
    }, [ messages, aiTyping ])

    const submit = () => {
        if (!text.trim()) return
        onSend(text.trim())
        setText('')
    }

    return (
        <div className="flex flex-col h-full min-h-0">
            <div ref={listRef} className="flex-1 overflow-y-auto scroll-thin py-3 space-y-1">
                {messages.length === 0 && (
                    <div className="px-5 py-8 text-[13px] text-night-dim leading-relaxed">
                        <p className="text-night-text font-medium mb-2">Room chat</p>
                        <p>Messages go to everyone in this project. Start a message with <span className="font-mono text-mint">@ai</span> to ask the assistant, for example:</p>
                        <button onClick={() => setText('@ai create an express server with a /health route')}
                            className="mt-3 w-full text-left font-mono text-[12px] px-3 py-2 rounded-md border border-night-line hover:border-night-dim/60 text-night-text/80">
                            @ai create an express server with a /health route
                        </button>
                    </div>
                )}
                {messages.map((m, i) => <Message key={i} msg={m} mine={m.sender._id === me?._id} />)}
                {aiTyping && (
                    <div className="px-4 py-2 flex items-center gap-2 text-xs text-night-dim">
                        <span className="flex gap-1">
                            {[ 0, 150, 300 ].map(d => <span key={d} className="h-1.5 w-1.5 rounded-full bg-mint animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                        </span>
                        Assistant is writing
                    </div>
                )}
            </div>

            <div className="p-3 border-t border-night-line">
                <div className="rounded-lg border border-night-line bg-night-raise focus-within:border-night-dim/70 transition-colors">
                    <textarea
                        rows={2}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
                        }}
                        placeholder={connected ? 'Message the room, or @ai to ask for code' : 'Connecting…'}
                        disabled={!connected}
                        className="w-full resize-none bg-transparent px-3 pt-2.5 text-[13.5px] text-night-text placeholder:text-night-dim/70 outline-none"
                    />
                    <div className="flex items-center justify-between px-2 pb-2">
                        <button type="button" onClick={() => setText(t => t.startsWith('@ai') ? t : `@ai ${t}`)}
                            className="font-mono text-[11px] px-2 h-6 rounded border border-night-line text-mint hover:bg-mint/10">
                            @ai
                        </button>
                        <div className="flex items-center gap-2">
                            <span className="hidden xl:inline text-[11px] text-night-dim">Enter to send</span>
                            <button onClick={submit} disabled={!text.trim() || !connected}
                                className="btn h-7 w-7 px-0 bg-brand text-white hover:bg-brand-hover" aria-label="Send">
                                <i className="ri-arrow-up-line" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ChatPanel
