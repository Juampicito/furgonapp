import { notFound } from 'next/navigation';
// Convención de Next.js: [role] captura el panel y [[...section]] su sección opcional.
// Para cambiar el menú o la pantalla elegida, abrir menu-y-panel-principal.tsx.
import { ProveedorDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { MenuYPanelPrincipal } from '@/componentes/navegacion/menu-y-panel-principal';
// Lee role y section de la URL, rechaza roles desconocidos y monta el proveedor de sesión y el menú
// del panel.
export default async function Page({
  params,
}: {
  params: Promise<{ /* role: rol de acceso. */ role: string; section?: string[] }>;
}) {
  const { role, section } = await params;
  if (!['admin', 'furgonista', 'apoderado', 'colegio'].includes(role)) notFound();
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <ProveedorDatosDeSesion rolePath={role}>
      <MenuYPanelPrincipal section={section?.[0] ?? 'inicio'} />
    </ProveedorDatosDeSesion>
  );
}
