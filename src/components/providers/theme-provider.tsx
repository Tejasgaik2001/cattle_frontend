"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  React.useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const activeEl = document.activeElement
      if (activeEl instanceof HTMLInputElement && activeEl.type === "number") {
        activeEl.blur()
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target
      if (
        target instanceof HTMLInputElement &&
        target.type === "number" &&
        (e.key === "ArrowUp" || e.key === "ArrowDown")
      ) {
        e.preventDefault()
      }
    }

    document.addEventListener("wheel", handleWheel, { passive: true })
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("wheel", handleWheel)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
