/**
 * Google Apps Script para sincronizar la hoja VALIDACION_EETT con Supabase.
 *
 * Cómo usar:
 * 1. Abre tu Google Sheet -> Extensiones -> Apps Script.
 * 2. Pega este código.
 * 3. Edita SUPABASE_URL y SUPABASE_SERVICE_KEY (usa la service_role key, NO la anon).
 * 4. Guarda. Ejecuta syncToSupabase() una vez para autorizar.
 * 5. Triggers (ícono de reloj) -> añade trigger horario para syncToSupabase.
 */

const SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
const SUPABASE_SERVICE_KEY = "TU_SERVICE_ROLE_KEY_AQUI";
const SHEET_NAME = "VALIDACION_EETT";
const TABLE = "eett";

function syncToSupabase() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error("Hoja no encontrada: " + SHEET_NAME);

  // La fila 1 es título agrupado, la fila 2 son los encabezados reales, datos desde fila 3.
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const values = sheet.getRange(3, 1, lastRow - 2, lastCol).getValues();

  const rows = values
    .filter((r) => r[0] !== "" && r[0] !== null)
    .map((r) => ({
      item: Number(r[0]),
      cod: String(r[1] ?? ""),
      descripcion: String(r[2] ?? ""),
      tipo: String(r[3] ?? ""),
      cant: Number(r[4]) || null,
      prioridad_especialidad: String(r[5] ?? ""),
      nivel_prioridad: String(r[6] ?? ""),
      especialidad: String(r[7] ?? ""),
      equipos_interes: String(r[8] ?? ""),
      asignado: String(r[9] ?? ""),
      estado: String(r[10] ?? ""),
      submotivo: String(r[11] ?? ""),
      severidad: String(r[12] ?? ""),
      link_informe: String(r[13] ?? ""),
      propuesta: String(r[14] ?? ""),
      estado_subsanacion: String(r[15] ?? ""),
      link_eett: String(r[16] ?? ""),
      link_carpeta: String(r[17] ?? ""),
    }));

  // Sube en lotes de 500
  const batchSize = 500;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const res = UrlFetchApp.fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
      method: "post",
      contentType: "application/json",
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: "Bearer " + SUPABASE_SERVICE_KEY,
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      payload: JSON.stringify(batch),
      muteHttpExceptions: true,
    });
    Logger.log(`Lote ${i / batchSize + 1}: ${res.getResponseCode()}`);
    if (res.getResponseCode() >= 300) Logger.log(res.getContentText());
  }
  Logger.log(`Sincronizadas ${rows.length} filas.`);
}
