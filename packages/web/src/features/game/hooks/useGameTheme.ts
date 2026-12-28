import { useEffect } from "react"
import { create } from "zustand"
import type { QuizzTheme } from "@razzia/common/types/game"
import { EVENTS } from "@razzia/common/constants"
import { applyGameTheme } from "@razzia/web/branding"
import { useEvent } from "@razzia/web/features/game/contexts/socket-context"

interface ThemeStore {
  theme: QuizzTheme | null
  setTheme: (_theme: QuizzTheme | null) => void
}

// A store like the ones holding the game status, so both reach the screen in
// the same render.
const useThemeStore = create<ThemeStore>((set) => ({
  theme: null,
  setTheme: (theme) => set({ theme }),
}))

/** Theme of the current round, applied for as long as the game is on screen. */
export const useGameTheme = () => {
  const { theme, setTheme } = useThemeStore()

  useEvent(EVENTS.GAME.THEME, setTheme)

  useEffect(() => {
    applyGameTheme(theme)
  }, [theme])

  useEffect(
    () => () => {
      setTheme(null)
      applyGameTheme(null)
    },
    [setTheme],
  )

  return { theme, setTheme }
}
