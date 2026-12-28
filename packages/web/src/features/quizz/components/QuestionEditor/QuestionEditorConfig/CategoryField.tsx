import { Tag } from "lucide-react"
import { useTranslation } from "react-i18next"
import Combobox from "@razzia/web/components/Combobox"
import ConfigField from "@razzia/web/features/quizz/components/QuestionEditor/QuestionEditorConfig/ConfigField"
import { useQuizzEditor } from "@razzia/web/features/quizz/contexts/quizz-editor-context"

const CategoryField = () => {
  const {
    questions,
    currentQuestion,
    currentIndex,
    updateQuestion,
    rounds,
    updateRounds,
  } = useQuizzEditor()
  const { t } = useTranslation()

  const categories = [
    ...new Set(
      questions
        .map((question) => question.category?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]

  const handleChange = (value: string) => {
    const previous = currentQuestion.category?.trim()
    const next = value.trim()
    const isLastOfRound = !questions.some(
      (question, index) =>
        index !== currentIndex && question.category?.trim() === previous,
    )

    updateQuestion(currentIndex, { category: value || undefined })

    // Renaming the last question of a round renames the round: keep its theme.
    if (
      previous &&
      next &&
      previous !== next &&
      isLastOfRound &&
      rounds?.[previous] &&
      !rounds[next]
    ) {
      const { [previous]: theme, ...others } = rounds

      updateRounds({ ...others, [next]: theme })
    }
  }

  return (
    <ConfigField>
      <ConfigField.Label
        icon={<Tag className="size-4" />}
        label={t("quizz:question.config.category")}
      />
      <Combobox
        variant="sm"
        value={currentQuestion.category ?? ""}
        onValueChange={handleChange}
        options={categories}
        placeholder={t("quizz:question.config.categoryPlaceholder")}
        className="w-full"
      />
      <ConfigField.Description>
        {t("quizz:question.config.categoryHint")}
      </ConfigField.Description>
    </ConfigField>
  )
}

export default CategoryField
