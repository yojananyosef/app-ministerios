import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { DEMOGRAPHIC_QUESTIONS, FE_STUDY_QUESTIONS, SURVEY_QUESTIONS } from "@/lib/survey-data";
import { logAuditEvent } from "@/lib/server/audit";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import { readSessionFromCookie } from "@/lib/server/session";

type ExportSubmission = {
  created_at: string;
  ministry_name: string;
  ministry_id: string;
  role: "admin" | "leader" | "member";
  participant: string;
  demographics: Record<string, string> | null;
  dimension_scores: Record<string, number> | null;
  total_score: number;
  total_max: number;
  answers: Record<string, string> | null;
};

type ExportRecord = {
  fecha: string;
  fecha_iso: string;
  ministerio: string;
  ministerio_id: string;
  participante: string;
  rol: string;
  ministerio_score: number;
  mision_score: number;
  gestion_score: number;
  espiritualidad_score: number;
  total: number;
  maximo: number;
  porcentaje: string;
  detalle_dimension_json: string;
  [key: string]: any;
};

type ExportColumn = {
  key: string;
  header: string;
  width: number;
};

type ExportInsightOption = {
  code: string;
  text: string;
  count: number;
  percent: number;
};

type ExportInsight = {
  block: string;
  questionId: string;
  questionLabel: string;
  baseCount: number;
  withoutAnswer: number;
  options: ExportInsightOption[];
  topOption: ExportInsightOption | null;
};

function toPlainArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  // Create a detached ArrayBuffer copy that satisfies strict BodyInit typing on Vercel.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer as ArrayBuffer;
}

const ADMIN_COLUMNS: ExportColumn[] = [
  { key: "fecha", header: "Fecha", width: 22 },
  { key: "ministerio", header: "Ministerio", width: 26 },
  { key: "ministerio_id", header: "Ministerio ID", width: 28 },
  { key: "participante", header: "Participante", width: 24 },
  { key: "rol", header: "Rol", width: 12 },
  { key: "ministerio_score", header: "Ministerio", width: 13 },
  { key: "mision_score", header: "Misión", width: 13 },
  { key: "gestion_score", header: "Gestión", width: 13 },
  { key: "espiritualidad_score", header: "Espiritualidad", width: 15 },
  { key: "total", header: "Total", width: 10 },
  { key: "maximo", header: "Máximo", width: 10 },
  { key: "porcentaje", header: "%", width: 10 },
];

const LEADER_COLUMNS: ExportColumn[] = [
  { key: "fecha", header: "Fecha", width: 22 },
  { key: "ministerio", header: "Ministerio", width: 26 },
  { key: "participante", header: "Participante", width: 24 },
  { key: "ministerio_score", header: "Ministerio", width: 13 },
  { key: "mision_score", header: "Misión", width: 13 },
  { key: "gestion_score", header: "Gestión", width: 13 },
  { key: "espiritualidad_score", header: "Espiritualidad", width: 15 },
  { key: "total", header: "Total", width: 10 },
  { key: "maximo", header: "Máximo", width: 10 },
  { key: "porcentaje", header: "%", width: 10 },
];

const DEMO_COLUMNS: ExportColumn[] = DEMOGRAPHIC_QUESTIONS.map((q) => ({
  key: q.id,
  header: q.label,
  width: 32,
}));

const FE_COLUMNS: ExportColumn[] = FE_STUDY_QUESTIONS.map((q) => ({
  key: q.id,
  header: q.label,
  width: 32,
}));

const SURVEY_COLUMNS: ExportColumn[] = SURVEY_QUESTIONS.map((q) => ({
  key: q.id,
  header: q.text,
  width: 32,
}));

function getExcelColumnName(colIndex: number): string {
  let columnName = "";
  while (colIndex > 0) {
    const remainder = (colIndex - 1) % 26;
    columnName = String.fromCharCode(65 + remainder) + columnName;
    colIndex = Math.floor((colIndex - remainder) / 26);
  }
  return columnName;
}

function splitOption(option: string) {
  const match = option.match(/^([A-D])\)\s*(.*)$/);
  if (!match) {
    return { code: "", text: option };
  }

  return {
    code: `${match[1]})`,
    text: match[2],
  };
}

