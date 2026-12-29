import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import useSound from "use-sound"
import type { CommonStatusDataMap } from "@razzia/common/types/game/status"
import CricleCheck from "@razzia/web/features/game/components/icons/CricleCheck"
import CricleXmark from "@razzia/web/features/game/components/icons/CricleXmark"
import { usePlayerStore } from "@razzia/web/features/game/stores/player"
import { SFX } from "@razzia/web/features/game/utils/constants"

interface Props {
  data: CommonStatusDataMap["SHOW_RESULT"]
}

const Result = ({ data: { correct, message, score } }: Props) => {
  const { updatePlayer } = usePlayerStore()
  const { t } = useTranslation()

  const [sfxResults] = useSound(SFX.RESULTS_SOUND, {
    volume: 0.2,
  })

  useEffect(() => {
    if (score) {
      updatePlayer(({ player }) => ({
        player: { ...player, points: score.myPoints },
      }))
    }

    sfxResults()
    // oxlint-disable-next-line
  }, [sfxResults])

  return (
    <section className="anim-show relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center">
      {correct ? (
        <CricleCheck className="aspect-square max-h-60 w-full" />
      ) : (
        <CricleXmark className="aspect-square max-h-60 w-full" />
      )}
      <h2 className="mt-1 text-4xl font-bold text-white drop-shadow-lg">
        {t(message)}
      </h2>
      {score && (
        <p className="mt-1 text-xl font-bold text-white drop-shadow-lg">
          {t("game:resultTop")}
          {t("game:rank", { count: score.rank, ordinal: true })}
          {score.aheadOfMe ? `${t("game:resultBehind")}${score.aheadOfMe}` : ""}
        </p>
      )}
      {score && correct && (
        <span className="mt-2 rounded-lg bg-black/40 px-4 py-2 text-2xl font-bold text-white drop-shadow-lg">
          +{score.points}
        </span>
      )}
    </section>
  )
}

export default Result
