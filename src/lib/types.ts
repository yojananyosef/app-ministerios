export type Role = "admin" | "leader" | "member";

export type DimensionKey =
  | "ministerio"
  | "mision"
  | "gestion"
  | "espiritualidad";

export type LikertOption =
  | "Nunca"
  | "Raramente"
  | "A veces"
  | "Con frecuencia"
  | "Siempre";

export type Ministry = {
  id: string;
  name: string;
  username: string;
  sharedPassword: string;
  leaderPin: string;
  leaderDetailedEnabled: boolean;
};

export type UserSession = {
  ministryId: string;
  ministryName: string;
  role: Role;
  displayName: string;
};

export type DemographicQuestion = {
  id: string;
  label: string;
  options: string[];
};

export type SurveyQuestion = {
  id: string;
  dimension: DimensionKey;
  orderInDimension: number;
  text: string;
  reverseScored: boolean;
};

export type SurveyAnswers = Record<string, LikertOption>;

export type DimensionResultLevel =
  | "Nivel bajo"
  | "Nivel medio-bajo"
  | "Nivel adecuado"
  | "Nivel alto";

export type DimensionResult = {
  dimension: DimensionKey;
  score: number;
  maxScore: number;
  level: DimensionResultLevel;
  message: string;
};

export type SurveyResult = {
  dimensions: DimensionResult[];
  totalScore: number;
  totalMax: number;
};