function buildQuestionInsights(rows: ExportSubmission[]): ExportInsight[] {
  const definitions = [
    ...FE_STUDY_QUESTIONS.map((question) => ({
      block: "Estudio FE",
      id: question.id,
      label: question.label,
      options: question.options,
    })),
    ...DEMOGRAPHIC_QUESTIONS.map((question) => ({
      block: "Demografía",
      id: question.id,
      label: question.label,
      options: question.options,
    })),
    ...SURVEY_QUESTIONS.map((question) => {
      const dimLabelMap: Record<string, string> = {
        ministerio: "Ministerio",
        mision: "Misión",
        gestion: "Gestión",
        espiritualidad: "Espiritualidad",
      };
      return {
        block: dimLabelMap[question.dimension] || question.dimension,
        id: question.id,
        label: question.text,
        options: ["Nunca", "Raramente", "A veces", "Con frecuencia", "Siempre"],
      };
    }),
  ];

  return definitions.map((question) => {
    const counts = question.options.reduce<Record<string, number>>((acc, option) => {
      acc[option] = 0;
      return acc;
    }, {});

    let withoutAnswer = 0;

    rows.forEach((row) => {
      const answer = row.demographics?.[question.id] || row.answers?.[question.id];
      if (!answer) {
        withoutAnswer += 1;
        return;
      }

      if (Object.prototype.hasOwnProperty.call(counts, answer)) {
        counts[answer] += 1;
        return;
      }

      withoutAnswer += 1;
    });

    const total = rows.length;
    const options = question.options.map((option) => {
      const parsed = splitOption(option);
      const count = counts[option] ?? 0;
      const percent = total ? Math.round((count / total) * 100) : 0;
      return {
        code: parsed.code,
        text: parsed.text,
        count,
        percent,
      };
    });

    const topOption = [...options].sort((a, b) => b.count - a.count)[0] ?? null;

    return {
      block: question.block,
      questionId: question.id,
      questionLabel: question.label,
      baseCount: total,
      withoutAnswer,
      options,
      topOption,
    };
  });
}

