# Arquitectura de FurgonApp

## Decisiones de esta iteración

Un monolito modular Spring Boot 3.5 / Java 17 y una aplicación Next.js 16 / React 19 / TypeScript. Hay un único proceso backend y una única base de datos. No se incorporan microservicios ni colas externas.

Los paquetes de dominio son `autenticacion`, `usuarios`, `furgonistas`, `vehiculos`, `documentos`, `archivos`, `cobertura`, `colegios`, `apoderados`, `tarifas`, `cotizaciones`, `contratos`, `notificaciones`, `administracion` y `pagos`. Cada módulo contiene sus modelos, repositorios y, cuando corresponde, controlador y servicio. `compartido` reúne errores, DTOs, fechas y una consulta agregada para los paneles. Los archivos `package-info.java` explican el propósito de cada paquete desde el editor.

Los servicios coordinan repositorios mediante un contenedor tipado `Repositorios`, sin reflexión ni búsquedas dinámicas. Es un compromiso de la primera iteración para mantener las operaciones entre módulos dentro de una transacción. Si crece el sistema, sustituir gradualmente las lecturas cruzadas por interfaces públicas de cada módulo y verificar dependencias con Spring Modulith o ArchUnit.

En frontend, `src/pantallas/` separa las tareas por usuario: autenticación, furgonista, apoderado, colegio, administrador, cotizaciones, contratos y notificaciones. `src/componentes/` contiene mapas, navegación, controles y datos de sesión; `src/conexion-con-servidor/cliente-api.ts` es el adaptador HTTP. `src/estilos/` separa la apariencia por tema conservando el orden de la cascada. React muestra la estimación y el margen que recibe, mientras que el servidor decide el precio permitido y la disponibilidad definitiva. `/api/*` se reenvía a Spring mediante `next.config.ts`.

## Relaciones y datos

- `Usuario` representa exclusivamente ADMIN, FURGONISTA, APODERADO o COLEGIO. No existe rol estudiante.
- `PerfilFurgonista.userId` es único. `Vehiculo.driverId` es único en esta primera versión.
- `CoberturaPorComuna` permite varias comunas por furgonista y reserva campos para GeoJSON, coordenadas y radio.
- `ColegioAtendido` relaciona transportistas e instituciones de muchos a muchos.
- `ColegioGuardado` relaciona apoderados e instituciones de muchos a muchos, con restricción única sobre la pareja.
- Los datos personales del apoderado están en `Usuario`; la relación a instituciones constituye su perfil específico. No se duplica nombre, correo ni dirección en otra tabla.
- La institución tiene un propietario y sus colores de tema integrados. No se necesita otra entidad para dos colores y un logo.
- `Cotizacion` conserva la dirección, comuna, estimación y oferta como instantánea del acuerdo.
- `Contrato.quoteId` es único. Cada contrato activo ocupa un asiento del vehículo. `studentId` es nullable y reservado para una ampliación futura, sin rol de acceso asociado.
- Todos los identificadores son UUID y todas las entidades persistentes incluyen `createdAt` y `updatedAt`.

Las relaciones entre agregados usan UUID explícitos y claves foráneas en la migración Flyway, en lugar de grafos JPA expuestos por JSON. Se evita así cargar accidentalmente documentos o contraseñas. Los DTOs de perfil público omiten RUT, contacto privado, archivos y credenciales. Los contactos del apoderado solo se entregan a él, al transportista de su solicitud o al administrador.

## Concurrencia y cupos

No se persiste `cuposDisponibles` ni un contador paralelo de ocupación. Se calcula `Vehiculo.capacity - COUNT(Contrato WHERE status = ACTIVO)`.

La aceptación se ejecuta en `ServicioCotizaciones.aceptarOfertaYReservarCupo`, con una única transacción y este orden de bloqueos:

1. Cotización con `PESSIMISTIC_WRITE` (impide resolver dos veces la misma oferta).
2. Perfil del furgonista con `PESSIMISTIC_WRITE` (coordina revisiones y cambios de vehículo/cobertura).
3. Vehículo con `PESSIMISTIC_WRITE` (serializa las reservas de ese vehículo).
4. Revalidación de aprobación, cuenta activa, institución, comuna y capacidad.
5. Inserción de contrato, aceptación de la cotización y notificaciones, con commit conjunto.

