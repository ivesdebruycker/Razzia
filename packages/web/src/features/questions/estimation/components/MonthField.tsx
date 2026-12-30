import clsx from "clsx"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import Input from "@razzia/web/components/Input"
import {
  formatMonthName,
  fromMonthValue,
  toMonthValue,
} from "@razzia/web/features/questions/estimation/utils"

interface Props {
  value: number
  onChange: (_value: number) => void
  onBlur?: () => void
  label: string
  invalid?: boolean
}

const MONTHS = Array.from({ length: 12 }, (_, month) => month)
const MAX_YEAR = 9999

const MonthField = ({ value, onChange, onBlur, label, invalid }: Props) => {
  const { t } = useTranslation()
  const { year, month } = fromMonthValue(value)
  // Only holds what is being typed, so a change from elsewhere always shows.
  const [draft, setDraft] = useState<string | null>(null)

  const handleYear = (raw: string) => {
    const next = Number(raw)

    setDraft(raw)

    if (Number.isInteger(next) && next >= 1 && next <= MAX_YEAR) {
      onChange(toMonthValue(next, month))
    }
  }

  return (
    <div className="flex gap-1">
      <select
        aria-label={`${label}: ${t("quizz:question.config.estimation.month")}`}
        value={month}
        onChange={(e) => onChange(toMonthValue(year, Number(e.target.value)))}
        onBlur={onBlur}
        className="rounded-lg border-2 border-accent bg-white px-1 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
      >
        {MONTHS.map((index) => (
          <option key={index} value={index}>
            {formatMonthName(index)}
          </option>
        ))}
      </select>
      <Input
        variant="sm"
        type="number"
        min={1}
        max={MAX_YEAR}
        step={1}
        aria-label={`${label}: ${t("quizz:question.config.estimation.year")}`}
        aria-invalid={invalid}
        value={draft ?? String(year)}
        onChange={(e) => handleYear(e.target.value)}
        onBlur={() => {
          setDraft(null)
          onBlur?.()
        }}
        className={clsx("w-20 bg-white text-center", {
          "border-red-500": invalid,
        })}
      />
    </div>
  )
}

export default MonthField
