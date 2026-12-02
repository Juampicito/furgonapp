/** Genera secretos y contraseñas de la instalación local sin reemplazar los archivos que ya existan. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
// import.meta.url identifica este archivo; fileURLToPath lo convierte a una ruta de Windows y ..
// obtiene la raíz del proyecto.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Guarda la configuración privada dentro de .tools, una carpeta excluida de Git.
const directory = path.join(root, '.tools');
// Crea .tools si no existe; recursive permite que la operación sea válida cuando ya estaba creada.
fs.mkdirSync(directory, { recursive: true });
// Define la ruta del archivo de propiedades que Spring leerá durante el arranque local.
const config = path.join(directory, 'local.properties');
// Solo genera secretos si todavía no existe la configuración: reiniciar no cambia las contraseñas
// de la instalación.
if (!fs.existsSync(config)) {
  // Enumera los cuatro perfiles para preparar una cuenta inicial de cada uno.
  const roles = ['admin', 'apoderado', 'furgonista', 'colegio'];
  // Genera 18 bytes aleatorios por contraseña y los codifica como 24 caracteres base64url, sin
  // reutilizar una clave pública fija.
  const accounts = roles.map((role) => ({
    role,
    password: crypto.randomBytes(18).toString('base64url'),
  }));
  // Genera además 48 bytes aleatorios para el secreto JWT. flag=wx exige crear un archivo nuevo y
  // evita sobrescribir uno existente.
  fs.writeFileSync(
    config,
    [
      'app.jwt-secret=' + crypto.randomBytes(48).toString('base64url'),
      'app.bootstrap.enabled=true',
      ...accounts.map((a) => 'app.bootstrap.' + a.role + '-password=' + a.password),
      '',
    ].join('\n'),
    { flag: 'wx', mode: 0o600 },
  );
  // Escribe la tabla local de correos y contraseñas para poder ingresar. Este archivo permanece
  // fuera del historial Git.
  fs.writeFileSync(
    path.join(directory, 'CUENTAS-INICIALES.md'),
    '# Cuentas iniciales de FurgonApp\n\nAcceso: http://127.0.0.1:3000\n\n| Rol | Correo | Contraseña |\n|---|---|---|\n' +
      accounts
        .map((a) => '| ' + a.role + ' | ' + a.role + '@furgonapp.local | ' + a.password + ' |')
        .join('\n') +
      '\n\nSon cuentas persistentes. Furgonista e institución deben completar sus datos reales. Este archivo y los secretos se excluyen de Git.\n',
    { flag: 'wx', mode: 0o600 },
  );
}
console.log(
  'Configuración local preparada. Cuentas iniciales en .tools/CUENTAS-INICIALES.md (privado, excluido de Git).',
);
