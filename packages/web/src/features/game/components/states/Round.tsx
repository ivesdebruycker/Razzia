import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import useSound from "use-sound"
import type { CommonStatusDataMap } from "@razzia/common/types/game/status"
import { SFX } from "@razzia/web/features/game/utils/constants"

interface Props {
  data: CommonStatusDataMap["SHOW_ROUND"]
}

const Round = ({
  data: { name, roundNumber, totalRounds, totalQuestions },
}: Props) => {
  const { t } = useTranslation()

  const [sfxShow] = useSound(SFX.SHOW_SOUND, { volume: 0.5 })

  useEffect(() => {
    sfxShow()
  }, [sfxShow])

  return (
    <section className="anim-show relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="rounded-full bg-primary px-6 py-2 text-xl font-bold text-white drop-shadow-lg md:text-3xl">
        {t("game:round.number", { current: roundNumber, total: totalRounds })}
      </p>
      <h2 className="max-w-full rounded-2xl bg-black/50 px-8 py-6 text-4xl font-bold wrap-break-word text-white drop-shadow-lg md:text-6xl lg:text-7xl">
        {name}
      </h2>
      <p className="rounded-full bg-black/50 px-5 py-1.5 text-lg font-semibold text-white md:text-2xl">
        {t("game:round.questions", { value: totalQuestions })}
      </p>
    </section>
  )
}

export default Round
