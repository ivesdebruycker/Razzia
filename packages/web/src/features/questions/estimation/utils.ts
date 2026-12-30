import type {
  EstimationQuestionOptions,
  EstimationUnit,
  QuestionOptions,
} from "@razzia/common/types/game"
import {
  ESTIMATION_INPUT_MODES,
  ESTIMATION_UNITS,
} from "@razzia/common/constants"
import { isEstimationOptions } from "@razzia/common/questions/options"

export const createDefaultEstimationOptions =
  (): EstimationQuestionOptions => ({
    inputMode: ESTIMATION_INPUT_MODES.SLIDER,
    min: 0,
    max: 100,
    step: 1,
    margin: 10,
  })

export const getEstimationOptions = (
  options?: QuestionOptions,
): EstimationQuestionOptions =>
  isEstimationOptions(options) ? options : createDefaultEstimationOptions()

const countDecimals = (value: number) =>
  (String(value).split(".")[1] ?? "").length

export const snapToStep = (
  value: number,
  { min, max, step }: EstimationQuestionOptions,
): number => {
  const decimals = Math.max(countDecimals(min), countDecimals(step))
  const snapped = min + Math.round((value - min) / step) * step

  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals))
}

export const getRangeRatio = (
  value: number,
  { min, max }: EstimationQuestionOptions,
): number => {
  if (max <= min) {
    return 0
  }

  return Math.min(1, Math.max(0, (value - min) / (max - min)))
}

export const toPercent = (ratio: number) => `${ratio * 100}%`

export const formatValue = (value: number): string =>
  value.toLocaleString(undefined, { maximumFractionDigits: 4 })

const MONTHS_PER_YEAR = 12

export const toMonthValue = (year: number, month: number): number =>
  year * MONTHS_PER_YEAR + month

export const fromMonthValue = (value: number) => ({
  year: Math.floor(value / MONTHS_PER_YEAR),
  month: value % MONTHS_PER_YEAR,
})

const toDate = (value: number) => {
  const { year, month } = fromMonthValue(value)
  const date = new Date(0)

  date.setUTCFullYear(year, month, 1)

  return date
}

export const formatMonthName = (month: number): string =>
  toDate(month).toLocaleDateString(undefined, {
    month: "long",
    timeZone: "UTC",
  })

/** Shows a value of a question in its own unit: a number or a month. */
export const formatEstimation = (
  value: number,
  { unit }: Pick<EstimationQuestionOptions, "unit">,
  month: "long" | "short" = "long",
): string =>
  unit === ESTIMATION_UNITS.MONTH
    ? toDate(Math.round(value)).toLocaleDateString(undefined, {
        month,
        year: "numeric",
        timeZone: "UTC",
      })
    : formatValue(value)

const looksLikeYears = ({ min, max }: EstimationQuestionOptions) =>
  Number.isInteger(min) && Number.isInteger(max) && min >= 1000 && max <= 3000

/** Keeps the period when a question about years switches to months, and back. */
export const convertUnit = (
  options: EstimationQuestionOptions,
  solution: number | undefined,
  unit: EstimationUnit,
): { options: EstimationQuestionOptions; solution: number } => {
  if (unit === ESTIMATION_UNITS.NUMBER) {
    const year = (value: number) => fromMonthValue(value).year
    const min = year(options.min)
    const max = Math.max(min + 1, year(options.max))

    return {
      options: {
        ...options,
        unit,
        min,
        max,
        step: 1,
        margin: Math.round(options.margin / MONTHS_PER_YEAR),
      },
      solution: year(solution ?? options.min),
    }
  }

  const thisYear = new Date().getFullYear()
  const years = looksLikeYears(options)
    ? { ...options, solution: Math.round(solution ?? options.min) }
    : { min: thisYear - 10, max: thisYear, margin: 1, solution: thisYear - 5 }

  return {
    options: {
      unit,
      inputMode: ESTIMATION_INPUT_MODES.SLIDER,
      min: toMonthValue(years.min, 0),
      max: toMonthValue(years.max, MONTHS_PER_YEAR - 1),
      step: 1,
      margin: Math.round(years.margin * MONTHS_PER_YEAR),
    },
    solution: toMonthValue(years.solution, 0),
  }
}
