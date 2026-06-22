import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RUHA — Dashboard de Validación de EETT",
  description: "Avance de validación de Especificaciones Técnicas del proyecto RUHA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
