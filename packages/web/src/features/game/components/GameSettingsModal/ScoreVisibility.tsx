import { Controller, useFormContext } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { GameSettings } from "@razzia/common/types/game"
import { SCORE_VISIBILITY } from "@razzia/common/constants"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@razzia/web/components/Select"
import SettingRow from "@razzia/web/features/game/components/GameSettingsModal/SettingRow"

const ScoreVisibility = () => {
  const { control } = useFormContext<GameSettings>()
  const { t } = useTranslation()

  return (
    <Controller
      control={control}
      name="scoreVisibility"
      render={({ field }) => (
        <SettingRow
          label="game:settings.scoreVisibility.label"
          hint="game:settings.scoreVisibility.hint"
        >
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger
              aria-label={t("game:settings.scoreVisibility.label")}
              className="w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(SCORE_VISIBILITY).map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`game:settings.scoreVisibility.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
      )}
    />
  )
}

export default ScoreVisibility
