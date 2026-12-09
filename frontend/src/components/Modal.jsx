import { useEffect } from 'react'

const Modal = ({ title, onClose, children, footer, width = 'max-w-md' }) => {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [ onClose ])

    return (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 pt-[12vh] sm:pt-4 bg-ink/40" onMouseDown={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                className={`w-full ${width} bg-card text-ink rounded-lg border border-line shadow-[0_12px_40px_-12px_rgba(0,0,0,.35)]`}
                onMouseDown={(e) => e.stopPropagation()}
            >
                <header className="flex items-center justify-between px-5 pt-4 pb-3">
                    <h2 className="text-[15px] font-semibold">{title}</h2>
                    <button onClick={onClose} className="btn-ghost h-8 w-8 px-0" aria-label="Close">
                        <i className="ri-close-line text-lg" />
                    </button>
                </header>
                <div className="px-5 pb-5">{children}</div>
                {footer && <footer className="flex justify-end gap-2 px-5 py-3 border-t border-line bg-paper/60 rounded-b-lg">{footer}</footer>}
            </div>
        </div>
    )
}

export default Modal
