import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  // Esta clave es pública para el navegador: restringir dominios y APIs en Google Cloud.
  // Nunca colocar aquí una clave privada del servidor.
  return NextResponse.json(
    { key: process.env.GOOGLE_MAPS_BROWSER_KEY || '' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
