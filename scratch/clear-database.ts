import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load .env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("ERROR: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not found in .env");
  process.exit(1);
}

const supabase = createClient(url, key);

async function clearDatabase() {
  console.log("=== LIMPIEZA DE BASE DE DATOS PARA PRODUCCIÓN ===");
  console.log("Conectando a Supabase:", url);

  // 1. survey_submissions
  console.log("\n--- Limpiando 'survey_submissions' ---");
  const { count: surveyCountBefore, error: surveyCountErr } = await supabase
    .from("survey_submissions")
    .select("*", { count: "exact", head: true });

  if (surveyCountErr) {
    console.error("Error al contar survey_submissions:", surveyCountErr.message);
  } else {
    console.log(`Registros encontrados: ${surveyCountBefore}`);
    if (surveyCountBefore && surveyCountBefore > 0) {
      const { error: surveyDelErr } = await supabase
        .from("survey_submissions")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000"); // Deletes all

      if (surveyDelErr) {
        console.error("Error al eliminar encuestas:", surveyDelErr.message);
      } else {
        console.log("ÉXITO: Todas las encuestas han sido eliminadas.");
      }
    } else {
      console.log("No hay encuestas para eliminar.");
    }
  }

  // 2. public_submissions
  console.log("\n--- Limpiando 'public_submissions' ---");
  const { count: publicCountBefore, error: publicCountErr } = await supabase
    .from("public_submissions")
    .select("*", { count: "exact", head: true });

  if (publicCountErr) {
    console.error("Error al contar public_submissions:", publicCountErr.message);
  } else {
    console.log(`Registros encontrados: ${publicCountBefore}`);
    if (publicCountBefore && publicCountBefore > 0) {
      const { error: publicDelErr } = await supabase
        .from("public_submissions")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (publicDelErr) {
        console.error("Error al eliminar respuestas públicas:", publicDelErr.message);
      } else {
        console.log("ÉXITO: Todas las respuestas públicas (stands, proyectos, etc.) han sido eliminadas.");
      }
    } else {
      console.log("No hay respuestas públicas para eliminar.");
    }
  }

  // 3. audit_logs
  console.log("\n--- Limpiando 'audit_logs' ---");
  const { count: auditCountBefore, error: auditCountErr } = await supabase
    .from("audit_logs")
    .select("*", { count: "exact", head: true });

  if (auditCountErr) {
    console.error("Error al contar audit_logs:", auditCountErr.message);
  } else {
    console.log(`Registros encontrados: ${auditCountBefore}`);
    if (auditCountBefore && auditCountBefore > 0) {
      const { error: auditDelErr } = await supabase
        .from("audit_logs")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (auditDelErr) {
        console.error("Error al eliminar registros de auditoría:", auditDelErr.message);
      } else {
        console.log("ÉXITO: Todos los registros de auditoría han sido eliminados.");
      }
    } else {
      console.log("No hay registros de auditoría para eliminar.");
    }
  }

  // 4. Verification
  console.log("\n=== VERIFICACIÓN FINAL ===");
  const { count: surveyCountAfter } = await supabase.from("survey_submissions").select("*", { count: "exact", head: true });
  const { count: publicCountAfter } = await supabase.from("public_submissions").select("*", { count: "exact", head: true });
  const { count: auditCountAfter } = await supabase.from("audit_logs").select("*", { count: "exact", head: true });
  
  console.log(`Encuestas restantes: ${surveyCountAfter ?? 0}`);
  console.log(`Respuestas públicas restantes: ${publicCountAfter ?? 0}`);
  console.log(`Logs de auditoría restantes: ${auditCountAfter ?? 0}`);
  console.log("=========================================");
}

clearDatabase();
