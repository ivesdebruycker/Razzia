import { Image, Library, Palette, RotateCcw } from "lucide-react"
import { useId, useState } from "react"
import { useTranslation } from "react-i18next"
import type { QuizzTheme } from "@razzia/common/types/game"
import { MAX_ANSWERS } from "@razzia/common/constants"
import Input from "@razzia/web/components/Input"
import MediaLibrary from "@razzia/web/features/quizz/components/QuestionEditor/MediaLibrary"
import ConfigField from "@razzia/web/features/quizz/components/QuestionEditor/QuestionEditorConfig/ConfigField"
import ConfigSection from "@razzia/web/features/quizz/components/QuestionEditor/QuestionEditorConfig/ConfigSection"

interface Props {
  title: string
  theme: QuizzTheme | undefined
  /** What applies where this theme sets nothing. */
  inherited: Required<Pick<QuizzTheme, "answerColors">> & { primary: string }
  onChange: (_theme: QuizzTheme) => void
}

const COLOR_CLASS =
  "h-8 w-full min-w-0 cursor-pointer rounded-md border border-accent bg-background p-0.5"

const ThemeFields = ({ title, theme = {}, inherited, onChange }: Props) => {
  const [isLibraryOpen, setIsLibraryOpen] = useState(false)
  const id = useId()
  const { t } = useTranslation()
  const { background, colors, answerColors } = theme
  const answers = Array.from(
    { length: MAX_ANSWERS },
    (_, index) => answerColors?.[index] ?? inherited.answerColors[index],
  )

  const reset = (label: string, isSet: boolean, updates: QuizzTheme) =>
    isSet && (
      <button
        type="button"
        aria-label={`${t("quizz:theme.reset")}: ${label}`}
        title={t("quizz:theme.reset")}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted"
        onClick={() => onChange({ ...theme, ...updates })}
      >
        <RotateCcw className="size-4" />
      </button>
    )

  return (
    <ConfigSection title={title}>
      <ConfigField>
        <ConfigField.Label
          icon={<Image className="size-4" />}
          label={t("quizz:theme.background")}
          action={reset(t("quizz:theme.background"), Boolean(background), {
            background: undefined,
          })}
        />
        <div className="flex gap-2">
          <Input
            variant="sm"
            className="min-w-0 flex-1"
            aria-label={`${title}: ${t("quizz:theme.background")}`}
            value={background ?? ""}
            onChange={(e) =>
              onChange({ ...theme, background: e.target.value || undefined })
            }
            placeholder={t("quizz:theme.inherited")}
          />
          <button
            type="button"
            aria-label={t("quizz:media.library")}
            title={t("quizz:media.library")}
            className="rounded-lg bg-primary px-3 text-white"
            onClick={() => setIsLibraryOpen(true)}
          >
            <Library className="size-4" />
          </button>
        </div>
        <MediaLibrary
          open={isLibraryOpen}
          onOpenChange={setIsLibraryOpen}
          onSelectImage={(url) => onChange({ ...theme, background: url })}
        />
      </ConfigField>

      <ConfigField>
        <ConfigField.Label
          icon={<Palette className="size-4" />}
          label={t("quizz:theme.primary")}
          action={reset(t("quizz:theme.primary"), Boolean(colors?.primary), {
            colors: { ...colors, primary: undefined },
          })}
        />
        <input
          type="color"
          className={COLOR_CLASS}
          aria-label={`${title}: ${t("quizz:theme.primary")}`}
          value={colors?.primary ?? inherited.primary}
          onChange={(e) =>
            onChange({
              ...theme,
              colors: { ...colors, primary: e.target.value },
            })
          }
        />
      </ConfigField>

      <ConfigField>
        <ConfigField.Label
          icon={<Palette className="size-4" />}
          label={t("quizz:theme.answers")}
          action={reset(t("quizz:theme.answers"), Boolean(answerColors), {
            answerColors: undefined,
          })}
        />
        <div className="grid grid-cols-4 gap-2">
          {answers.map((color, index) => (
            <input
              key={`${id}-${index}`}
              type="color"
              className={COLOR_CLASS}
              aria-label={`${title}: ${t("quizz:theme.answers")} ${index + 1}`}
              value={color}
              onChange={(e) =>
                onChange({
                  ...theme,
                  answerColors: answers.map((answer, position) =>
                    position === index ? e.target.value : answer,
                  ),
                })
              }
            />
          ))}
        </div>
      </ConfigField>
    </ConfigSection>
  )
}

export default ThemeFields