function normalizeRows(data: ExportSubmission[]): ExportRecord[] {
  return data.map((row) => {
    const ds = (row.dimension_scores ?? {}) as Record<string, number>;
    const total = Number(row.total_score ?? 0);
    const maximo = Number(row.total_max ?? 96) || 96;
    const porcentaje =
      maximo > 0 ? `${Math.round((total / maximo) * 100)}%` : "0%";

    const roleMap: Record<string, string> = {
      admin: "Administrador",
      leader: "Líder",
      member: "Miembro",
    };

    const d = new Date(row.created_at);
    const fechaFormato = d.toLocaleString("es-CL", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const record: ExportRecord = {
      fecha: fechaFormato,
      fecha_iso: row.created_at,
      ministerio: row.ministry_name,
      ministerio_id: row.ministry_id,
      participante: row.participant,
      rol: roleMap[row.role] ?? row.role,
      ministerio_score: Number(ds.ministerio ?? 0),
      mision_score: Number(ds.mision ?? 0),
      gestion_score: Number(ds.gestion ?? 0),
      espiritualidad_score: Number(ds.espiritualidad ?? 0),
      total,
      maximo,
      porcentaje,
      detalle_dimension_json: JSON.stringify(ds),
    };

    if (row.demographics) {
      Object.entries(row.demographics).forEach(([key, val]) => {
        record[key] = val;
      });
    }

    if (row.answers) {
      Object.entries(row.answers).forEach(([key, val]) => {
        record[key] = val;
      });
    }

    return record;
  });
}

async function buildStyledXlsx(
  records: ExportRecord[],
  columns: ExportColumn[],
  actorRole: "admin" | "leader",
  insights: ExportInsight[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "App Ministerios";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Reporte", {
    properties: { defaultRowHeight: 20 },
    views: [{ state: "frozen", ySplit: 6 }],
  });

  const colCount = columns.length;
  const lastColName = getExcelColumnName(colCount);
  const titleRange = `A1:${lastColName}1`;
  const subtitleRange = `A2:${lastColName}2`;
  const metaRange = `A3:${lastColName}3`;

  sheet.mergeCells(titleRange);
  sheet.mergeCells(subtitleRange);
  sheet.mergeCells(metaRange);

  const titleCell = sheet.getCell("A1");
  titleCell.value = "Reporte Ejecutivo - App Ministerios";
  titleCell.font = { size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1D4ED8" },
  };
  titleCell.alignment = { horizontal: "left", vertical: "middle" };

  const subtitleCell = sheet.getCell("A2");
  subtitleCell.value =
    actorRole === "admin"
      ? "Vista completa con nivel de detalle administrativo"
      : "Vista de liderazgo por ministerio";
  subtitleCell.font = { size: 11, color: { argb: "FF0F172A" } };
  subtitleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE2E8F0" },
  };
  subtitleCell.alignment = { horizontal: "left", vertical: "middle" };

  const metaCell = sheet.getCell("A3");
  metaCell.value = `Generado: ${new Date().toLocaleString("es-CL")} | Registros: ${records.length}`;
  metaCell.font = { size: 10, color: { argb: "FF334155" } };
  metaCell.alignment = { horizontal: "left", vertical: "middle" };

  sheet.addRow([]);
  sheet.addRow(columns.map((column) => column.header));

  const headerRow = sheet.getRow(5);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F172A" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = {
      top: { style: "thin", color: { argb: "FF1E293B" } },
      left: { style: "thin", color: { argb: "FF1E293B" } },
      bottom: { style: "thin", color: { argb: "FF1E293B" } },
      right: { style: "thin", color: { argb: "FF1E293B" } },
    };
  });

  records.forEach((record, index) => {
    const row = sheet.addRow(columns.map((column) => record[column.key]));
    const isEven = index % 2 === 0;

    row.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: isEven ? "FFF8FAFC" : "FFFFFFFF" },
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
      cell.alignment = { vertical: "middle" };
      cell.font = { size: 10, color: { argb: "FF0F172A" } };
    });
  });

  sheet.columns = columns.map((column) => ({
    key: String(column.key),
    width: column.width,
  }));

  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: colCount },
  };

  if (records.length > 0) {
    const summaryRow = sheet.addRow([]);
    summaryRow.getCell(1).value = "Promedios";
    summaryRow.getCell(1).font = { bold: true, color: { argb: "FF1E3A8A" } };
    const scoreKeys = [
      "ministerio_score",
      "mision_score",
      "gestion_score",
      "espiritualidad_score",
      "total",
      "maximo",
    ];
    scoreKeys.forEach((key) => {
      const colIndex = columns.findIndex((col) => col.key === key);
      if (colIndex >= 0) {
        const colLetter = getExcelColumnName(colIndex + 1);
        const formula = `AVERAGE(${colLetter}6:${colLetter}${5 + records.length})`;
        const cell = summaryRow.getCell(colIndex + 1);
        cell.value = { formula, result: 0 };
        cell.numFmt = "0.00";
        cell.font = { bold: true, color: { argb: "FF1E3A8A" } };
      }
    });
  }

  const insightSheet = workbook.addWorksheet("Distribución de Respuestas", {
    properties: { defaultRowHeight: 20 },
    views: [{ state: "frozen", ySplit: 3 }],
  });

  insightSheet.columns = [
    { key: "block", width: 14 },
    { key: "question", width: 56 },
    { key: "optionCode", width: 10 },
    { key: "optionText", width: 56 },
    { key: "count", width: 12 },
    { key: "percent", width: 12 },
    { key: "base", width: 12 },
    { key: "without", width: 14 },
    { key: "trend", width: 22 },
  ];

  insightSheet.mergeCells("A1:I1");
  insightSheet.getCell("A1").value =
    "Panorama Completo: Distribución de Respuestas del Diagnóstico";
  insightSheet.getCell("A1").font = { size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  insightSheet.getCell("A1").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1D4ED8" },
  };
  insightSheet.getCell("A1").alignment = { horizontal: "left", vertical: "middle" };

  insightSheet.mergeCells("A2:I2");
  insightSheet.getCell("A2").value =
    actorRole === "admin"
      ? "Incluye distribución por alternativa para decisiones administrativas integrales"
      : "Incluye distribución por alternativa en el alcance permitido por liderazgo";
  insightSheet.getCell("A2").font = { size: 10, color: { argb: "FF334155" } };

  const insightHeader = insightSheet.addRow([
    "Bloque",
    "Pregunta",
    "Opcion",
    "Texto opcion",
    "Respuestas",
    "%",
    "Base",
    "Sin respuesta",
    "Tendencia",
  ]);

  insightHeader.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F172A" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = {
      top: { style: "thin", color: { argb: "FF1E293B" } },
      left: { style: "thin", color: { argb: "FF1E293B" } },
      bottom: { style: "thin", color: { argb: "FF1E293B" } },
      right: { style: "thin", color: { argb: "FF1E293B" } },
    };
  });

  insights.forEach((insight, insightIndex) => {
    insight.options.forEach((option, optionIndex) => {
      const row = insightSheet.addRow([
        optionIndex === 0 ? insight.block : "",
        optionIndex === 0 ? insight.questionLabel : "",
        option.code || "-",
        option.text,
        option.count,
        `${option.percent}%`,
        optionIndex === 0 ? insight.baseCount : "",
        optionIndex === 0 ? insight.withoutAnswer : "",
        optionIndex === 0
          ? `${insight.topOption?.code || "Opcion"} (${insight.topOption?.percent ?? 0}%)`
          : "",
      ]);

      row.eachCell((cell, idx) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: insightIndex % 2 === 0 ? "FFF8FAFC" : "FFFFFFFF" },
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
        cell.font = { size: 10, color: { argb: "FF0F172A" } };
        cell.alignment = {
          vertical: "top",
          horizontal: idx >= 5 && idx <= 8 ? "center" : "left",
          wrapText: idx === 3 || idx === 4 || idx === 9,
        };
      });
    });
  });

  insightSheet.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: 3, column: 9 },
  };

  const xlsxBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(xlsxBuffer);
}

