import type { ReactEventHandler } from "react"
import { z } from "zod"
import type { QuizzTheme } from "@razzia/common/types/game"
import { MAX_ANSWERS } from "@razzia/common/constants"

const brandingSchema = z.object({
  appName: z.string().optional(),
  colors: z.record(z.string(), z.string()).optional(),
  answerColors: z.array(z.string()).optional(),
  font: z.object({ family: z.string(), url: z.string().optional() }).optional(),
  logo: z.string().optional(),
  favicon: z.string().optional(),
  background: z.string().optional(),
})

export type BrandingTheme = z.infer<typeof brandingSchema>

let current: BrandingTheme | null = null

export const getBranding = (): BrandingTheme | null => current

export const loadBranding = async (): Promise<BrandingTheme | null> => {
  try {
    const response = await fetch("/branding/theme.json", {
      cache: "no-cache",
      signal: AbortSignal.timeout(2000),
    })

    if (!response.ok) {
      return null
    }

    const parsed = brandingSchema.safeParse(await response.json())
    current = parsed.success ? parsed.data : null

    return current
  } catch {
    return null
  }
}

export const applyBranding = (theme: BrandingTheme | null): void => {
  if (!theme) {
    return
  }

  const root = document.documentElement

  if (theme.colors) {
    for (const [name, value] of Object.entries(theme.colors)) {
      root.style.setProperty(`--color-${name}`, value)
    }
  }

  theme.answerColors?.forEach((color, index) => {
    root.style.setProperty(`--color-answer-${index + 1}`, color)
  })

  if (theme.font) {
    if (theme.font.url) {
      const link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = theme.font.url
      document.head.appendChild(link)
    }

    root.style.setProperty(
      "--font-display",
      `"${theme.font.family}", sans-serif`,
    )
  }

  if (theme.appName) {
    document.title = theme.appName
  }

  if (theme.favicon) {
    const favicon = document.querySelector<HTMLLinkElement>("link#favicon")

    if (favicon) {
      favicon.href = theme.favicon
    }
  }
}

const THEME_COLORS = ["primary", "secondary", "correct"] as const

/**
 * Applies the colors of a quiz or round on top of the branding. Whatever the
 * theme leaves out goes back to the branding, then to the default look.
 */
export const applyGameTheme = (theme: QuizzTheme | null): void => {
  const { style } = document.documentElement

  const setColor = (name: string, color: string | undefined) => {
    if (color) {
      style.setProperty(`--color-${name}`, color)
    } else {
      style.removeProperty(`--color-${name}`)
    }
  }

  for (const name of THEME_COLORS) {
    setColor(name, theme?.colors?.[name] ?? current?.colors?.[name])
  }

  for (let index = 0; index < MAX_ANSWERS; index += 1) {
    setColor(
      `answer-${index + 1}`,
      theme?.answerColors?.[index] ?? current?.answerColors?.[index],
    )
  }
}

export const imageFallback =
  (fallback: string): ReactEventHandler<HTMLImageElement> =>
  (event) => {
    event.currentTarget.onerror = null
    event.currentTarget.src = fallback
  }
