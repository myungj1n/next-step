// The Next Step logo: three rising steps. Drawn in currentColor so each badge sets its color
// (white on the blue badge, blue on the white one). public/favicon.svg is the same shape.
function LogoMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 20V15H9V10H14V5H20V20Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default LogoMark