async function buildStyledPdf(
  records: ExportRecord[],
  columns: ExportColumn[],
  actorRole: "admin" | "leader",
  insights: ExportInsight[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const marginX = 28;
  const marginY = 26;
  const tableTop = page.getHeight() - 220;
  const tableWidth = page.getWidth() - marginX * 2;
  const rowHeight = 16;

  const totalWeight = columns.reduce((sum, col) => sum + col.width, 0);
  const columnWidths = columns.map(
    (col) => (col.width / totalWeight) * tableWidth,
  );

  let cursorY: number;

  page.drawRectangle({
    x: marginX,
    y: page.getHeight() - 70,
    width: tableWidth,
    height: 32,
    color: rgb(0.11, 0.31, 0.85),
  });

  page.drawText("Reporte Ejecutivo - App Ministerios", {
    x: marginX + 10,
    y: page.getHeight() - 50,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    `${actorRole === "admin" ? "Detalle administrativo completo" : "Detalle de liderazgo"} | Generado ${new Date().toLocaleString("es-CL")}`,
    {
      x: marginX,
      y: page.getHeight() - 90,
      size: 9,
      font,
      color: rgb(0.2, 0.23, 0.3),
    },
  );

  // Grafico de barras de promedio por dimension para apoyo en la toma de decisiones.
  if (records.length > 0) {
    const totals = records.reduce(
      (acc, row) => {
        acc.ministerio += Number(row.ministerio_score ?? 0);
        acc.mision += Number(row.mision_score ?? 0);
        acc.gestion += Number(row.gestion_score ?? 0);
        acc.espiritualidad += Number(row.espiritualidad_score ?? 0);
        return acc;
      },
      { ministerio: 0, mision: 0, gestion: 0, espiritualidad: 0 },
    );

    const averages = {
      ministerio: totals.ministerio / records.length,
      mision: totals.mision / records.length,
      gestion: totals.gestion / records.length,
      espiritualidad: totals.espiritualidad / records.length,
    };

    const chartX = marginX;
    const chartY = page.getHeight() - 180;
    const chartWidth = page.getWidth() - marginX * 2;
    const chartHeight = 70;

    page.drawText("Promedios de dimension (0-24)", {
      x: chartX,
      y: chartY + chartHeight + 8,
      size: 10,
      font: fontBold,
      color: rgb(0.12, 0.17, 0.27),
    });

    const dimensionKeys = [
      "ministerio",
      "mision",
      "gestion",
      "espiritualidad",
    ] as const;
    const colors = [
      rgb(0.04, 0.4, 0.86),
      rgb(0.0, 0.67, 0.48),
      rgb(0.98, 0.68, 0.18),
      rgb(0.87, 0.16, 0.38),
    ];

    dimensionKeys.forEach((key, index) => {
      const value = Math.max(0, Math.min(24, averages[key]));
      const barX = chartX + (chartWidth / 4) * index + 2;
      const barY = chartY;
      const barMaxWidth = chartWidth / 4 - 8;
      const barInnerWidth = (value / 24) * barMaxWidth;

      page.drawRectangle({
        x: barX,
        y: barY,
        width: barMaxWidth,
        height: 12,
        color: rgb(0.93, 0.94, 0.96),
      });

      page.drawRectangle({
        x: barX,
        y: barY,
        width: barInnerWidth,
        height: 12,
        color: colors[index],
      });

      page.drawText(
        `${key.charAt(0).toUpperCase() + key.slice(1)}: ${value.toFixed(1)}/24`,
        {
          x: barX,
          y: barY - 12,
          size: 8,
          font,
          color: rgb(0.17, 0.24, 0.34),
        },
      );
    });

    cursorY = chartY - 40;
  } else {
    cursorY = tableTop;
  }

  let currentPage = page;

  const drawHeader = () => {
    currentPage.drawRectangle({
      x: marginX,
      y: cursorY,
      width: tableWidth,
      height: rowHeight,
      color: rgb(0.06, 0.09, 0.16),
    });

    let x = marginX;
    columns.forEach((column, idx) => {
      currentPage.drawText(column.header, {
        x: x + 3,
        y: cursorY + 4,
        size: 7,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
      x += columnWidths[idx];
    });

    cursorY -= rowHeight;
  };

  drawHeader();

  records.forEach((record, rowIndex) => {
    if (cursorY < marginY + rowHeight) {
      currentPage = pdf.addPage([842, 595]);
      cursorY = currentPage.getHeight() - marginY - 20;
      drawHeader();
    }

    const rowColor = rowIndex % 2 === 0 ? rgb(0.97, 0.98, 0.99) : rgb(1, 1, 1);
    currentPage.drawRectangle({
      x: marginX,
      y: cursorY,
      width: tableWidth,
      height: rowHeight,
      color: rowColor,
      borderColor: rgb(0.88, 0.91, 0.95),
      borderWidth: 0.5,
    });

    let x = marginX;
    columns.forEach((column, idx) => {
      const value = String(record[column.key] ?? "");
      const safe = value.length > 30 ? `${value.slice(0, 29)}…` : value;
      currentPage.drawText(safe, {
        x: x + 3,
        y: cursorY + 4,
        size: 7,
        font,
        color: rgb(0.1, 0.12, 0.17),
      });
      x += columnWidths[idx];
    });

    cursorY -= rowHeight;
  });

  if (insights.length > 0) {
    let insightPage = pdf.addPage([842, 595]);
    let insightY = insightPage.getHeight() - 46;

    const drawInsightHeader = () => {
      insightPage.drawRectangle({
        x: marginX,
        y: insightPage.getHeight() - 70,
        width: tableWidth,
        height: 30,
        color: rgb(0.11, 0.31, 0.85),
      });
      insightPage.drawText("Distribución de Respuestas", {
        x: marginX + 10,
        y: insightPage.getHeight() - 52,
        size: 13,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
      insightPage.drawText(
        "Distribución por alternativa para apoyo en toma de decisiones",
        {
          x: marginX + 10,
          y: insightPage.getHeight() - 66,
          size: 8,
          font,
          color: rgb(0.9, 0.94, 1),
        },
      );
      insightY = insightPage.getHeight() - 86;
    };

    const ensureInsightSpace = (requiredHeight: number) => {
      if (insightY - requiredHeight < marginY + 12) {
        insightPage = pdf.addPage([842, 595]);
        drawInsightHeader();
      }
    };

    drawInsightHeader();

    insights.forEach((insight) => {
      ensureInsightSpace(24 + insight.options.length * 16);

      insightPage.drawText(`${insight.block} · ${insight.questionLabel}`, {
        x: marginX,
        y: insightY,
        size: 9,
        font: fontBold,
        color: rgb(0.1, 0.14, 0.2),
      });
      insightY -= 12;

      insightPage.drawText(
        `Base: ${insight.baseCount} | Sin respuesta: ${insight.withoutAnswer} | Tendencia: ${insight.topOption?.code || "Opcion"} (${insight.topOption?.percent ?? 0}%)`,
        {
          x: marginX,
          y: insightY,
          size: 8,
          font,
          color: rgb(0.23, 0.29, 0.37),
        },
      );
      insightY -= 11;

      insight.options.forEach((option) => {
        ensureInsightSpace(16);
        const line = `${option.code || "-"} ${option.text} (${option.count} | ${option.percent}%)`;
        const safeLine = line.length > 140 ? `${line.slice(0, 139)}…` : line;
        insightPage.drawText(safeLine, {
          x: marginX + 10,
          y: insightY,
          size: 8,
          font,
          color: rgb(0.18, 0.24, 0.33),
        });
        insightY -= 10;
      });

      insightY -= 6;
    });
  }

  const totalPages = pdf.getPageCount();
  pdf.getPages().forEach((pageItem, pageIndex) => {
    pageItem.drawText(`Página ${pageIndex + 1} de ${totalPages}`, {
      x: marginX,
      y: marginY - 8,
      size: 8,
      font,
      color: rgb(0.4, 0.45, 0.55),
    });

    pageItem.drawText("App Ministerios — Reporte ejecutivo", {
      x: pageItem.getWidth() - marginX - 180,
      y: marginY - 8,
      size: 8,
      font,
      color: rgb(0.4, 0.45, 0.55),
    });
  });

  return pdf.save();
}

export async function GET(request: Request) {
  const session = await readSessionFromCookie();
  if (!session) {
    return NextResponse.json(
      { ok: false, message: "Sesion no valida." },
      { status: 401 },
    );
  }
  if (session.role !== "admin" && session.role !== "leader") {
    return NextResponse.json(
      { ok: false, message: "Sin permisos de exportacion." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "xlsx";
  const ministryId = url.searchParams.get("ministryId") || url.searchParams.get("ministry_id");

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Supabase no configurado. Define NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 501 },
    );
  }

  const query = supabase
    .from("survey_submissions")
    .select(
      "created_at,ministry_name,role,participant,demographics,answers,dimension_scores,total_score,total_max,ministry_id",
    )
    .order("created_at", { ascending: false });

  if (session.role === "leader") {
    query.eq("ministry_id", session.ministryId);
  } else if (session.role === "admin" && ministryId && ministryId !== "all") {
    query.eq("ministry_id", ministryId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json(
      { ok: false, message: error.message },
      { status: 500 },
    );
  }

  const submissions = (data ?? []) as ExportSubmission[];
  const records = normalizeRows(submissions);
  const insights = buildQuestionInsights(submissions);
  const columns = session.role === "admin" ? ADMIN_COLUMNS : LEADER_COLUMNS;
  const sheetColumns = [
    ...columns,
    ...DEMO_COLUMNS,
    ...FE_COLUMNS,
    ...SURVEY_COLUMNS,
  ];

  if (format === "pdf") {
    const pdfBytes = await buildStyledPdf(records, columns, session.role, insights);
    const pdfPayload = toPlainArrayBuffer(pdfBytes);

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: session.ministryId,
      action: "export_pdf",
      details: { rows: records.length, detailed: session.role === "admin" },
    });

    return new Response(pdfPayload, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          "attachment; filename=reporte_ministerios_detallado.pdf",
      },
    });
  }

  if (format === "xlsx") {
    const buffer = await buildStyledXlsx(records, sheetColumns, session.role, insights);
    const xlsxPayload = toPlainArrayBuffer(new Uint8Array(buffer));

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: session.ministryId,
      action: "export_xlsx",
      details: { rows: records.length, detailed: session.role === "admin" },
    });

    return new Response(xlsxPayload, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          "attachment; filename=reporte_ministerios_detallado.xlsx",
      },
    });
  }

  return NextResponse.json(
    {
      ok: false,
      message: "Formato no soportado. Usa format=xlsx o format=pdf.",
    },
    { status: 400 },
  );
}
