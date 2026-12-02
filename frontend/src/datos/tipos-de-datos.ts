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
  id: string;
  email: string;
  /** Permiso de acceso de la cuenta. */
  role: Role;
  firstName: string;
  lastName: string;
  rut: string;
  phone: string;
  address: string;
  /** Indica si la cuenta puede operar. */
  active: boolean;
}
export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  manufactureYear: number;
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
  id: string;
  /** UUID de la cuenta del perfil. */
  userId: string;
  name: string;
  initials: string;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: ProfileStatus;
  /** UUID de una imagen pública. */
  photoId: string | null;
  bio: string;
  vehicle: Vehicle | null;
  communes: string[];
  institutionIds: string[];
  /** Tipos aprobados; no incluye los archivos privados. */
  verifiedDocuments: DocumentType[];
  /** Vértices de la zona dibujada. */
  territory: TerritoryPoint[];
}
export interface TerritoryPoint { latitude: number; longitude: number; }
export interface Institution {
  id: string;
  /** UUID de la cuenta propietaria. */
  ownerId: string;
  name: string;
  rbd: string;
  address: string;
  region: string;
  commune: string;
  /** Identificador elegido en Google Places. */
  placeId?: string | null;
  /** Latitud. */
  latitude?: number | null;
  /** Longitud. */
  longitude?: number | null;
  phone: string;
  email: string;
  description: string;
  logoId: string | null;
  primaryColor: string;
  secondaryColor: string;
}
export interface DriverDocument {
  id: string;
  /** UUID del perfil furgonista. */
  driverId: string;
  type: DocumentType;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: DocumentStatus;
  filename: string;
  reviewNote: string | null;
  updatedAt: string;
}
export interface Quote {
  id: string;
  /** UUID de la cuenta apoderado. */
  guardianId: string;
  /** UUID del perfil furgonista. */
  driverId: string;
  /** UUID del colegio. */
  institutionId: string;
  address: string;
  commune: string;
  /** Mensualidad sugerida por el servidor; actualmente simulada. */
  suggestedPrice: number;
  /** Mensualidad ofrecida por el furgonista, o null antes de ofertar. */
  offeredPrice: number | null;
  /** Estado del registro; consultar el tipo correspondiente. */
  status: QuoteStatus;
  createdAt: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  driverName: string;
  institutionName: string;
}
export interface Contract {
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
  createdAt: string;
  guardianName: string;
  driverName: string;
  institutionName: string;
  paymentStatus: string;
}
export interface Notification {
  id: string;
  /** UUID de la cuenta del perfil. */
  userId: string;
  title: string;
  message: string;
  /** UUID de la cotización de origen. */
  quoteId: string | null;
  read: boolean;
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
