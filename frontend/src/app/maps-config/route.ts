import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Responde GET /maps-config con la clave pública de navegador; no publica claves privadas de
// servidor y evita cachear la respuesta.
export function GET() {
  // Esta clave es pública para el navegador: restringir dominios y APIs en Google Cloud.
  // Nunca colocar aquí una clave privada del servidor.
  return NextResponse.json(
    { key: process.env.GOOGLE_MAPS_BROWSER_KEY || '' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
