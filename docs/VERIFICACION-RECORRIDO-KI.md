# Verificación en vivo del recorrido Ki

Servidor observado: `https://qld-equally-publicly-effect.trycloudflare.com`.
Se utilizó el colegio ficticio **Colegio Ki de Macul mx5psdk0** y cuentas nuevas
de colegio, conductor y familia. La sesión administradora se utilizó para revisar
exclusivamente los registros del ensayo. No se realizaron cobros ni transferencias.

## Operaciones comprobadas en la interfaz publicada

| Función | Evidencia observada |
| --- | --- |
| Registro de colegio, conductor y apoderado | Cada cuenta ingresó a su panel correspondiente. |
| Creación de institución | Nombre nuevo y ubicación confirmada mediante Google Places en Avenida Macul 3000. |
| Persistencia del colegio | El nombre permaneció después de recargar. |
| Logo y edición institucional | Logo de ejemplo visible para la familia; descripción editada y guardada. |
| Perfil incompleto | Solicitar revisión sin vehículo devolvió «Registra tu vehículo». |
| Datos personales | Se guardaron RUT, teléfono y dirección ficticios del conductor y la familia. |
| Vehículo y presentación | Hyundai H1, patente de ensayo, imagen y biografía visibles en la ficha. |
| Documentos | Los cinco requisitos aceptaron un PNG ficticio y quedaron pendientes. |
| Descarga privada del dueño | Se descargó la licencia de ejemplo desde la cuenta del conductor. |
| Cobertura | Se guardaron seis puntos y se confirmó «6 puntos» después de recargar. |
| Asociación de colegio | El conductor atendía el colegio nuevo del ensayo. |
| Solicitud de revisión | El perfil completo se envió a revisión. |
| Revisión documental | La licencia se rechazó y luego se aprobaron los cinco documentos de ejemplo. |
| Aprobación del conductor | Administración mostró el conductor aprobado con un asiento disponible. |
| Buscador de colegios | Un nombre inexistente produjo cero resultados; el nombre nuevo encontró su colegio. |
| Institución guardada | La familia guardó el colegio y abrió su experiencia institucional. |
| Búsqueda de transporte | Google confirmó Avenida Macul 3200; apareció el conductor del ensayo con un cupo. |
| Ficha del conductor | Mostró vehículo, cobertura, biografía y cinco requisitos verificados. |
| Solicitudes | Se crearon tres cotizaciones de la misma familia ficticia. |
| Cancelación | Una solicitud quedó cancelada antes de recibir oferta. |
| Revisión de solicitud | El conductor marcó una solicitud en revisión. |
| Precio inválido | Una oferta de $999.999 fue rechazada por exceder el rango permitido. |
| Ofertas válidas | Se enviaron dos ofertas de $75.000. |
| Rechazo | La familia rechazó una oferta y la cotización mostró ese estado. |
| Aceptación y contrato | La otra oferta creó un contrato activo por $75.000 mensuales. |
| Cupos | El vehículo pasó a un asiento ocupado y cero disponibles. |
| Visibilidad del contrato | El contrato apareció para la familia y el conductor. |
| Comunidad del colegio | El colegio mostró al conductor asociado y su ocupación. |
| Notificaciones | La familia recibió avisos de ofertas y contrato; uno se marcó leído. |
| Desactivación de cuenta | La cuenta ficticia desactivada no pudo iniciar sesión. |
| Reactivación | Administración restituyó la cuenta a estado activo. |
| URL de otro rol | Navegar a `/admin` como apoderado redirigió a `/apoderado`. |
| Menú administrativo | Abrieron las doce secciones publicadas, incluidas pagos y liquidaciones. |
| Vista móvil | A 390 px, el menú abrió y cerró; no se observó desbordamiento horizontal. |

## Pendiente o fuera del alcance de esta pasada

- Webpay: hay botones de pago y pantallas de historial, comisión y liquidaciones.
  Se observaron sin iniciar una transacción. No se verificó si la integración
  publicada opera en ambiente de pruebas o producción.
- No se registraron cuentas bancarias ni transferencias de liquidación.
- El cambio automático de colores no quedó confirmado con el control del
  navegador integrado; permanecieron los colores iniciales. Se ajustó el
  automatizador para emitir los eventos del selector nativo, pendiente de
  comprobar en una ejecución completa del lanzador de Edge.
- Esta pasada utilizó PNG: no acredita todos los formatos, tamaños y errores
  posibles al subir documentos.
- No se ejercitaron todos los casos de concurrencia, seguridad, fallos de red,
  recuperación de acceso o integraciones externas.

## Mejoras locales derivadas

El lanzador de Edge conserva el ritmo pausado, las explicaciones y los resultados
por etapa. Ahora exige seis vértices y vuelve a calcular la posición del mapa tras
desplazamientos de la página. En el editor de cobertura se desactivaron las fichas
de puntos de interés para que los clics no abran información que tape el dibujo.
Esta última mejora requiere desplegar el frontend actualizado para aparecer en
el servidor; la cobertura de seis puntos ya quedó guardada en el servidor actual.

Las pruebas del control y del informe pasaron, y TypeScript comprobó la modificación
del editor. La ejecución completa del lanzador de Edge no se completó desde esta
sesión: la comprobación en vivo descrita arriba se hizo en el navegador integrado.
Estos resultados acreditan escenarios concretos y no certifican ausencia total
de errores en el sistema.
