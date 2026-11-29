import * as React from "react"

// Below 1024px the contextual sidebar becomes a sheet (DS-004, DS-009).
const MOBILE_BREAKPOINT = 1024
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

/**
 * The server render is always desktop. The layout effect reads the real
 * viewport and listens for changes, so a phone-width first load still opens
 * the drawer. A media-query subscription alone can stay on the server value
 * when the viewport never changes after hydration.
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(false)

  React.useLayoutEffect(() => {
    const media = window.matchMedia(QUERY)
    const update = () => setIsMobile(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  return isMobile
}
