import { describe, expect, it } from "vitest"
import type {
  EstimationQuestionOptions,
  Question,
} from "@razzia/common/types/game"
import {
  ESTIMATION_INPUT_MODES,
  ESTIMATION_UNITS,
  QUESTION_TYPES,
} from "@razzia/common/constants"
import { calculatePercentages } from "@razzia/web/features/game/utils/score"
import {
  convertUnit,
  formatEstimation,
  fromMonthValue,
  getRangeRatio,
  snapToStep,
  toMonthValue,
} from "@razzia/web/features/questions/estimation/utils"
import { isAnswerCorrect } from "@razzia/web/features/questions/utils"

const estimationOptions = (
  overrides: Partial<EstimationQuestionOptions> = {},
): EstimationQuestionOptions => ({
  inputMode: ESTIMATION_INPUT_MODES.SLIDER,
  min: 0,
  max: 100,
  step: 1,
  margin: 10,
  ...overrides,
})

const question = (overrides: Partial<Question> = {}): Question => ({
  type: QUESTION_TYPES.MULTI,
  question: "Question ?",
  answers: ["A", "B", "C"],
  solutions: [0, 1],
  cooldown: 5,
  time: 10,
  ...overrides,
})

describe("isAnswerCorrect", () => {
  it("accepts any right choice", () => {
    expect(isAnswerCorrect(question(), [1, 2])).toBe(true)
    expect(isAnswerCorrect(question(), [2])).toBe(false)
  })

  it("is false without an answer or a solution", () => {
    expect(isAnswerCorrect(question(), null)).toBe(false)
    expect(isAnswerCorrect(question({ solutions: undefined }), [0])).toBe(false)
  })

  it("accepts estimations within the margin", () => {
    const estimation = question({
      type: QUESTION_TYPES.ESTIMATION,
      solutions: [50],
      options: estimationOptions(),
    })

    expect(isAnswerCorrect(estimation, [60])).toBe(true)
    expect(isAnswerCorrect(estimation, [61])).toBe(false)
  })
})

describe("snapToStep", () => {
  it("snaps to the closest step from the minimum", () => {
    expect(snapToStep(12, estimationOptions({ min: 1, step: 5 }))).toBe(11)
  })

  it("keeps the value within the range", () => {
    expect(snapToStep(150, estimationOptions())).toBe(100)
    expect(snapToStep(-5, estimationOptions())).toBe(0)
  })

  it("avoids floating point noise with decimal steps", () => {
    expect(snapToStep(0.3, estimationOptions({ step: 0.1 }))).toBe(0.3)
  })
})

describe("getRangeRatio", () => {
  it("places the value on the range", () => {
    expect(getRangeRatio(25, estimationOptions())).toBe(0.25)
    expect(getRangeRatio(200, estimationOptions())).toBe(1)
  })

  it("handles an empty range", () => {
    expect(getRangeRatio(5, estimationOptions({ min: 10, max: 10 }))).toBe(0)
  })
})

describe("calculatePercentages", () => {
  it("converts answer counts to rounded percentages", () => {
    expect(calculatePercentages({ 0: 1, 1: 2 })).toEqual({
      0: "33%",
      1: "67%",
    })
    expect(calculatePercentages({})).toEqual({})
  })
})

describe("months", () => {
  const month = { unit: ESTIMATION_UNITS.MONTH }

  it("converts to a value and back", () => {
    for (const [year, index] of [
      [1989, 10],
      [2000, 0],
      [2015, 11],
      [33, 3],
    ]) {
      expect(fromMonthValue(toMonthValue(year, index))).toEqual({
        year,
        month: index,
      })
    }

    expect(toMonthValue(1990, 0) - toMonthValue(1989, 11)).toBe(1)
  })

  it("shows months as dates and numbers as before", () => {
    const text = formatEstimation(toMonthValue(1989, 10), month)

    expect(text).toContain("1989")
    expect(text).toContain(
      new Date(1989, 10, 1).toLocaleDateString(undefined, { month: "long" }),
    )
    expect(formatEstimation(42, {})).toBe("42")
  })

  it("keeps the period when years become months, and back", () => {
    const years = estimationOptions({ min: 1990, max: 2025, margin: 1 })
    const months = convertUnit(years, 2008, ESTIMATION_UNITS.MONTH)

    expect(months).toEqual({
      options: {
        unit: ESTIMATION_UNITS.MONTH,
        inputMode: ESTIMATION_INPUT_MODES.SLIDER,
        min: toMonthValue(1990, 0),
        max: toMonthValue(2025, 11),
        step: 1,
        margin: 12,
      },
      solution: toMonthValue(2008, 0),
    })

    const back = convertUnit(
      months.options,
      months.solution,
      ESTIMATION_UNITS.NUMBER,
    )

    expect(back.options).toMatchObject({ min: 1990, max: 2025, margin: 1 })
    expect(back.solution).toBe(2008)
  })

  it("starts from recent years when the bounds are no years", () => {
    const { options, solution } = convertUnit(
      estimationOptions(),
      50,
      ESTIMATION_UNITS.MONTH,
    )

    expect(options.min).toBeLessThan(solution)
    expect(solution).toBeLessThan(options.max)
    expect(fromMonthValue(options.max).year).toBe(new Date().getFullYear())
  })
})
