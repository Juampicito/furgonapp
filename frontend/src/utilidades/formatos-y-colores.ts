/**
 * FORMATOS Y CONTRASTE. Pesos chilenos, fechas, etiquetas de estados y elección de texto legible sobre colores institucionales.
 */
// Presenta un número como pesos chilenos sin decimales; modifica solo el texto mostrado, no su
// valor monetario.
export const formatearPesos = (n: number) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(n);
// Convierte la fecha recibida a un texto breve de día y mes usando la configuración es-CL.
export const formatearFecha = (value: string) =>
  new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' }).format(new Date(value));
export const labels: Record<string, string> = {
  INCOMPLETO: 'Perfil incompleto',
  PENDIENTE_VERIFICACION: 'En verificación',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
  PENDIENTE: 'Pendiente',
  SOLICITADA: 'Nueva solicitud',
  EN_REVISION: 'En revisión',
  OFERTA_ENVIADA: 'Oferta recibida',
  ACEPTADA: 'Aceptada',
  RECHAZADA: 'Rechazada',
  CANCELADA: 'Cancelada',
  ACTIVO: 'Activo',
  LICENCIA: 'Licencia de conducir',
  ANTECEDENTES: 'Certificado de antecedentes',
  HABILITACION_MENORES: 'Habilitación para trabajar con menores',
  FOTO_CONDUCTOR: 'Fotografía del conductor',
  FOTO_VEHICULO: 'Fotografía del vehículo',
};
export const communes = [
  'Macul',
  'Ñuñoa',
  'La Florida',
  'Peñalolén',
  'Maipú',
  'Santiago',
  'Providencia',
  'La Reina',
];
// Convierte cada canal sRGB a luz lineal y combina rojo, verde y azul con sus pesos para calcular
// luminancia relativa.
function luminance(hex: string) {
  // Separa el color hexadecimal en canales y los escala de 0–255 a valores entre 0 y 1.
  const rgb = hex
    .replace('#', '')
    .match(/.{2}/g)
    ?.map((v) => parseInt(v, 16) / 255) ?? [0, 0, 0];
  // La transformación por tramos convierte sRGB a intensidad lineal antes de calcular luminancia;
  // promediar los canales sin ella daría un contraste incorrecto.
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  // Combina los canales lineales con pesos perceptuales: el verde aporta más a la luminancia que el
  // rojo o el azul.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Compara contraste con blanco y texto oscuro usando luminancia relativa para el tema del colegio. */
// Compara contraste sobre el color institucional y elige texto oscuro o blanco, con negro como
// alternativa.
export function colorDeTextoLegible(hex: string) {
  // Obtiene la luminancia del fondo con la que se comparará el texto.
  const background = luminance(hex);
  // El contraste es (luminancia mayor + 0,05) / (menor + 0,05). Para blanco, la luminancia mayor es
  // 1 y el numerador resulta 1,05.
  const whiteContrast = 1.05 / (background + 0.05);
  // Calcula la razón de contraste entre el fondo y esta alternativa de color de texto.
  const darkContrast = (background + 0.05) / (luminance('#111827') + 0.05);
  // Compara la razón de contraste y prioriza una alternativa que alcance al menos 4,5:1 frente al
  // fondo.
  if (darkContrast >= 4.5 && darkContrast >= whiteContrast) return '#111827';
  return whiteContrast >= 4.5 ? '#FFFFFF' : '#000000';
}
