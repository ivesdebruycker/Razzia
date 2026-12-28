import type { SyntheticEvent } from "react"
import defaultBackground from "@razzia/web/assets/background.png"
import { getBranding } from "@razzia/web/branding"

interface Props {
  background?: string
}

const GameBackground = ({ background }: Props) => {
  const candidates = [
    background?.trim(),
    getBranding()?.background,
    defaultBackground,
  ].filter((url): url is string => Boolean(url))

  const handleError = ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
    const failed = candidates.indexOf(currentTarget.getAttribute("src") ?? "")
    const next = candidates
      .slice(failed + 1)
      .find((url) => url !== candidates[failed])

    if (failed >= 0 && next) {
      currentTarget.src = next
    }
  }

  return (
    <div className="fixed top-0 left-0 h-full w-full">
      <img
        className="pointer-events-none h-full w-full object-cover select-none"
        src={candidates[0]}
        onError={handleError}
        alt="background"
      />
    </div>
  )
}

export default GameBackground
