import type { Quizz, QuizzTheme } from "@razzia/common/types/game"

/**
 * Theme of a round, completed with the theme of its quiz. What neither of them
 * sets is left out, so the client falls back to the branding of the site.
 */
export const resolveTheme = (
  { theme, rounds }: Pick<Quizz, "theme" | "rounds">,
  category?: string,
): QuizzTheme => {
  const name = category?.trim()
  const round =
    name && rounds && Object.hasOwn(rounds, name) ? rounds[name] : undefined

  return {
    background: round?.background ?? theme?.background,
    colors: { ...theme?.colors, ...round?.colors },
    answerColors: round?.answerColors ?? theme?.answerColors,
  }
}
