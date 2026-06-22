import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

export type EETT = {
  item: number;
  cod: string | null;
  descripcion: string | null;
  tipo: string | null;
  cant: number | null;
  prioridad_especialidad: string | null;
  nivel_prioridad: string | null;
  especialidad: string | null;
  equipos_interes: string | null;
  asignado: string | null;
  estado: string | null;
  submotivo: string | null;
  severidad: string | null;
  link_informe: string | null;
  propuesta: string | null;
  estado_subsanacion: string | null;
  link_eett: string | null;
  link_carpeta: string | null;
};
