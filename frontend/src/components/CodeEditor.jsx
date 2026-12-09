import { useMemo, useRef } from 'react'
import { highlight } from '../config/highlight'

// Lightweight editor: a transparent <textarea> on top of a highlighted <pre>.
// Keeps native editing (undo, selection, IME) while showing syntax colours.
const CodeEditor = ({ value, fileName, onChange }) => {
    const preRef = useRef(null)
    const gutterRef = useRef(null)

    const html = useMemo(() => highlight(value, fileName) + '\n', [ value, fileName ])
    const lines = useMemo(() => value.split('\n').length, [ value ])

    const syncScroll = (e) => {
        if (preRef.current) {
            preRef.current.scrollTop = e.target.scrollTop
            preRef.current.scrollLeft = e.target.scrollLeft
        }
        if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop
    }

    const onKeyDown = (e) => {
        if (e.key === 'Tab') {
            e.preventDefault()
            const el = e.target
            const { selectionStart: s, selectionEnd: end } = el
            const next = value.slice(0, s) + '  ' + value.slice(end)
            onChange(next)
            requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 2 })
        }
    }

    return (
        <div className="relative flex h-full min-h-0 bg-night">
            <div ref={gutterRef} aria-hidden="true"
                className="code-layer shrink-0 overflow-hidden select-none text-right text-night-dim/50 pr-3 pl-4 border-r border-night-line/60">
                {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
            </div>
            <div className="relative flex-1 min-w-0">
                <pre ref={preRef} aria-hidden="true"
                    className="code-layer hljs absolute inset-0 overflow-hidden pointer-events-none"
                    dangerouslySetInnerHTML={{ __html: html }} />
                <textarea
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onScroll={syncScroll}
                    onKeyDown={onKeyDown}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    className="code-layer scroll-thin absolute inset-0 w-full h-full resize-none bg-transparent text-transparent caret-brand outline-none overflow-auto selection:bg-brand/30"
                    aria-label={`Edit ${fileName}`}
                />
            </div>
        </div>
    )
}

export default CodeEditor
