/**
 * Rillow mark: an "R" whose counter and shoulder are folded into a pitched
 * roof. Reads as a letter at wordmark size and as a house at favicon size.
 */
export function LogoMark({ size = 32, className = '', tile = true, color = '#E4002B', glyph = '#fff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      {tile && <rect width="48" height="48" rx="12" fill={color} />}
      <path
        fill={tile ? glyph : color}
        d="M15 40V13.5L24 6l9 7.5V21c0 3.4-2 6.3-4.9 7.6L34 40h-6.6l-5.2-10H21v10h-6Zm6-15h4a4 4 0 0 0 0-8h-4v8Z"
      />
    </svg>
  );
}

export default function Logo({ size = 32, className = '', invert = false, showWord = true }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} color={invert ? '#fff' : '#E4002B'} glyph={invert ? '#E4002B' : '#fff'} />
      {showWord && (
        <span
          className={`font-display font-extrabold tracking-[-0.035em] ${invert ? 'text-white' : 'text-ink'}`}
          style={{ fontSize: size * 0.72 }}
        >
          Rillow
        </span>
      )}
    </span>
  );
}
