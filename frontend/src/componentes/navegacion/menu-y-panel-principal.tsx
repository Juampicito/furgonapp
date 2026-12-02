'use client';

/**
 * MENÚ Y SECCIÓN VISIBLE. nav define los accesos por rol; content elige qué pantalla abrir al pulsarlos.
 */
import { useState } from 'react';
import Link from 'next/link';
import {
  BusFront,
  LayoutDashboard,
  Users,
  GraduationCap,
  FileCheck2,
  MessageSquare,
  Bell,
  MapPin,
  LogOut,
  ChevronDown,
  Menu,
  X,
  RefreshCw,
  ShieldCheck,
  UserRound,
  ArrowUpRight,
  Armchair,
} from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Avatar, EstadoVacio } from '@/componentes/controles/botones-formularios-y-modales';
import { cerrarSesion, rutaPorRol } from '@/conexion-con-servidor/cliente-api';

import type { Role } from '@/datos/tipos-de-datos';
import { InicioFurgonista } from '@/pantallas/furgonista/inicio-y-resumen';
import { CompletarPerfilFurgonista } from '@/pantallas/furgonista/completar-mi-perfil';
import { MisDocumentos } from '@/pantallas/furgonista/mis-documentos';
import { MiCobertura } from '@/pantallas/furgonista/mi-cobertura';
import { MisColegios } from '@/pantallas/apoderado/mis-colegios';
import { MiColegio } from '@/pantallas/colegio/datos-y-colores-de-mi-colegio';
import { MisCotizaciones } from '@/pantallas/cotizaciones/mis-cotizaciones';
import { MisContratos } from '@/pantallas/contratos/mis-contratos';
import { MisDatosPersonales } from '@/pantallas/mi-cuenta/mis-datos-personales';
import { PanelAdministrador } from '@/pantallas/administrador/usuarios-y-revisiones';
import { MisNotificaciones } from '@/pantallas/notificaciones/mis-notificaciones';

