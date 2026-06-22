# RUHA Dashboard — Validación de EETT

Dashboard público desplegado en **Vercel** que muestra el avance de validación de las 867 EETT del proyecto RUHA. Los datos se sirven desde **Supabase**, sincronizado desde tu Google Sheet.

## Arquitectura

```
Google Sheet  ──(sync)──►  Supabase (tabla eett)  ──(API)──►  Next.js en Vercel
```

## 1. Configurar Supabase

Crea un nuevo proyecto en [supabase.com](https://supabase.com) y ejecuta este SQL en el editor:

```sql
create table eett (
  item integer primary key,
  cod text,
  descripcion text,
  tipo text,
  cant integer,
  prioridad_especialidad text,
  nivel_prioridad text,
  especialidad text,
  equipos_interes text,
  asignado text,
  estado text,
  submotivo text,
  severidad text,
  link_informe text,
  propuesta text,
  estado_subsanacion text,
  link_eett text,
  link_carpeta text,
  updated_at timestamptz default now()
);

-- Permitir lectura pública (anon)
alter table eett enable row level security;
create policy "public read" on eett for select using (true);
```

## 2. Cargar datos desde Google Sheets

Tres opciones, de más simple a más automática:

**A. Manual (una vez):** exporta la hoja `VALIDACION_EETT` como CSV y usa el botón "Import data from CSV" en Supabase Table Editor.

**B. Sincronización periódica:** usa [Sheet2DB](https://sheet2db.com), [Bracket](https://bracket.so) o un Google Apps Script que haga `INSERT ... ON CONFLICT (item) DO UPDATE` cada N minutos contra el endpoint REST de Supabase.

**C. Google Apps Script (recomendado):** en tu Sheet → Extensiones → Apps Script, pega un script que lea el rango y haga `POST` a `https://<proyecto>.supabase.co/rest/v1/eett` con header `apikey: <service_role_key>` y `Prefer: resolution=merge-duplicates`. Programa un trigger cada hora.

## 3. Desplegar en Vercel

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <tu-repo-en-github>
git push -u origin main
```

Luego en [vercel.com](https://vercel.com):
1. Import Git Repository
2. Variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<proyecto>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `<anon public key>`
3. Deploy

## Desarrollo local

```bash
npm install
cp .env.example .env.local  # y rellena las variables
npm run dev
```
