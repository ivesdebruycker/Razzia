import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useBlocker, useNavigate } from "@tanstack/react-router"
import clsx from "clsx"
import { Controller, useFormContext } from "react-hook-form"
import toast from "react-hot-toast"
import { useTranslation } from "react-i18next"
import type { QuizzValidated } from "@razzia/common/validators/quizz"
import { QUIZZ_MODES } from "@razzia/common/constants"
import AlertDialog from "@razzia/web/components/AlertDialog"
import Button from "@razzia/web/components/Button"
import FieldError from "@razzia/web/components/forms/FieldError"
import Input from "@razzia/web/components/Input"
import ToggleGroup from "@razzia/web/components/ToggleGroup"
import {
  createQuizz,
  quizzKeys,
  updateQuizz,
} from "@razzia/web/features/manager/queries"
import {
  useQuizzEditor,
  type QuizzFormValues,
} from "@razzia/web/features/quizz/contexts/quizz-editor-context"
import { ApiError } from "@razzia/web/lib/api"

const QUIZZ_MODE_LIST = Object.values(QUIZZ_MODES)

const QuizzEditorHeader = () => {
  const { quizzId, setCurrentIndex } = useQuizzEditor()
  const { handleSubmit, control, getValues, reset, formState } = useFormContext<
    QuizzFormValues,
    unknown,
    QuizzValidated
  >()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { isDirty } = formState

  const blocker = useBlocker({
    shouldBlockFn: () => isDirty,
    enableBeforeUnload: () => isDirty,
    withResolver: true,
  })

  const handleExit = () => {
    navigate({ to: "/manager/config" })
  }

  const onError = (error: Error) => {
    toast.error(
      t(error instanceof ApiError ? error.key : "errors:quizz.failedToSave"),
    )
  }

  const onSaved = (messageKey: string) => {
    // The saved values become the reference for what counts as unsaved.
    reset(getValues(), { keepValues: true })
    queryClient.invalidateQueries({ queryKey: quizzKeys.all })
    toast.success(t(messageKey))
  }

  const { mutate: create, isPending: isCreating } = useMutation({
    mutationFn: createQuizz,
    onSuccess: ({ id }) => {
      onSaved("quizz:quizzSaved")
      // From now on, saving updates this quizz instead of creating another one.
      navigate({
        to: "/manager/quizz/$quizzId",
        params: { quizzId: id },
        replace: true,
        ignoreBlocker: true,
      })
    },
    onError,
  })

  const { mutate: update, isPending: isUpdating } = useMutation({
    mutationFn: updateQuizz,
    onSuccess: () => onSaved("quizz:quizzUpdated"),
    onError,
  })

  const handleSave = handleSubmit(
    (values) => {
      if (quizzId) {
        update({ id: quizzId, json: values })

        return
      }

      create(values)
    },
    (invalid) => {
      if (invalid.theme || invalid.rounds) {
        toast.error(t("errors:quizz.invalidMediaUrl"))
      }

      if (!Array.isArray(invalid.questions)) {
        return
      }

      const index = invalid.questions.findIndex(Boolean)

      if (index >= 0) {
        toast.error(t("quizz:questionHasErrors"))
        setCurrentIndex(index)
      }
    },
  )

  return (
    <header className="z-20 flex h-14 items-center justify-between gap-4 bg-background px-4 shadow-sm">
      <div className="flex items-center gap-4">
        <Controller
          control={control}
          name="subject"
          render={({ field, fieldState }) => (
            <div className="flex items-center gap-6">
              <Input
                {...field}
                variant="sm"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? `${field.name}-error` : undefined
                }
                className={clsx(
                  "w-64",
                  fieldState.invalid && "ring-2 ring-red-500",
                )}
                placeholder={t("quizz:titleQuizzPlaceholder")}
              />
              <FieldError
                id={`${field.name}-error`}
                errors={[fieldState.error]}
              />
            </div>
          )}
        />

        <Controller
          control={control}
          name="gameMode"
          render={({ field }) => (
            <ToggleGroup
              value={field.value}
              onChange={field.onChange}
              items={QUIZZ_MODE_LIST.map((gameMode) => ({
                value: gameMode,
                label: t(`quizz:gameMode.${gameMode}`),
              }))}
            />
          )}
        />
      </div>

      <div className="flex gap-2">
        <Button
          className="text-md bg-accent px-4 py-2 font-semibold text-accent-foreground"
          onClick={handleExit}
        >
          {t("common:exit")}
        </Button>
        <Button
          className="text-md bg-primary px-4 py-2"
          onClick={handleSave}
          disabled={isCreating || isUpdating}
        >
          {t("common:save")}
        </Button>
      </div>

      <AlertDialog
        open={blocker.status === "blocked"}
        onCancel={() => blocker.reset?.()}
        title={t("quizz:unsaved.title")}
        description={t("quizz:unsaved.description")}
        confirmLabel={t("quizz:unsaved.leave")}
        onConfirm={() => blocker.proceed?.()}
      />
    </header>
  )
}

export default QuizzEditorHeader
