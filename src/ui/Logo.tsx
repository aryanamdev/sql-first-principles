import { useId } from 'react'

/** The Day Zero mark: a zero with the day rising inside it. Same drawing as /public/logo.svg. */
export function Logo({ size = 30 }: { size?: number }) {
  const id = useId()
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <clipPath id={`${id}z`}><ellipse cx="16" cy="16" rx="7" ry="9.6" /></clipPath>
        <clipPath id={`${id}h`}><rect width="32" height="21" /></clipPath>
      </defs>
      <rect width="32" height="32" rx="8" fill="#1d5c45" />
      <g clipPath={`url(#${id}z)`}><circle cx="16" cy="21" r="5.2" fill="#f2c94c" clipPath={`url(#${id}h)`} /></g>
      <ellipse cx="16" cy="16" rx="7" ry="9.6" fill="none" stroke="#fff" strokeWidth="2.5" />
      <path d="M9.4 21h13.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
