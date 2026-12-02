/** Descarga Maven desde Apache y verifica SHA-512 antes de que start.ps1 lo descomprima. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
// Resuelve la carpeta de herramientas; si no llegó un argumento, utiliza .tools dentro del
// directorio actual.
const directory = path.resolve(process.argv[2] ?? '.tools');
// Fija la distribución y versión de Maven que utilizará este proyecto. El archivo .sha512 del mismo
// origen permite comprobar integridad.
const url =
  'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip';
// Inicia en paralelo la descarga del ZIP y su checksum; Promise.all espera ambas respuestas antes
// de continuar.
const [binary, checksum] = await Promise.all([fetch(url), fetch(`${url}.sha512`)]);
// Detiene la preparación si cualquiera de las dos descargas respondió un estado HTTP de error.
if (!binary.ok || !checksum.ok) throw new Error('No se pudo descargar Maven.');
// Convierte el cuerpo del ZIP a Buffer para calcular el hash y escribir exactamente esos mismos
// bytes.
const data = Buffer.from(await binary.arrayBuffer());
// Lee el hash publicado, quita espacios y toma la primera palabra del archivo de checksum.
const expected = (await checksum.text()).trim().split(/\s+/)[0];
// Calcula SHA-512 del ZIP y lo compara con el publicado. Si no coinciden, no guarda ni utiliza ese
// paquete.
if (createHash('sha512').update(data).digest('hex') !== expected)
  throw new Error('SHA-512 incorrecto.');
// Crea la carpeta de herramientas si falta, conservando su contenido si ya existía.
await fs.mkdir(directory, { recursive: true });
// Guarda los bytes que ya pasaron la comprobación; el script de PowerShell los descomprime después.
await fs.writeFile(path.join(directory, 'maven.zip'), data);