La edición de capacidad toma los bloqueos de perfil y vehículo en el mismo orden, y nunca permite un valor menor al número de contratos activos. La restricción única sobre `quote_id` agrega una protección en base de datos. Todas las altas de contratos del negocio pasan por este servicio; las herramientas de mantenimiento deben respetar el mismo protocolo de bloqueo.

## Seguridad

- JWT HS256 firmados con Nimbus y validados por Spring Security (firma, emisor, caducidad).
- Clave requerida de al menos 32 caracteres; el arranque local genera un secreto aleatorio privado.
- Contraseñas con BCrypt; el JWT dura ocho horas y la sesión de la interfaz vive en `sessionStorage`.
- Restricciones por rol y comprobación de propietario en servicios. La cuenta activa se consulta nuevamente, incluso si ya existe un JWT.
- Acceso rápido eliminado; registro público para tres roles, ADMIN solo mediante aprovisionamiento privado.
- Archivos documentales en la base de datos, descarga autenticada y `Cache-Control: no-store`. Archivos de hasta 5 MB, PDF/PNG/JPEG; fotografías y logos públicos separados en `ImagenPublica`.
- Cambiar identidad, vehículo, foto o documentos invalida la aprobación del perfil.
- El colegio puede consultar transportistas asociados, sin acceder a contratos ni cotizaciones de las familias.
- El perfil test carga fixtures aislados. El arranque local normal crea cuatro cuentas sin datos ficticios; la opción explícita `-Presentation` habilita `DatosParaPresentacion` solo en el perfil local, con cuatro cuentas adicionales y un escenario preparado que conserva su avance.

Pendientes para un despliegue público: verificación de correo, recuperación/cambio de contraseña, revocación/rotación de tokens, MFA administrativo, auditoría detallada, almacenamiento externo y análisis de archivos, paginación, observabilidad y HTTPS. El registro público y login tienen interfaz y API funcionales; existe un límite de intentos por proceso que debe reemplazarse por uno compartido al escalar.

## Servicios sustituibles

- `ServicioTarifas`: estimación simulada de $75.000 CLP. `MAX_PRICE_DEVIATION_PERCENTAGE` controla el margen permitido, sin duplicarlo en React.
- `ServicioGeocodificacion`: valida que dirección y comuna estén presentes. El frontend obtiene ambos datos mediante Google Places (New), muestra las coordenadas en Google Maps y envía la dirección y comuna elegidas. El backend no certifica el domicilio ni hace una segunda consulta a Google; la cobertura sigue comprobándose por comuna. Las coordenadas y el Place ID se usan en el mapa durante la selección, sin persistirse en la cotización.
- `ValidacionDocumentos`: validación administrativa manual sustituible por otro proveedor.
- Notificaciones internas persistentes; no envían correo, WhatsApp ni push.
- `Estudiante`, `Pago`, `Suscripcion` y `EstadoPago` son contratos de dominio conceptuales; no generan cobros ni tablas operativas prematuras.

## Temas y experiencia

Una misma pantalla institucional usa `--institution-primary`, `--institution-secondary`, `--on-primary` y `--on-secondary`. El color de texto se elige mediante luminancia relativa para priorizar contraste. Éxito y error tienen colores semánticos independientes. Los diálogos usan `<dialog>` nativo, etiquetas de formulario, mensajes `role=alert/status`, foco visible y preferencias de movimiento reducido.

## Persistencia y evolución

PostgreSQL es la base objetivo. Flyway aplica las migraciones V1 y V2 (normalización y restricción de correo); Hibernate valida el esquema y no lo recrea. H2 en modo PostgreSQL permite una instalación local persistente sin Docker; no pretende sustituir las pruebas finales en PostgreSQL. Las cuentas iniciales se crean solo sobre una base vacía y no se reinician al arrancar. La base local de cuentas está separada de la antigua demo.

Las consultas agregadas actuales privilegian claridad y el tamaño pequeño de la demo. Para grandes volúmenes se requieren paginación, proyecciones SQL de búsqueda y agregaciones de contratos para evitar consultas por cada card.
