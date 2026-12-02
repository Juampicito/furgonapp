/**
 * BÚSQUEDA DE COLEGIOS CON ERRORES DE ESCRITURA. Quita tildes y compara palabras con distancia de edición; ordena primero las mejores coincidencias.
 */
import type { Institution } from '@/datos/tipos-de-datos';

// normalize(NFD) separa las tildes de sus letras. La expresión Unicode las quita; las otras
// sustituciones unifican mayúsculas y espacios.
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const ignored = new Set([
  'el',
  'la',
  'los',
  'las',
  'de',
  'del',
  'y',
  'mas',
  'prueba',
  'presentacion',
]);

// Calcula distancia de edición con programación dinámica: mínimo de inserciones, borrados y
// reemplazos para convertir una palabra en otra.
function distance(a: string, b: string): number {
  // Primera fila del cálculo de distancia de edición: convertir una cadena vacía requiere insertar
  // cada letra de la otra.
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  // Recorre letras de las dos palabras y calcula progresivamente los costos mínimos de edición.
  for (let i = 1; i <= a.length; i++) {
    // Fila siguiente de la distancia de edición; el primer valor equivale a borrar las letras ya
    // recorridas.
    const current = [i];
    // Recorre letras de las dos palabras y calcula progresivamente los costos mínimos de edición.
    for (let j = 1; j <= b.length; j++)
      /* Elige el menor costo entre insertar, borrar o reemplazar una letra; una coincidencia suma cero. */ current[
        j
      ] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] +
          /* Convierte la comparación a costo numérico: mismas letras -> 0; letras distintas -> 1 reemplazo. */ Number(
            a[i - 1] !== b[j - 1],
          ),
      );
    // La fila recién calculada pasa a ser la anterior para la siguiente letra; evita almacenar toda
    // la matriz.
    previous = current;
  }
  // Entrega el costo final para transformar la palabra completa a en la palabra completa b.
  return previous[b.length];
}

/** Puntúa coincidencias exactas, prefijos y errores de una o dos letras según la longitud de cada palabra. */
// Busca por palabras significativas y puntúa coincidencias exactas, prefijos y errores de
// escritura; elimina resultados fuera de tolerancia.
export function buscarColegiosPorNombre(institutions: Institution[], query: string): Institution[] {
  // Normaliza la consulta para que mayúsculas, tildes y separadores no impidan una coincidencia.
  const text = normalize(query);
  // Una consulta vacía devuelve todo el directorio sin aplicar filtros.
  if (!text) return institutions;
  // Separa la consulta en palabras, descarta términos poco informativos y quita repetidos con Set.
  const tokens = [...new Set(text.split(' ').filter((word) => !ignored.has(word)))];
  // Si todas las palabras eran poco informativas, utiliza una coincidencia simple del texto
  // normalizado.
  if (!tokens.length) return institutions.filter((i) => normalize(i.name).includes(text));
  // Evalúa cada colegio, elimina puntajes Infinity, ordena primero el menor costo y desempata por
  // nombre; al final devuelve solo las instituciones.
  return institutions
    .map((institution) => {
      // Normaliza el nombre del colegio para compararlo con las palabras de la consulta.
      const name = normalize(institution.name);
      // Divide el nombre del colegio en palabras comparables con cada término de la búsqueda.
      const words = name.split(' ');
      // Las puntuaciones menores son mejores; una coincidencia completa recibe -10 para aparecer
      // antes que aproximaciones.
      let score = name.includes(text) ? -10 : 0;
      // Comprueba cada palabra significativa de la consulta contra las palabras del nombre del
      // colegio.
      for (const token of tokens) {
        // Busca la mejor coincidencia de esta palabra: exacta vale 0, prefijo 0,25 y las demás usan
        // distancia de edición.
        const best = Math.min(
          ...words.map((word) =>
            word === token
              ? 0
              : word.startsWith(token)
                ? 0.25
                : token.length >= 4
                  ? distance(token, word)
                  : Infinity,
          ),
        );
        // Las palabras largas toleran hasta dos cambios, las medianas uno y las cortas solo
        // coincidencia o prefijo.
        const tolerance = token.length >= 8 ? 2 : token.length >= 4 ? 1 : 0.25;
        // Descarta este colegio si una palabra no tiene ninguna coincidencia dentro del margen de
        // errores admitido.
        if (best > tolerance) return { institution, score: Infinity };
        // Suma el costo de la mejor coincidencia de esta palabra para ordenar el colegio frente a los
        // demás.
        score += best;
      }
      return { institution, score };
    })
    .filter((result) => Number.isFinite(result.score))
    .sort((a, b) => a.score - b.score || a.institution.name.localeCompare(b.institution.name, 'es'))
    .map((result) => result.institution);
}
