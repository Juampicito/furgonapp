import { notFound } from 'next/navigation';
// Convención de Next.js: [role] captura el panel y [[...section]] su sección opcional.
// Para cambiar el menú o la pantalla elegida, abrir menu-y-panel-principal.tsx.
import { ProveedorDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { MenuYPanelPrincipal } from '@/componentes/navegacion/menu-y-panel-principal';
export default async function Page({
  params,
}: {
  params: Promise<{ role: string; section?: string[] }>;
}) {
  const { role, section } = await params;
  if (!['admin', 'furgonista', 'apoderado', 'colegio'].includes(role)) notFound();
  return (
    <ProveedorDatosDeSesion rolePath={role}>
      <MenuYPanelPrincipal section={section?.[0] ?? 'inicio'} />
    </ProveedorDatosDeSesion>
  );
}
