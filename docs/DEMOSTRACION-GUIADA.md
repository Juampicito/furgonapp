# Navegador de demostración y comprobación

Con el servidor de FurgonApp encendido, ejecuta desde la raíz del proyecto:

```powershell
.\DEMOSTRAR-FURGONAPP.ps1 -Url 'https://qld-equally-publicly-effect.trycloudflare.com' -PausaSegundos 12
```

Se abre Microsoft Edge con sesiones independientes para administrador, colegio,
furgonista y apoderado. El recorrido empieza **pausado**. El panel flotante permite:

- **Continuar / Pausar:** avanzar automáticamente o detenerse para explicar.
- **Siguiente:** liberar una etapa sin esperar la cuenta regresiva.
- **Modo manual:** avanzar solamente cuando pulses Siguiente.
- **Segundos por etapa:** ajustar entre 1 y 120 segundos.
- **Detener:** terminar el ensayo y conservar el informe con pasos pendientes.

Puedes añadir `-Manual` al comando para explicar cada etapa a tu propio ritmo.
`-Verificar` ejecuta el mismo recorrido sin pausas de exposición; no reemplaza el
modo pausado cuando hay público. Cierra las ventanas del navegador de prueba para
terminar el proceso después de consultar el informe.

## Datos de cada ensayo

Cada ejecución crea un colegio con nombre único y tres cuentas ficticias nuevas.
Los correos, la contraseña aleatoria y la patente cambian en cada ejecución.
No reutiliza ni sobrescribe colegios anteriores. El vehículo tiene un cupo para
demostrar la reserva del último asiento. Las imágenes están marcadas como ejemplo
sin validez oficial.

El ensayo usa por defecto la cuenta administradora de presentación ya existente.
Para otra instalación, configura `FURGONAPP_ADMIN_EMAIL` y
`FURGONAPP_ADMIN_PASSWORD` en la terminal. Las claves no se imprimen en el informe.
Los accesos ficticios de la ejecución quedan en su archivo `cuentas-privadas.json`,
dentro de `.tools/demostraciones/`, excluido de Git.

Se crean solicitudes y contratos reales dentro de la aplicación, asociados
únicamente a los usuarios del ensayo. Administración solo cambia la activación y
revisa documentos de esas cuentas nuevas. No se envían mensajes a otras personas,
no se realizan cobros y no se eliminan colegios o contratos existentes.

## Recorrido y evidencia

Incluye acceso válido e inválido, registro de los tres roles públicos, colegio
nuevo y edición de identidad, colores y logo, selección real en Google Places,
perfil y vehículo del conductor, documentos y descarga, dibujo de cobertura con seis puntos,
revisión administrativa, favoritos de la familia, búsqueda de transporte,
solicitudes, ofertas válidas e inválidas, cancelación, rechazo, aceptación,
contrato y cupos, notificaciones, activación de cuentas, navegación por rol,
permisos de documentos y menú móvil. Visita cada sección que el menú del
administrador publicado realmente exponga.

Las funciones se ejecutan mediante la interfaz. Algunas validaciones de seguridad
y consistencia se comprueban directamente por API y así se identifican en el
panel. No se inyectan respuestas ficticias de Google ni se utiliza el backend
aislado de las pruebas habituales. Si Google no confirma la dirección, el modo
exposición se pausa para que puedas seleccionar una sugerencia y pulsar Siguiente.

Al terminar abre un informe HTML y conserva JSON y capturas en
`.tools/demostraciones/ID/`. Cada función queda **APROBADA**, **FALLIDA**,
**BLOQUEADA**, **PENDIENTE** o **NO_IMPLEMENTADA**. Una función bloqueada no cuenta
como aprobada. El informe se actualiza después de cada etapa, de modo que una
interrupción conserva lo realizado.

Este recorrido comprueba un conjunto concreto de escenarios; no garantiza ausencia
total de defectos. No cubre todas las combinaciones de datos, carga concurrente,
fallos de red, todos los navegadores ni auditoría de seguridad. Pagos, liquidaciones,
GPS en vivo, WhatsApp, correo, recuperación de contraseña y MFA quedan pendientes
de comprobación específica. La versión publicada puede tener funciones distintas
al código local; no se clasifican como inexistentes por no haberlas probado.
Ver un menú o un botón no acredita una integración.

En la comprobación en vivo se observó Webpay y una pantalla de liquidaciones;
se visitaron sin iniciar cobros ni registrar transferencias. Consulta
[Verificación del recorrido Ki](VERIFICACION-RECORRIDO-KI.md) para distinguir las
operaciones comprobadas en el servidor de las mejoras del automatizador local.

## Requisitos y errores

Necesita Node.js 20.9+, Microsoft Edge instalado, dependencias de `frontend` y
conectividad al servidor y a Google Maps. La clave de Google debe admitir el dominio
del túnel publicado. No modifica la configuración de seguridad del navegador.
El lanzador instala las dependencias del proyecto con `npm ci` si faltan.

Si la API responde 429 por registros recientes, la etapa queda fallida y el
informe indica el bloqueo. Espera la ventana de 15 minutos antes de una nueva
ejecución. Cada ensayo normal registra solo tres cuentas.

Pruebas del control y el informe:

```powershell
node --test frontend/demostracion/soporte.test.mjs
```
