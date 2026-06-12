"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { calculateSurveyResult } from "@/lib/scoring";
import { getDimensionLabel } from "@/lib/scoring";
import {
  DEMOGRAPHIC_QUESTIONS,
  FE_STUDY_QUESTIONS,
  SURVEY_QUESTIONS,
} from "@/lib/survey-data";
import { setSession, saveSubmission } from "@/lib/storage";
import { useServerSession } from "@/lib/use-server-session";
import type { DimensionKey, LikertOption, SurveyAnswers } from "@/lib/types";

const LIKERT_OPTIONS: LikertOption[] = [
  "Nunca",
  "Raramente",
  "A veces",
  "Con frecuencia",
  "Siempre",
];

type IntroStep = {
  type: "intro";
  text: string;
};

type FeStudyStep = {
  type: "fe";
  id: string;
  label: string;
  options: string[];
};

type DemographicStep = {
  type: "demographic";
  id: string;
  label: string;
  options: string[];
};

type QuestionStep = {
  type: "question";
  id: string;
  text: string;
  orderInDimension: number;
  dimension: DimensionKey;
};

type StepItem = IntroStep | FeStudyStep | DemographicStep | QuestionStep;

export default function EncuestaPage() {
  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [feStudyAnswers, setFeStudyAnswers] = useState<Record<string, string>>({});
  const [demographics, setDemographics] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const questionTitleRef = useRef<HTMLHeadingElement>(null);

  // Focus the question header when the step changes to assist screen readers
  useEffect(() => {
    if (currentStep > 0 && questionTitleRef.current) {
      questionTitleRef.current.focus();
    }
  }, [currentStep]);

  const steps = useMemo<StepItem[]>(() => {
    const introStep: StepItem = {
      type: "intro",
      text: "Antes de responder la encuesta, tómate un momento para reconocer el valor de este proceso. Tu participación ayuda a identificar fortalezas y oportunidades en el ministerio, y aporta una base de confianza para el crecimiento colectivo.",
    };

    const feStudySteps: StepItem[] = FE_STUDY_QUESTIONS.map((item) => ({
      type: "fe",
      id: item.id,
      label: item.label,
      options: item.options,
    }));

    const demographicSteps: StepItem[] = DEMOGRAPHIC_QUESTIONS.map((item) => ({
      type: "demographic",
      id: item.id,
      label: item.label,
      options: item.options,
    }));

    const questionSteps: StepItem[] = SURVEY_QUESTIONS.map((item) => ({
      type: "question",
      id: item.id,
      text: item.text,
      orderInDimension: item.orderInDimension,
      dimension: item.dimension,
    }));

    return [introStep, ...feStudySteps, ...demographicSteps, ...questionSteps];
  }, []);

  const totalStepsWithIntro = steps.length;
  const totalSteps =
    FE_STUDY_QUESTIONS.length +
    DEMOGRAPHIC_QUESTIONS.length +
    SURVEY_QUESTIONS.length;
  const activeStep = steps[currentStep];
  const totalAnswered = Object.keys(answers).length;

  const sectionCounter = useMemo(() => {
    if (currentStep === 0 || !activeStep) return null;

    if (activeStep.type === "fe") {
      return {
        shortLabel: "FE",
        current: currentStep,
        total: FE_STUDY_QUESTIONS.length,
      };
    }

    if (activeStep.type === "demographic") {
      return {
        shortLabel: "DEMO",
        current: currentStep - FE_STUDY_QUESTIONS.length,
        total: DEMOGRAPHIC_QUESTIONS.length,
      };
    }

    return {
      shortLabel: "INSTR",
      current:
        currentStep - FE_STUDY_QUESTIONS.length - DEMOGRAPHIC_QUESTIONS.length,
      total: SURVEY_QUESTIONS.length,
    };
  }, [activeStep, currentStep]);

  const completedSteps = useMemo(() => {
    return steps.reduce((sum, step) => {
      if (step.type === "fe") {
        return feStudyAnswers[step.id] ? sum + 1 : sum;
      }

      if (step.type === "demographic") {
        return demographics[step.id] ? sum + 1 : sum;
      }

      if (step.type === "question") {
        return answers[step.id] ? sum + 1 : sum;
      }

      return sum;
    }, 0);
  }, [answers, demographics, feStudyAnswers, steps]);

  const progressPercent = Math.round((completedSteps / totalSteps) * 100);

  const phaseLabel = useMemo(() => {
    if (currentStep === 0) return "Introducción";
    if (currentStep <= FE_STUDY_QUESTIONS.length) return "Estudio FE";
    if (currentStep <= FE_STUDY_QUESTIONS.length + DEMOGRAPHIC_QUESTIONS.length) {
      return "Contexto Personal";
    }

    const answeredQuestions = Math.max(
      0,
      currentStep - FE_STUDY_QUESTIONS.length - DEMOGRAPHIC_QUESTIONS.length,
    );
    const percent = Math.round((answeredQuestions / SURVEY_QUESTIONS.length) * 100);

    if (percent < 35) return "Despegue";
    if (percent < 70) return "Ritmo Sostenido";
    return "Tramo Final";
  }, [currentStep]);

  const encouragement = useMemo(() => {
    if (progressPercent < 25)
      return "Excelente inicio. Tu voz aporta mucho valor.";
    if (progressPercent < 60)
      return "Vas muy bien. Cada respuesta fortalece el diagnostico.";
    if (progressPercent < 90) return "Gran avance. Ya estas cerca del cierre.";
    return "Últimos pasos. Gracias por completar este proceso con dedicación.";
  }, [progressPercent]);

  useEffect(() => {
    if (isLoading) return;
    if (!session) {
      router.replace("/acceso");
      return;
    }

    setSession(session);
  }, [isLoading, router, session]);

  const canAdvanceCurrentStep = () => {
    if (!activeStep) return false;

    if (activeStep.type === "intro") return true;
    if (activeStep.type === "fe") {
      return Boolean(feStudyAnswers[activeStep.id]);
    }
    if (activeStep.type === "demographic") {
      return Boolean(demographics[activeStep.id]);
    }

    return Boolean(answers[activeStep.id]);
  };

  const handleNextStep = () => {
    setError("");
    if (!canAdvanceCurrentStep()) {
      setError("Selecciona una respuesta para continuar.");
      return;
    }

    if (currentStep >= totalStepsWithIntro - 1) return;
    setCurrentStep((prev) => Math.min(prev + 1, totalStepsWithIntro - 1));
  };

  const handlePreviousStep = () => {
    setError("");
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!session) {
      router.push("/acceso");
      return;
    }

    const missingFeStudy = FE_STUDY_QUESTIONS.some((q) => !feStudyAnswers[q.id]);
    if (missingFeStudy) {
      setError("Completa las 5 preguntas del Estudio de FE antes de enviar.");
      return;
    }

    const missingDemographics = DEMOGRAPHIC_QUESTIONS.some(
      (q) => !demographics[q.id],
    );
    if (missingDemographics) {
      setError("Completa las 5 preguntas demográficas antes de enviar.");
      return;
    }

    if (totalAnswered !== SURVEY_QUESTIONS.length) {
      setError(
        "Debes responder las 24 preguntas para obtener un resultado válido.",
      );
      return;
    }

    if (!canAdvanceCurrentStep()) {
      setError("Completa la pregunta actual antes de enviar.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const demographicsPayload = {
      ...demographics,
      ...Object.fromEntries(
        FE_STUDY_QUESTIONS.map((question) => [
          question.id,
          feStudyAnswers[question.id] ?? "",
        ]),
      ),
    };

    let apiResult: {
      ok: boolean;
      persisted?: boolean;
      result?: {
        dimensions: {
          dimension: "ministerio" | "mision" | "gestion" | "espiritualidad";
          score: number;
          maxScore: number;
          level:
            | "Nivel bajo"
            | "Nivel medio-bajo"
            | "Nivel adecuado"
            | "Nivel alto";
          message: string;
        }[];
        totalScore: number;
        totalMax: number;
      };
      message?: string;
    };
    let syncStatus: "synced" | "pending" = "synced";

    try {
      const response = await fetch("/api/survey/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          demographics: demographicsPayload,
          answers,
        }),
      });

      apiResult = await response.json();
      if (!response.ok || !apiResult.ok || !apiResult.result) {
        throw new Error(apiResult.message ?? "Error al procesar resultados");
      }

      if (apiResult.persisted === false) {
        syncStatus = "pending";
      }
    } catch (submitError) {
      apiResult = {
        ok: true,
        persisted: false,
        result: calculateSurveyResult(answers),
        message:
          submitError instanceof Error
            ? `${submitError.message}. Se guardo en modo offline y se sincronizara luego.`
            : "Guardado en modo offline.",
      };
      syncStatus = "pending";
    }

    if (!apiResult.result) {
      setIsSubmitting(false);
      setError("No fue posible generar un resultado valido.");
      return;
    }

    saveSubmission({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ministryId: session.ministryId,
      ministryName: session.ministryName,
      role: session.role,
      participant: session.displayName,
      demographics: demographicsPayload,
      answers,
      result: apiResult.result,
      syncStatus,
    });

    setIsSubmitting(false);
    if (apiResult.message && syncStatus === "pending") {
      setError(apiResult.message);
    }
    router.push("/resultado");
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="relative rounded-3xl border border-border bg-card p-5 shadow-xl shadow-primary/10 sm:p-7">
          {/* Announcer for screen readers */}
          <div className="sr-only" aria-live="polite">
            {activeStep ? (
              activeStep.type === "intro" ? (
                "Introducción a la encuesta cargada."
              ) : activeStep.type === "question" ? (
                `Pregunta de la dimensión ${getDimensionLabel(activeStep.dimension)}. ${activeStep.text}`
              ) : (
                `Pregunta de contexto. ${activeStep.label}`
              )
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
                {phaseLabel}
              </p>
              <h1 className="text-2xl font-black text-foreground sm:text-3xl">
                Ruta de Exploración
              </h1>
              {currentStep === 0 ? (
                <div className="mt-3 text-sm leading-relaxed text-muted-foreground space-y-3">
                  <p>
                    El presente instrumento tiene como objetivo explorar el
                    funcionamiento integral de los ministerios de apoyo,
                    considerando aspectos relacionados con el concepto de
                    ministerio, su orientación misionera, su gestión
                    organizacional y su experiencia espiritual. Los resultados
                    permitirán identificar fortalezas y áreas de mejora,
                    contribuyendo al crecimiento y desarrollo de cada ministerio.
                  </p>
                  <p>
                    No existen respuestas correctas o incorrectas. Se solicita
                    responder con sinceridad según su experiencia personal
                    dentro del ministerio.
                  </p>
                  <p>
                    Marque la opción que mejor represente su realidad,
                    utilizando la siguiente escala:
                  </p>
                  <ul className="list-disc pl-5">
                    <li>Nunca</li>
                    <li>Raramente</li>
                    <li>A veces</li>
                    <li>Con frecuencia</li>
                    <li>Siempre</li>
                  </ul>
                </div>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Sigue completando para llegar al final. Cada respuesta suma.
                </p>
              )}
            </div>

            {sectionCounter && (
              <div className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex flex-col items-center justify-center text-center leading-tight shadow-lg">
                <span className="text-[10px] font-black uppercase tracking-widest leading-tight">
                  {sectionCounter.shortLabel}
                </span>
                <span className="text-sm font-black whitespace-nowrap leading-none">
                  {`${sectionCounter.current}\u00A0/\u00A0${sectionCounter.total}`}
                </span>
              </div>
            )}
          </div>

          {currentStep > 0 && (
            <>
              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary via-chart-3 to-chart-2 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <p className="mt-3 text-sm font-semibold text-muted-foreground">
                {encouragement}
              </p>
            </>
          )}

          {activeStep?.type === "demographic" && (
            <article className="mt-6 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Contexto previo
              </p>
              <h2
                id={`q-${activeStep.id}`}
                ref={questionTitleRef}
                tabIndex={-1}
                className="mt-2 text-lg font-extrabold text-foreground focus:outline-none scroll-mt-20"
              >
                {activeStep.label}
              </h2>
              <div role="radiogroup" aria-labelledby={`q-${activeStep.id}`} className="mt-4 grid gap-2">
                {activeStep.options.map((option) => {
                  const selected = demographics[activeStep.id] === option;
                  return (
                    <Button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      variant={selected ? "default" : "outline"}
                      onClick={() =>
                        setDemographics((prev) => ({
                          ...prev,
                          [activeStep.id]: option,
                        }))
                      }
                      className={`rounded-xl border px-3 py-3 text-left text-sm font-bold transition ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/60"
                      }`}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
            </article>
          )}

          {activeStep?.type === "fe" && (
            <article className="mt-6 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Antes de la encuesta oficial
              </p>
              <h2
                id={`q-${activeStep.id}`}
                ref={questionTitleRef}
                tabIndex={-1}
                className="mt-2 text-lg font-extrabold text-foreground focus:outline-none scroll-mt-20"
              >
                {activeStep.label}
              </h2>
              <div role="radiogroup" aria-labelledby={`q-${activeStep.id}`} className="mt-4 grid gap-2">
                {activeStep.options.map((option) => {
                  const selected = feStudyAnswers[activeStep.id] === option;
                  return (
                    <Button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      variant={selected ? "default" : "outline"}
                      onClick={() =>
                        setFeStudyAnswers((prev) => ({
                          ...prev,
                          [activeStep.id]: option,
                        }))
                      }
                      className={`h-auto min-h-12 items-start justify-start whitespace-normal rounded-xl border px-3 py-3 text-left text-sm font-bold transition ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/60"
                      }`}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
            </article>
          )}

          {activeStep?.type === "question" && (
            <article className="mt-6 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground hover:bg-primary">
                  {getDimensionLabel(activeStep.dimension)}
                </Badge>
                <Badge
                  variant="outline"
                  className="rounded-full px-2.5 py-1 text-xs font-bold"
                >
                  Item {activeStep.orderInDimension}
                </Badge>
              </div>

              <h2
                id={`q-${activeStep.id}`}
                ref={questionTitleRef}
                tabIndex={-1}
                className="mt-3 text-lg font-extrabold leading-7 text-foreground sm:text-xl focus:outline-none scroll-mt-20"
              >
                {activeStep.text}
              </h2>

              <div role="radiogroup" aria-labelledby={`q-${activeStep.id}`} className="mt-5 grid gap-2">
                {LIKERT_OPTIONS.map((option) => {
                  const selected = answers[activeStep.id] === option;
                  return (
                    <Button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      variant={selected ? "default" : "outline"}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [activeStep.id]: option,
                        }))
                      }
                      className={`group rounded-xl border px-3 py-3 text-left transition ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/60"
                      }`}
                    >
                      <span className="text-sm font-bold">{option}</span>
                    </Button>
                  );
                })}
              </div>
            </article>
          )}

          {error && (
            <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handlePreviousStep}
              disabled={currentStep === 0 || isSubmitting}
              className="w-full rounded-xl sm:w-auto sm:flex-1"
            >
              Anterior
            </Button>

            {currentStep < totalStepsWithIntro - 1 ? (
              <Button
                type="button"
                onClick={handleNextStep}
                disabled={isSubmitting}
                className="w-full rounded-xl text-sm font-extrabold uppercase tracking-wide sm:w-auto sm:flex-1"
              >
                Siguiente
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:from-cyan-700 hover:to-teal-700 sm:w-auto sm:flex-1"
              >
                {isSubmitting ? "Enviando..." : "Finalizar evaluación"}
              </Button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
