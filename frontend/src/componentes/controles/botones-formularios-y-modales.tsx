'use client';

/**
 * CONTROLES VISUALES REUTILIZABLES. Botones, campos, estados, tarjetas, cupos y diálogos; las reglas del negocio están en el servidor.
 */
import {
  useEffect,
  useRef,
  useId,
  cloneElement,
  isValidElement,
  type ReactNode,
  type ButtonHTMLAttributes,
} from 'react';
import { X, ShieldCheck, BusFront, ArrowRight, Inbox } from 'lucide-react';
import { labels, formatearPesos } from '@/utilidades/formatos-y-colores';
import type { Driver, Vehicle } from '@/datos/tipos-de-datos';
// Aplica la variante visual del botón y reenvía sus propiedades HTML: disabled, type y onClick
// siguen comportándose como en un button normal.
export function Boton({
  children,
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <button className={`button ${variant}`} {...props}>
      {children}
    </button>
  );
}
// Traduce el estado a un texto y color semántico: positivo, negativo o pendiente. No cambia el
// estado del registro.
export function EtiquetaEstado({
  status,
  children,
}: {
  /* status: estado actual del registro. */ status?: string;
  children?: ReactNode;
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <span
      className={`badge ${status === 'APROBADO' || status === 'ACTIVO' || status === 'ACEPTADA' ? 'positive' : status?.includes('RECHAZ') || status === 'CANCELADA' ? 'negative' : 'pending'}`}
    >
      {children || labels[status || ''] || status}
    </span>
  );
}
// Muestra título y explicación cuando una lista o búsqueda todavía no tiene resultados.
export function EstadoVacio({
  title,
  children,
}: {
  /* title: título visible del aviso o componente. */ title: string;
  children?: ReactNode;
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="empty">
      <Inbox size={34} />
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}
// Presenta un número o dato de resumen con etiqueta, icono y texto secundario.
export function Indicador({
  label,
  value,
  foot,
  icon,
}: {
  label: string;
  value: ReactNode;
  foot: string;
  icon: ReactNode;
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="stat">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  );
}
// Muestra la fotografía pública si existe su UUID; en caso contrario utiliza las iniciales.
export function Avatar({
  photoId,
  initials,
  large = false,
}: {
  // photoId: UUID de una foto pública.
  photoId?: string | null;
  // initials: iniciales usadas si falta fotografía.
  initials: string;
  large?: boolean;
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className={`avatar ${large ? 'large' : ''}`}>
      {photoId ? <img src={`/api/media/${photoId}`} alt="" /> : initials}
    </div>
  );
}
// Presenta ocupados y disponibles calculados por el servidor; el progress usa capacidad total como
// máximo.
export function CuposDelVehiculo({ vehicle }: { vehicle: Vehicle }) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="capacity">
      <div>
        <span>
          {vehicle.occupied} de {vehicle.capacity} ocupados
        </span>
        <strong>{vehicle.available} disponibles</strong>
      </div>
      <progress max={vehicle.capacity} value={vehicle.occupied} aria-label="Cupos ocupados" />
    </div>
  );
}
// Muestra perfil público, vehículo, cobertura y precio sugerido; si recibió onSelect habilita abrir
// la ficha y cotizar.
export function TarjetaFurgonista({
  driver,
  onSelect,
  suggestedPrice,
}: {
  driver: Driver;
  onSelect?: () => void;
  // suggestedPrice: mensualidad sugerida por el servidor.
  suggestedPrice?: number;
}) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <article className="driver-card">
      <div className="driver-head">
        <Avatar photoId={driver.photoId} initials={driver.initials} />
        <div>
          <h3>{driver.name}</h3>
          <span className="muted">Transporte escolar</span>
        </div>
        <ShieldCheck size={21} className="green" />
      </div>
      <div className="vehicle-preview">
        {driver.vehicle?.photoId ? (
          <img
            alt={`Furgón ${driver.vehicle.brand} ${driver.vehicle.model}`}
            src={`/api/media/${driver.vehicle.photoId}`}
          />
        ) : (
          <BusFront size={60} />
        )}
        <span>
          {driver.vehicle?.brand} {driver.vehicle?.model}
        </span>
      </div>
      <div className="driver-info">
        <EtiquetaEstado status={driver.status} />
        <p>
          {driver.territory?.length
            ? 'Zona de trabajo delimitada en el mapa'
            : driver.communes.join(' · ')}
        </p>
        {driver.vehicle && <CuposDelVehiculo vehicle={driver.vehicle} />}
        {suggestedPrice !== undefined && (
          <div className="card-price">
            <small>Valor sugerido · simulado</small>
            <strong>
              {formatearPesos(suggestedPrice)} <span>/ mes</span>
            </strong>
          </div>
        )}
        {onSelect && (
          <Boton variant="secondary" onClick={onSelect}>
            Ver perfil y cotizar <ArrowRight size={16} />
          </Boton>
        )}
      </div>
    </article>
  );
}
// Usa dialog nativo para mostrar una ventana modal, abrirla al montar y cerrarla al desmontar;
// onClose cambia el estado de la pantalla dueña.
export function Modal({
  title,
  children,
  onClose,
}: {
  // title: título visible del aviso o componente.
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  // Referencia persistente a referencia al dialog HTML para abrirlo y cerrarlo; modificar current
  // no vuelve a dibujar React por sí solo.
  const ref = useRef<HTMLDialogElement>(null);
  // Abre el dialog cuando el componente aparece; la función de limpieza lo cierra cuando se retira
  // de la pantalla.
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o
    // ejecutar de nuevo el efecto.
    return () => dialog?.close();
  }, []);
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <dialog
      className="modal"
      ref={ref}
      onCancel={onClose}
      onClick={(
        e,
      ) => /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ {
        // Un clic sobre el fondo del dialog lo cierra; un clic dentro de su contenido no debe
        // cerrarlo.
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Cerrar">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
// Asocia la etiqueta visible con el control mediante aria-labelledby; conserva sin cambios otros
// componentes que lleguen como children.
export function Campo({ label, children }: { label: string; children: ReactNode }) {
  // Genera un identificador estable para asociar controles, etiquetas o sugerencias sin chocar con
  // otra instancia del componente.
  const labelId = useId();
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <label className="field">
      <span id={labelId}>{label}</span>
      {isValidElement<{ 'aria-labelledby'?: string }>(children) &&
      typeof children.type === 'string' &&
      ['input', 'select', 'textarea'].includes(children.type)
        ? cloneElement(children, { 'aria-labelledby': labelId })
        : children}
    </label>
  );
}
