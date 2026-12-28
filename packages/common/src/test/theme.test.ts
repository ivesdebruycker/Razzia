import { describe, expect, it } from "vitest"
import { resolveTheme } from "@razzia/common/theme"

const quizz = {
  theme: {
    background: "/media/quizz.jpg",
    colors: { primary: "#111111", correct: "#222222" },
  },
  rounds: {
    Art: { background: "/media/art.jpg" },
    Music: { colors: { primary: "#333333" }, answerColors: ["#444444"] },
  },
}

describe("resolveTheme", () => {
  it("uses the quiz theme outside of the rounds", () => {
    for (const category of [undefined, "", "Unknown", "constructor"]) {
      expect(resolveTheme(quizz, category)).toEqual({
        ...quizz.theme,
        answerColors: undefined,
      })
    }
  })

  it("completes a round with the quiz theme, setting by setting", () => {
    expect(resolveTheme(quizz, " Art ")).toMatchObject({
      background: "/media/art.jpg",
      colors: { primary: "#111111", correct: "#222222" },
    })
    expect(resolveTheme(quizz, "Music")).toEqual({
      background: "/media/quizz.jpg",
      colors: { primary: "#333333", correct: "#222222" },
      answerColors: ["#444444"],
    })
  })

  it("sets nothing for a quiz without themes", () => {
    expect(resolveTheme({}, "Art")).toEqual({
      background: undefined,
      colors: {},
      answerColors: undefined,
    })
  })
})
