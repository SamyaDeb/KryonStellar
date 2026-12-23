// Keep the reference grid’s six wordmarks and their individual proportions.
const marks = {
  Stellar: (
    <g fill="#e5e5f0">
      <g fill="none" stroke="currentColor" strokeWidth="2.8" color="#e5e5f0">
        <path d="M29 27a15 15 0 0 1 22-15M58 25a15 15 0 0 1-22 15M24 30l39-20M24 42l39-20"/>
      </g>
      <text x="70" y="36" fontSize="30" fontWeight="720">Stellar</text>
    </g>
  ),
  USDC: (
    <g fill="#e5e5f0">
      <circle cx="24" cy="32" r="18" fill="#2775ca" />
      <path d="M19 20a13 13 0 0 0 0 24m10-24a13 13 0 0 1 0 24" fill="none" stroke="white" strokeWidth="1.6"/>
      <text x="24" y="39" textAnchor="middle" fontWeight="630" fontSize="21">$</text>
      <text x="49" y="40" fontSize="22" fontWeight="800">USDC</text>
    </g>
  ),
  Varial: (
    <text x="81" y="38" textAnchor="middle" fontWeight="790" fontSize="26" fill="#aea4ff">Varial</text>
  ),
  Reflector: (
    <text x="89" y="30" textAnchor="middle" fontWeight="680" fontSize="23" fill="#a7db4f">Reflector</text>
  ),
  Soroban: (
    <text x="88" y="30" textAnchor="middle" fontWeight="750" fontSize="23" fill="#66bad2">SOROBAN</text>
  ),
  TradingView: (
    <g fill="#e5e5f0">
      <path d="M11 15H24V31H18V21H11Z M26 31 33 15H44L37 31Z" />
      <circle cx="29.4" cy="18.9" r="3.7" />
      <text
        x="49"
        y="31"
        fontSize="23"
        fontWeight="850"
        textLength="133"
        lengthAdjust="spacingAndGlyphs"
      >
        TradingView
      </text>
    </g>
  ),
}

const heights = { Stellar: 52, USDC: 64, Varial: 60, Reflector: 44, Soroban: 44, TradingView: 46 }
export function PlatformMark({ name, width }: { name: keyof typeof marks; width: number }) {
  return (
    <svg
      viewBox={'0 0 ' + width + ' ' + heights[name]}
      style={{ width: width + 'rem' }}
      role="img"
      aria-label={name}
    >
      {marks[name]}
    </svg>
  )
}
