import { ICON_PATHS } from './iconPaths.js'

// One icon from the app's Material Symbols set (Rounded). name is the Material Symbols name,
// e.g. "edit" or "calendar_month"; add new ones in scripts/build-icons.mjs. `filled` uses the
// solid version where one was generated. Decorative: hidden from screen readers, so put the
// meaning in the surrounding text or an aria-label.
function Icon({ name, size = 20, filled = false, className }) {
  const d = (filled && ICON_PATHS[`${name}-fill`]) || ICON_PATHS[name]
  if (!d && import.meta.env.DEV) console.warn(`Icon "${name}" isn't in iconPaths.js. Add it to scripts/build-icons.mjs.`)
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}

export default Icon
