import { SURVEY_QUESTIONS } from "@/lib/survey-data";
import type {
  DimensionKey,
  DimensionResult,
  DimensionResultLevel,
  LikertOption,
  SurveyAnswers,
  SurveyResult,
} from "@/lib/types";

const LIKERT_POINTS: Record<LikertOption, number> = {
  Nunca: 0,
  Raramente: 1,
  "A veces": 2,
  "Con frecuencia": 3,
  Siempre: 4,
};

const DIMENSION_ORDER: DimensionKey[] = [
  "ministerio",
  "mision",
  "gestion",
  "espiritualidad",
];

const DIMENSION_LABELS: Record<DimensionKey, string> = {
  ministerio: "Ministerio",
  mision: "Mision",
  gestion: "Gestion",
  espiritualidad: "Espiritualidad",
};

export type ScoreRange = {
  min: number;
  max: number;
  level: DimensionResultLevel;
};

export const DEFAULT_DIMENSION_RANGES: ScoreRange[] = [
  { min: 0, max: 6, level: "Nivel bajo" },
  { min: 7, max: 12, level: "Nivel medio-bajo" },
  { min: 13, max: 18, level: "Nivel adecuado" },
  { min: 19, max: 24, level: "Nivel alto" },
];

const FEEDBACK_BY_LEVEL: Record<DimensionResultLevel, string> = {
  "Nivel bajo":
    "Hay una oportunidad valiosa de fortalecimiento. Cada paso cuenta y puede transformar esta dimension.",
  "Nivel medio-bajo":
    "Se observa avance real. Con ajustes concretos y constancia, esta dimension puede crecer con rapidez.",
  "Nivel adecuado":
    "La base es saludable y funcional. Mantener la disciplina actual ayudara a consolidar resultados.",
  "Nivel alto":
    "Fortaleza consolidada. Esta dimension puede inspirar y acompañar a otras areas del ministerio.",
};

export function getFeedbackByLevel(level: DimensionResultLevel): string {
  return FEEDBACK_BY_LEVEL[level];
}

export function scoreLikert(answer: LikertOption, reverseScored: boolean): number {
  const base = LIKERT_POINTS[answer];
  return reverseScored ? 4 - base : base;
}

export function getDimensionLabel(dimension: DimensionKey): string {
  return DIMENSION_LABELS[dimension];
}

function resolveLevel(score: number, ranges: ScoreRange[]): DimensionResultLevel {
  const found = ranges.find((range) => score >= range.min && score <= range.max);
  return found?.level ?? "Nivel medio-bajo";
}

export function getLevelFromScore(
  score: number,
  ranges: ScoreRange[] = DEFAULT_DIMENSION_RANGES,
): DimensionResultLevel {
  return resolveLevel(score, ranges);
}

export function buildSurveyResultFromDimensionScores(
  scores: Partial<Record<DimensionKey, number>>,
  ranges: ScoreRange[] = DEFAULT_DIMENSION_RANGES,
): SurveyResult {
  const dimensions: DimensionResult[] = DIMENSION_ORDER.map((dimension) => {
    const score = scores[dimension] ?? 0;
    const level = getLevelFromScore(score, ranges);
    return {
      dimension,
      score,
      maxScore: 24,
      level,
      message: getFeedbackByLevel(level),
    };
  });

  const totalScore = dimensions.reduce((sum, item) => sum + item.score, 0);
  return {
    dimensions,
    totalScore,
    totalMax: 96,
  };
}

export function compareSurveyResults(current: SurveyResult, baseline: SurveyResult): {
  totalDelta: number;
  dimensionDelta: Record<DimensionKey, number>;
} {
  const dimensionDelta = current.dimensions.reduce(
    (acc, dimension) => {
      const previous = baseline.dimensions.find((d) => d.dimension === dimension.dimension);
      acc[dimension.dimension] = dimension.score - (previous?.score ?? 0);
      return acc;
    },
    {
      ministerio: 0,
      mision: 0,
      gestion: 0,
      espiritualidad: 0,
    } as Record<DimensionKey, number>,
  );

  return {
    totalDelta: current.totalScore - baseline.totalScore,
    dimensionDelta,
  };
}

export function calculateSurveyResult(
  answers: SurveyAnswers,
  ranges: ScoreRange[] = DEFAULT_DIMENSION_RANGES,
): SurveyResult {
  const results: DimensionResult[] = DIMENSION_ORDER.map((dimension) => {
    const questions = SURVEY_QUESTIONS.filter((q) => q.dimension === dimension);
    const score = questions.reduce((acc, question) => {
      const answer = answers[question.id];
      if (!answer) {
        return acc;
      }

      return acc + scoreLikert(answer, question.reverseScored);
    }, 0);

    const level = resolveLevel(score, ranges);
    return {
      dimension,
      score,
      maxScore: 24,
      level,
      message: FEEDBACK_BY_LEVEL[level],
    };
  });

  const totalScore = results.reduce((sum, item) => sum + item.score, 0);
  return {
    dimensions: results,
    totalScore,
    totalMax: 96,
  };
}