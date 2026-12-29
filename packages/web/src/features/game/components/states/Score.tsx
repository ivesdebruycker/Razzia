import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import useSound from "use-sound"
import type { CommonStatusDataMap } from "@razzia/common/types/game/status"
import { usePlayerStore } from "@razzia/web/features/game/stores/player"
import { SFX } from "@razzia/web/features/game/utils/constants"

interface Props {
  data: CommonStatusDataMap["SHOW_SCORE"]
}

const Score = ({ data: { points, myPoints, rank, aheadOfMe } }: Props) => {
  const { updatePlayer } = usePlayerStore()
  const { t } = useTranslation()
  const [sfxResults] = useSound(SFX.RESULTS_SOUND, { volume: 0.2 })

  useEffect(() => {
    updatePlayer(({ player }) => ({ player: { ...player, points: myPoints } }))
  }, [myPoints, updatePlayer])

  useEffect(() => {
    sfxResults()
  }, [sfxResults])

  return (
    <section className="anim-show relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h2 className="text-4xl font-bold text-white drop-shadow-lg">
        {t("game:rank", { count: rank, ordinal: true })}
      </h2>
      <p className="rounded-lg bg-black/40 px-6 py-3 text-5xl font-bold text-white drop-shadow-lg">
        {myPoints}
      </p>
      <p className="text-xl font-bold text-white drop-shadow-lg">
        {t("game:scoreGain", { value: `${points < 0 ? "" : "+"}${points}` })}
      </p>
      {aheadOfMe && (
        <p className="text-xl font-bold text-white drop-shadow-lg">
          {t("game:scoreBehind", { name: aheadOfMe })}
        </p>
      )}
    </section>
  )
}

export default Score
