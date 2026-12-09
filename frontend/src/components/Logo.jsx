// Wordmark: two bench "slabs", one in accent colour — a nod to pairing.
const Logo = ({ dark = false, className = '' }) => (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill={dark ? '#F4F2ED' : '#1C1B18'} />
            <rect x="7" y="9" width="8" height="14" rx="1.5" fill={dark ? '#1C1B18' : '#F4F2ED'} />
            <rect x="17" y="9" width="8" height="14" rx="1.5" fill="#D9481C" />
        </svg>
        <span className="text-[15px]">pairbench</span>
    </span>
)

export default Logo
