"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { calculateSurveyResult } from "@/lib/scoring";
import { getDimensionLabel } from "@/lib/scoring";
import { DEMOGRAPHIC_QUESTIONS, SURVEY_QUESTIONS } from "@/lib/survey-data";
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

type StepItem = DemographicStep | QuestionStep;

export default function EncuestaPage() {
  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [demographics, setDemographics] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = useMemo<StepItem[]>(() => {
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

    return [...demographicSteps, ...questionSteps];
  }, []);

  const totalSteps = steps.length;
  const activeStep = steps[currentStep];
  const totalAnswered = Object.keys(answers).length;

  const completedSteps = useMemo(() => {
    return steps.reduce((sum, step) => {
      if (step.type === "demographic") {
        return demographics[step.id] ? sum + 1 : sum;
      }

      return answers[step.id] ? sum + 1 : sum;
    }, 0);
  }, [answers, demographics, steps]);

  const progressPercent = Math.round((completedSteps / totalSteps) * 100);

  const phaseLabel = useMemo(() => {
    if (currentStep < DEMOGRAPHIC_QUESTIONS.length) return "Contexto Personal";
    const percent = Math.round((currentStep / totalSteps) * 100);
    if (percent < 35) return "Despegue";
    if (percent < 70) return "Ritmo Sostenido";
    return "Tramo Final";
  }, [currentStep, totalSteps]);

  const encouragement = useMemo(() => {
    if (progressPercent < 25) return "Excelente inicio. Tu voz aporta mucho valor.";
    if (progressPercent < 60) return "Vas muy bien. Cada respuesta fortalece el diagnostico.";
    if (progressPercent < 90) return "Gran avance. Ya estas cerca del cierre.";
    return "Ultimos pasos. Gracias por completar este proceso con dedicacion.";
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

    if (currentStep >= totalSteps - 1) return;
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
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

    const missingDemographics = DEMOGRAPHIC_QUESTIONS.some((q) => !demographics[q.id]);
    if (missingDemographics) {
      setError("Completa las 5 preguntas demograficas antes de enviar.");
      return;
    }

    if (totalAnswered !== SURVEY_QUESTIONS.length) {
      setError("Debes responder las 24 preguntas para obtener un resultado valido.");
      return;
    }

    if (!canAdvanceCurrentStep()) {
      setError("Completa la pregunta actual antes de enviar.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    let apiResult: {
      ok: boolean;
      persisted?: boolean;
      result?: {
        dimensions: {
          dimension: "ministerio" | "mision" | "gestion" | "espiritualidad";
          score: number;
          maxScore: number;
          level: "Nivel bajo" | "Nivel medio-bajo" | "Nivel adecuado" | "Nivel alto";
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
          demographics,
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
      demographics,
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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#ecfeff_0%,_#f8fafc_35%,_#ffffff_100%)]">
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-cyan-900/10 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-700">
                {phaseLabel}
              </p>
              <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
                Ruta de Evaluacion
              </h1>
            </div>
            <div className="rounded-2xl bg-slate-900 px-3 py-2 text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Paso</p>
              <p className="text-lg font-black">
                {currentStep + 1}/{totalSteps}
              </p>
            </div>
          </div>

          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-sky-500 to-teal-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-700">{encouragement}</p>

          {activeStep?.type === "demographic" && (
            <article className="mt-6 rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                Contexto previo
              </p>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">{activeStep.label}</h2>
              <div className="mt-4 grid gap-2">
                {activeStep.options.map((option) => {
                  const selected = demographics[activeStep.id] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() =>
                        setDemographics((prev) => ({
                          ...prev,
                          [activeStep.id]: option,
                        }))
                      }
                      className={`rounded-xl border px-3 py-3 text-left text-sm font-bold transition ${
                        selected
                          ? "border-cyan-700 bg-cyan-600 text-white"
                          : "border-cyan-200 bg-white text-slate-700 hover:border-cyan-400"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </article>
          )}

          {activeStep?.type === "question" && (
            <article className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-cyan-300">
                  {getDimensionLabel(activeStep.dimension)}
                </span>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600">
                  Item {activeStep.orderInDimension}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-extrabold leading-7 text-slate-900 sm:text-xl">
                {activeStep.text}
              </h2>

              <div className="mt-5 grid gap-2">
                {LIKERT_OPTIONS.map((option, index) => {
                  const selected = answers[activeStep.id] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [activeStep.id]: option,
                        }))
                      }
                      className={`group rounded-xl border px-3 py-3 text-left transition ${
                        selected
                          ? "border-sky-600 bg-sky-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-sky-400"
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="text-sm font-bold">{option}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                            selected
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 text-slate-500 group-hover:bg-sky-50"
                          }`}
                        >
                          {index}
                        </span>
                      </span>
                    </button>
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
            <button
              type="button"
              onClick={handlePreviousStep}
              disabled={currentStep === 0 || isSubmitting}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>

            {currentStep < totalSteps - 1 ? (
              <button
                type="button"
                onClick={handleNextStep}
                disabled={isSubmitting}
                className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-slate-700"
              >
                Siguiente
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:from-cyan-700 hover:to-teal-700"
              >
                {isSubmitting ? "Enviando..." : "Finalizar evaluacion"}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
