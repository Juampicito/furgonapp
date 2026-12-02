# Cargar datos de prueba en el servidor encendido

En el computador que ejecuta FurgonApp, abre una terminal en la raíz del proyecto:

```powershell
node scripts/poblar-datos.mjs
```

No requiere reiniciar, activar el modo presentación ni abrir la base. Usa la API de
`http://127.0.0.1:8080/api` con las mismas reglas de negocio de la interfaz. Si el
backend solo está accesible a través de Next.js, añade `--api http://127.0.0.1:3000/api`.

La carga agrega 2 cuentas de colegio, 3 furgonistas aprobados con vehículos de 16
asientos, 8 apoderados, cobertura, documentos de ejemplo y colegios guardados.
Prepara 8 cotizaciones: 2 solicitadas, 2 con oferta, 3 aceptadas con contrato y 1
rechazada. Las acciones generan las notificaciones habituales.

Todos los registros son ficticios. Las coordenadas son ilustrativas y los
identificadores de lugar no provienen de Google. Las imágenes son marcadores;
los documentos dicen que no tienen validez oficial.

## Acceso y recuperación

La cuenta administradora se obtiene de `.tools/local.properties`; si no funciona,
se intenta la cuenta administradora del escenario de presentación. El script no
crea administradores ni cambia contraseñas existentes. Si el servidor utiliza
otra cuenta, configura `FURGONAPP_ADMIN_EMAIL` y `FURGONAPP_ADMIN_PASSWORD` en la
terminal antes de ejecutar el comando. No compartas esas claves por Git.

La contraseña de las 13 cuentas nuevas se genera para esa instalación y queda
en `.tools/CUENTAS-CARGA.md`. Los correos tienen el formato
`carga.apoderado1@furgonapp.test`, `carga.furgonista1@furgonapp.test` y
`carga.colegio1@furgonapp.test`. Los dominios son ficticios.

Conserva `.tools/carga-datos-local.json`: guarda la contraseña y el avance para
repetir o reanudar el comando sin duplicar la carga ni restablecer el ensayo.
Una interrupción justo entre crear una cotización y guardar su avance puede dejar
esa cotización en su estado inicial; al repetir se conserva el registro existente.
Los datos ajenos a estas cuentas se conservan. La carga usa varias peticiones:
si una falla, los registros creados previamente permanecen y se puede reanudar.

La API permite 15 registros por IP cada 15 minutos; esta carga crea 13 cuentas.
Si hubo registros recientes y aparece HTTP 429, espera 15 minutos y repite el
mismo comando. No elimines el archivo de avance para intentarlo de nuevo.

## Verificación

El comando informa el total de sus cuentas, colegios, furgonistas, cotizaciones y
contratos. Actualiza la página y entra como administrador para verlos. También
puedes usar las cuentas de `.tools/CUENTAS-CARGA.md` para probar cada perfil.

`CargaDatosIntegrationTest` ejecuta el script Node contra la API Spring con H2
aislada. Comprueba una interrupción, la recuperación, la repetición sin cambios
y la conservación de las cuentas originales. No necesita abrir puertos ni usa
la base del servidor.
