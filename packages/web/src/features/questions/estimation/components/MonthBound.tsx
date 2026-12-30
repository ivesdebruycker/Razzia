import { useController } from "react-hook-form"
import FieldError from "@razzia/web/components/forms/FieldError"
import MonthField from "@razzia/web/features/questions/estimation/components/MonthField"
import {
  useQuizzEditor,
  type QuizzFormValues,
} from "@razzia/web/features/quizz/contexts/quizz-editor-context"

interface Props {
  name: "options.min" | "options.max"
  label: string
}

const MonthBound = ({ name, label }: Props) => {
  const { questionPath } = useQuizzEditor()
  const { field, fieldState } = useController<QuizzFormValues>({
    name: questionPath(name),
  })

  return (
    <>
      <MonthField
        label={label}
        value={Number(field.value)}
        onChange={field.onChange}
        onBlur={field.onBlur}
        invalid={fieldState.invalid}
      />
      <FieldError id={`${field.name}-error`} errors={[fieldState.error]} />
    </>
  )
}

export default MonthBound
