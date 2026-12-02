/**
 * FORMA DE LOS DATOS JSON. Define qué campos usa cada pantalla. Estos nombres coinciden con la API; no son tablas ni reglas de validación.
 */
export type Role = 'ADMIN' | 'FURGONISTA' | 'APODERADO' | 'COLEGIO';
export type ProfileStatus = 'INCOMPLETO' | 'PENDIENTE_VERIFICACION' | 'APROBADO' | 'RECHAZADO';
export type DocumentStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
export type DocumentType =
  'LICENCIA' | 'ANTECEDENTES' | 'HABILITACION_MENORES' | 'FOTO_CONDUCTOR' | 'FOTO_VEHICULO';
export type QuoteStatus =
  'SOLICITADA' | 'EN_REVISION' | 'OFERTA_ENVIADA' | 'ACEPTADA' | 'RECHAZADA' | 'CANCELADA';
export interface User {
  // id: identificador único UUID del registro.
  id: string;
  // email: correo electrónico.
  email: string;
  /** Permiso de acceso de la cuenta. */
  role: Role;
  // firstName: nombres del usuario.
  firstName: string;
  // lastName: apellidos del usuario.
  lastName: string;
  // rut: RUT declarado.
  rut: string;
  // phone: teléfono de contacto.
  phone: string;
  // address: dirección escrita.
  address: string;
  /** Indica si la cuenta puede operar. */
  active: boolean;
}
export interface Vehicle {
  // id: identificador único UUID del registro.
  id: string;
  // plate: patente del vehículo.
  plate: string;
  // brand: marca del vehículo.
  brand: string;
  // model: modelo del vehículo.
  model: string;
  // manufactureYear: año de fabricación.
  manufactureYear: number;
  // color: color del furgón.
  color: string;
  /** Total de asientos del furgón. */
  capacity: number;
  /** UUID de una imagen pública. */
  photoId: string | null;
  /** Asientos ocupados por contratos activos. */
  occupied: number;
  /** Asientos disponibles: capacity menos occupied. */
  available: number;
}
export interface Driver {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID de la cuenta del perfil. */
  userId: string;
  // name: nombre del establecimiento.
  name: string;
  // initials: iniciales usadas si falta fotografía.
  initials: string;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: ProfileStatus;
  /** UUID de una imagen pública. */
  photoId: string | null;
  // bio: presentación escrita del servicio.
  bio: string;
  vehicle: Vehicle | null;
  // communes: comunas atendidas cuando no hay territorio dibujado.
  communes: string[];
  // institutionIds: UUID de colegios atendidos.
  institutionIds: string[];
  /** Tipos aprobados; no incluye los archivos privados. */
  verifiedDocuments: DocumentType[];
  /** Vértices de la zona dibujada. */
  territory: TerritoryPoint[];
}
export interface TerritoryPoint {
  /* latitude: latitud, entre -90 y 90. */ latitude: number;
  /* longitude: longitud, entre -180 y 180. */ longitude: number;
}
export interface Institution {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID de la cuenta propietaria. */
  ownerId: string;
  // name: nombre del establecimiento.
  name: string;
  // rbd: RBD del colegio.
  rbd: string;
  // address: dirección escrita.
  address: string;
  // region: región.
  region: string;
  // commune: comuna.
  commune: string;
  /** Identificador elegido en Google Places. */
  placeId?: string | null;
  /** Latitud. */
  latitude?: number | null;
  /** Longitud. */
  longitude?: number | null;
  // phone: teléfono de contacto.
  phone: string;
  // email: correo electrónico.
  email: string;
  // description: descripción pública del colegio.
  description: string;
  // logoId: UUID del logo público.
  logoId: string | null;
  // primaryColor: color principal institucional.
  primaryColor: string;
  // secondaryColor: color secundario institucional.
  secondaryColor: string;
}
export interface DriverDocument {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID del perfil furgonista. */
  driverId: string;
  // type: tipo de requisito documental.
  type: DocumentType;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: DocumentStatus;
  // filename: nombre con que se descarga el archivo.
  filename: string;
  // reviewNote: observación de la revisión documental.
  reviewNote: string | null;
  // updatedAt: instante de última modificación.
  updatedAt: string;
}
export interface Quote {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID de la cuenta apoderado. */
  guardianId: string;
  /** UUID del perfil furgonista. */
  driverId: string;
  /** UUID del colegio. */
  institutionId: string;
  // address: dirección escrita.
  address: string;
  // commune: comuna.
  commune: string;
  /** Mensualidad sugerida por el servidor; actualmente simulada. */
  suggestedPrice: number;
  /** Mensualidad ofrecida por el furgonista, o null antes de ofertar. */
  offeredPrice: number | null;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: QuoteStatus;
  // createdAt: instante de creación.
  createdAt: string;
  // guardianName: nombre del apoderado para mostrar en pantalla.
  guardianName: string;
  // guardianPhone: teléfono del apoderado involucrado.
  guardianPhone: string;
  // guardianEmail: correo del apoderado involucrado.
  guardianEmail: string;
  // driverName: nombre del furgonista.
  driverName: string;
  // institutionName: nombre del colegio.
  institutionName: string;
}
export interface Contract {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID de la cotización de origen. */
  quoteId: string;
  /** UUID del perfil furgonista. */
  driverId: string;
  /** UUID del colegio. */
  institutionId: string;
  /** Precio acordado; no implica un cobro. */
  monthlyPrice: number;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: 'ACTIVO' | 'CANCELADO';
  // createdAt: instante de creación.
  createdAt: string;
  // guardianName: nombre del apoderado para mostrar en pantalla.
  guardianName: string;
  // driverName: nombre del furgonista.
  driverName: string;
  // institutionName: nombre del colegio.
  institutionName: string;
  // paymentStatus: estado informativo de pagos, aún sin integración.
  paymentStatus: string;
}
export interface Notification {
  // id: identificador único UUID del registro.
  id: string;
  /** UUID de la cuenta del perfil. */
  userId: string;
  // title: título visible del aviso o componente.
  title: string;
  // message: mensaje legible del aviso o error.
  message: string;
  /** UUID de la cotización de origen. */
  quoteId: string | null;
  // read: indicador de aviso leído.
  read: boolean;
  // createdAt: instante de creación.
  createdAt: string;
}
export interface Workspace {
  /** Cuenta autenticada. */
  user: User;
  /** Directorio de colegios. */
  institutions: Institution[];
  /** Perfiles visibles según el rol. */
  drivers: Driver[];
  /** Documentos permitidos para esta cuenta; pueden omitirse. */
  documents?: DriverDocument[];
  /** Cuentas visibles solo para administración. */
  users?: User[];
  /** UUID de los colegios favoritos del apoderado. */
  savedInstitutionIds?: string[];
  /** Cotizaciones filtradas por la cuenta actual. */
  quotes: Quote[];
  /** Contratos visibles para la cuenta actual. */
  contracts: Contract[];
  /** Avisos internos visibles para la cuenta. */
  notifications: Notification[];
  /** Margen máximo sobre la estimación; lo decide el servidor. */
  maxPriceDeviationPercentage: number;
}
export interface AuthResponse {
  /** JWT que se guarda en sessionStorage de esta pestaña. */
  token: string;
  /** Cuenta autenticada. */
  user: User;
}
