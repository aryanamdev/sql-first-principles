/** The Day Zero mark: a programmer's slashed zero, with the slash climbing out of it. Same drawing as /public/logo.svg. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0f766e" />
      <ellipse cx="16" cy="16" rx="7.2" ry="9.4" fill="none" stroke="#fff" strokeWidth="3.4" />
      <path d="M7.6 24.6 24.4 7.4" stroke="#0f766e" strokeWidth="6.6" />
      <path d="M7.6 24.6 24.4 7.4" stroke="#eceb98" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