// Cada entrada es [ruta de sección, texto del menú, icono].
// Para cambiar qué opciones ve un rol, editar aquí; los permisos reales viven en el backend.
const nav = {
  ADMIN: [
    ['inicio', 'Vista general', LayoutDashboard],
    ['usuarios', 'Usuarios', Users],
    ['furgonistas', 'Furgonistas', BusFront],
    ['apoderados', 'Apoderados', UserRound],
    ['colegios', 'Colegios', GraduationCap],
    ['vehiculos', 'Vehículos', BusFront],
    ['documentos', 'Documentación', FileCheck2],
    ['cotizaciones', 'Cotizaciones', MessageSquare],
    ['contratos', 'Contratos', FileCheck2],
    ['cupos', 'Cupos', Armchair],
  ],
  FURGONISTA: [
    ['inicio', 'Vista general', LayoutDashboard],
    ['perfil', 'Mi perfil y vehículo', BusFront],
    ['documentos', 'Documentación', FileCheck2],
    ['cobertura', 'Área de cobertura', MapPin],
    ['cotizaciones', 'Cotizaciones', MessageSquare],
    ['contratos', 'Contratos', FileCheck2],
  ],
  APODERADO: [
    ['inicio', 'Mis instituciones', GraduationCap],
    ['cotizaciones', 'Mis cotizaciones', MessageSquare],
    ['contratos', 'Mis contratos', FileCheck2],
    ['perfil', 'Mi perfil', UserRound],
  ],
  COLEGIO: [
    ['inicio', 'Mi institución', GraduationCap],
    ['perfil', 'Mi cuenta', UserRound],
  ],
} as const;
const roleNames: Record<Role, string> = {
  ADMIN: 'Administrador',
  FURGONISTA: 'Furgonista',
  APODERADO: 'Apoderado',
  COLEGIO: 'Colegio',
};
// Combina el menú permitido para cada rol con la sección de pantalla elegida. Los permisos
// definitivos se vuelven a comprobar en el servidor.
export function MenuYPanelPrincipal({ section }: { section: string }) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // menu guarda si el menú lateral móvil está abierto; setMenu lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [menu, setMenu] = useState(false);
  // Lee el rol que devolvió el servidor; no lo obtiene de un campo editable de la pantalla.
  const role = data.user.role;
  // Construye la ruta base del panel usando el rol autenticado, para enlazar sus distintas
  // secciones.
  const root = `/${rutaPorRol[role]}`;
  // Cuenta avisos que todavía tienen read=false para mostrar la insignia del menú.
  const unread = data.notifications.filter((n) => !n.read).length;
  // Busca la entrada del menú que coincide con section; si no existe, se mostrará una sección
  // desconocida.
  const active = nav[role].find((item) => item[0] === section);
  const title =
    section === 'notificaciones' ? 'Notificaciones' : (active?.[1] ?? 'Página no encontrada');
  // Este es el cruce entre el clic en el menú y el archivo de pantalla que se abre.
  // Selecciona el componente que se mostrará según section y el rol de la cuenta; un elemento del
  // menú termina entrando en esta función.
  const content = () => {
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (section === 'notificaciones')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <MisNotificaciones />
      );
    if (!active)
      // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
      // estado y los datos calculados arriba.
      return (
        <EstadoVacio title="Esta sección no existe">
          <Link href={root}>Volver al inicio</Link>
        </EstadoVacio>
      );
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (role === 'ADMIN')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <PanelAdministrador section={section} />
      );
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (section === 'cotizaciones')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <MisCotizaciones />
      );
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (section === 'contratos')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <MisContratos />
      );
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (role === 'FURGONISTA') {
      // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
      // las alternativas siguientes.
      if (section === 'inicio')
        /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
          <InicioFurgonista />
        );
      // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
      // las alternativas siguientes.
      if (section === 'perfil')
        /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
          <CompletarPerfilFurgonista />
        );
      // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
      // las alternativas siguientes.
      if (section === 'documentos')
        /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
          <MisDocumentos />
        );
      // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
      // las alternativas siguientes.
      if (section === 'cobertura')
        /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
          <MiCobertura />
        );
    }
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (section === 'perfil')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <MisDatosPersonales />
      );
    // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con
    // las alternativas siguientes.
    if (role === 'COLEGIO')
      /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
        <MiColegio />
      );
    // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
    // estado y los datos calculados arriba.
    return <MisColegios />;
  };
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="app-shell">
      {menu && (
        <button
          className="sidebar-scrim"
          aria-label="Cerrar menú"
          onClick={() =>
            /* Actualiza si el menú lateral móvil está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setMenu(
              false,
            )
          }
        />
      )}
      <aside className={`sidebar ${menu ? 'open' : ''}`}>
        <Link href={root} className="brand">
          <span className="brand-icon">
            <BusFront size={24} />
          </span>
          Furgon<span>App</span>
          <i />
        </Link>
        <div className="workspace-label">
          <span>
            {role === 'ADMIN' ? <ShieldCheck size={16} /> : <BusFront size={16} />}
            {roleNames[role]}
          </span>
          <ChevronDown size={15} />
        </div>
        <span className="nav-caption">MI ESPACIO</span>
        <nav>
          {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
          {nav[role].map(([path, label, Icon]) => (
            <Link
              key={path}
              onClick={() =>
                /* Actualiza si el menú lateral móvil está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setMenu(
                  false,
                )
              }
              className={section === path ? 'active' : ''}
              href={`${root}${path === 'inicio' ? '' : `/${path}`}`}
            >
              <Icon size={19} />
              {label}
              {path === 'cotizaciones' &&
                data.quotes.some((q) => ['SOLICITADA', 'OFERTA_ENVIADA'].includes(q.status)) && (
                  <span className="nav-dot" />
                )}
            </Link>
          ))}
          <Link
            className={section === 'notificaciones' ? 'active' : ''}
            href={`${root}/notificaciones`}
            onClick={() =>
              /* Actualiza si el menú lateral móvil está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setMenu(
                false,
              )
            }
          >
            <Bell size={19} />
            Notificaciones{unread > 0 && <span className="nav-number">{unread}</span>}
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <ShieldCheck size={22} />
            <strong>Juntos, en cada trayecto.</strong>
            <p>Un espacio para conectar a tu comunidad.</p>
          </div>
          <button className="switch-role" onClick={cerrarSesion}>
            <LogOut size={17} />
            Cerrar sesión
            <ArrowUpRight size={15} />
          </button>
          <div className="sidebar-user">
            <Avatar initials={`${data.user.firstName[0]}${data.user.lastName[0]}`} />
            <div>
              <strong>
                {data.user.firstName} {data.user.lastName}
              </strong>
              <small>{roleNames[role]}</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div>
            <button
              className="icon-button mobile-menu"
              onClick={() =>
                /* Actualiza si el menú lateral móvil está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setMenu(
                  !menu,
                )
              }
              aria-label="Abrir menú"
            >
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
            <span className="breadcrumb">
              Mi espacio <span>/</span> <strong>{title}</strong>
            </span>
          </div>
          <div className="topbar-actions">
            <span className="demo-pill">
              <span /> Mi cuenta
            </span>
            <button
              className="icon-button"
              aria-label="Actualizar panel"
              disabled={busy}
              onClick={() =>
                /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ run(
                  async () => /* Operación que run ejecutará antes de recargar el panel y mostrar el resultado. */ {},
                  'Panel actualizado',
                )
              }
            >
              <RefreshCw size={18} />
            </button>
            <Link
              href={`${root}/notificaciones`}
              className="notification-button"
              aria-label={`Notificaciones: ${unread} sin leer`}
            >
              <Bell size={21} />
              {unread > 0 && <i />}
            </Link>
            <Avatar initials={`${data.user.firstName[0]}${data.user.lastName[0]}`} />
          </div>
        </header>
        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {role === 'ADMIN' ? 'EL PULSO DE TU COMUNIDAD' : 'QUÉ BUENO TENERTE POR AQUÍ'}
              </span>
              <h1>
                {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
                {section === 'inicio'
                  ? role === 'COLEGIO'
                    ? 'Tu institución, más conectada'
                    : `Hola, ${data.user.firstName} 👋`
                  : title}
              </h1>
              <p>
                {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
                {section === 'inicio'
                  ? 'Todo listo para seguir acompañando cada viaje.'
                  : 'Organiza tu día con toda la información a mano.'}
              </p>
            </div>
            <span className="today">
              {new Intl.DateTimeFormat('es-CL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }).format(new Date())}
            </span>
          </div>
          {content()}
          <footer className="dashboard-footer">
            <span>FurgonApp · Conectamos tu comunidad</span>
            <span>Transporte escolar</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
