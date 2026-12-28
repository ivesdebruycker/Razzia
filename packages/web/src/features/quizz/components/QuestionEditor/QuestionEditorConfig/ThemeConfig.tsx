import { useTranslation } from "react-i18next"
import { QUIZZ_MODES } from "@razzia/common/constants"
import { getBranding } from "@razzia/web/branding"
import ThemeFields from "@razzia/web/features/quizz/components/QuestionEditor/QuestionEditorConfig/ThemeFields"
import { useQuizzEditor } from "@razzia/web/features/quizz/contexts/quizz-editor-context"

// Same values as in index.css.
const DEFAULT_PRIMARY = "#ff9900"
const DEFAULT_ANSWERS = ["#e69f00", "#56b4e9", "#3dbfa0", "#cc79a7"]

// Color inputs only take this notation, branding files may use any other.
const toHex = (color: string | undefined, fallback: string) =>
  color && /^#[0-9a-f]{6}$/iu.test(color) ? color : fallback

const ThemeConfig = () => {
  const {
    currentQuestion,
    gameMode,
    theme,
    rounds,
    updateTheme,
    updateRounds,
  } = useQuizzEditor()
  const { t } = useTranslation()
  const branding = getBranding()
  const round = currentQuestion.category?.trim()

  const site = {
    primary: toHex(branding?.colors?.primary, DEFAULT_PRIMARY),
    answerColors: DEFAULT_ANSWERS.map((color, index) =>
      toHex(branding?.answerColors?.[index], color),
    ),
  }
  const quizz = {
    primary: theme?.colors?.primary ?? site.primary,
    answerColors: site.answerColors.map(
      (color, index) => theme?.answerColors?.[index] ?? color,
    ),
  }

  return (
    <>
      <ThemeFields
        title={t("quizz:theme.quizz")}
        theme={theme}
        inherited={site}
        onChange={updateTheme}
      />
      {gameMode === QUIZZ_MODES.QUIZ && round && (
        <ThemeFields
          title={t("quizz:theme.round", { name: round })}
          theme={rounds?.[round]}
          inherited={quizz}
          onChange={(next) => updateRounds({ ...rounds, [round]: next })}
        />
      )}
      <p className="text-xs text-muted-foreground">{t("quizz:theme.hint")}</p>
    </>
  )
}

export default ThemeConfig
