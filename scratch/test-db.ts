import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load .env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log("Supabase URL:", url);
console.log("Supabase Key length:", key ? key.length : 0);

if (!url || !key) {
  console.error("ERROR: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not found in .env");
  process.exit(1);
}

const supabase = createClient(url, key);

async function testConnection() {
  console.log("\n1. Probando conexión a la tabla 'ministries'...");
  const { data: minData, error: minError } = await supabase
    .from("ministries")
    .select("id, name")
    .limit(5);

  if (minError) {
    console.error("ERROR al conectar a 'ministries':", minError.message, minError.details || "");
  } else {
    console.log("ÉXITO: Se leyeron ministerios correctamente:", minData);
  }

  console.log("\n2. Probando conexión a la tabla 'public_submissions'...");
  const { data: pubData, error: pubError } = await supabase
    .from("public_submissions")
    .select("*")
    .limit(5);

  if (pubError) {
    console.error("ERROR al conectar a 'public_submissions':", pubError.message, pubError.details || "");
  } else {
    console.log("ÉXITO: Se leyeron respuestas públicas correctamente:", pubData);
  }

  console.log("\n3. Probando inserción de prueba en 'public_submissions'...");
  const { data: insData, error: insError } = await supabase
    .from("public_submissions")
    .insert({
      form_type: "stand_inscription",
      data: { test: true, name: "Prueba de Conexión" },
      files: []
    })
    .select();

  if (insError) {
    console.error("ERROR al insertar en 'public_submissions':", insError.message, insError.details || "");
  } else {
    console.log("ÉXITO al insertar registro de prueba:", insData);
    
    // Clean up the test insertion
    if (insData && insData[0]?.id) {
      console.log("\n4. Limpiando inserción de prueba...");
      const { error: delError } = await supabase
        .from("public_submissions")
        .delete()
        .eq("id", insData[0].id);
      if (delError) {
        console.error("Error al eliminar registro de prueba:", delError.message);
      } else {
        console.log("ÉXITO al limpiar registro de prueba.");
      }
    }
  }
}

testConnection();
