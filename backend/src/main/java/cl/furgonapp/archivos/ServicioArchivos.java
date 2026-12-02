package cl.furgonapp.archivos;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.compartido.*;
import java.io.IOException;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * SUBIDA DE ARCHIVOS. Separa imágenes públicas de documentos privados, revisa bytes y conserva al dueño de cada imagen.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioArchivos {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;

  // Constructor de ServicioArchivos: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioArchivos(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* cuenta actual y comprobación de permisos */ UsuarioAutenticado a,
    /* reglas del perfil, vehículo, cobertura y disponibilidad */ ServicioFurgonistas d
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    drivers = d;
  }

  /** Lee los bytes y rechaza archivos vacíos o mayores a 5 MiB antes de almacenarlos. */
  public byte[] leerArchivoValidandoTamano(
    /* archivo multipart enviado por el navegador */ MultipartFile file
  ) {
    try {
      // Detiene esta operación si se cumple la condición: El archivo debe pesar entre 1 byte y 5
      // MB.
      if (file.isEmpty() || file.getSize() > 5 * 1024 * 1024) throw ErrorDeNegocio.bad(
        "El archivo debe pesar entre 1 byte y 5 MB."
      );
      // Entrega los bytes originales después de comprobar tamaño y que el archivo no esté vacío.
      return file.getBytes();
    } /* Convierte el fallo de lectura o decodificación en un error de negocio con un mensaje legible. */ catch (
      IOException e
    ) {
      throw ErrorDeNegocio.bad("No se pudo leer el archivo.");
    }
  }

  /** Reconoce las cabeceras de PNG, JPEG y PDF; no confía únicamente en la extensión o MIME enviados por el navegador. */
  public String detectarTipoReal(byte[] data) {
    // Reconoce el encabezado de un JPEG: bytes FF D8 FF.
    if (
      data.length > 4 &&
      data[0] == (byte) 0x89 &&
      data[1] == 0x50 &&
      data[2] == 0x4e &&
      data[3] == 0x47
    ) return "image/png";
    // Reconoce el encabezado de un JPEG: bytes FF D8 FF.
    if (
      data.length > 3 && data[0] == (byte) 0xff && data[1] == (byte) 0xd8 && data[2] == (byte) 0xff
    ) return "image/jpeg";
    // Reconoce el encabezado %PDF- de un archivo PDF antes de admitir ese tipo de documento.
    if (
      data.length > 4 &&
      new String(data, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-")
    ) return "application/pdf";
    throw ErrorDeNegocio.bad("Solo se permiten archivos PDF, PNG y JPEG válidos.");
  }

  /** Acepta PNG/JPEG decodificables de hasta 6000 píxeles por lado y guarda sus bytes con propietario. Devuelve el UUID público. */
  public UUID guardarImagenPublica(
    /* archivo multipart enviado por el navegador */ MultipartFile file
  ) {
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = actor.obtener();
    // Lee los bytes del archivo y rechaza entradas vacías o mayores a 5 MiB antes de seguir
    // procesando.
    var data = leerArchivoValidandoTamano(file);
    // Identifica PNG, JPEG o PDF por sus primeros bytes; no confía solo en el nombre de archivo.
    String type = detectarTipoReal(data);
    // Detiene esta operación si se cumple la condición: La fotografía o logo debe ser PNG o JPEG.
    if (!type.startsWith("image/")) throw ErrorDeNegocio.bad(
      "La fotografía o logo debe ser PNG o JPEG."
    );
    try {
      // Intenta decodificar la imagen de verdad para detectar archivos que solo aparentan ser una
      // fotografía válida.
      var image = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(data));
      // Detiene esta operación si se cumple la condición: Imagen inválida o demasiado grande
      // (máximo 6000 píxeles).
      if (
        image == null || image.getWidth() > 6000 || image.getHeight() > 6000
      ) throw ErrorDeNegocio.bad("Imagen inválida o demasiado grande (máximo 6000 píxeles).");
    } /* Convierte el fallo de lectura o decodificación en un error de negocio con un mensaje legible. */ catch (
      IOException e
    ) {
      throw ErrorDeNegocio.bad("Imagen inválida.");
    }
    // Construye ImagenPublica en memoria. Todavía no se ha insertado en la base: eso ocurre al
    // llamar save o saveAndFlush.
    var m = new ImagenPublica();
    // Asigna UUID de la cuenta propietaria al objeto m; la línea de la derecha indica de qué
    // registro se obtiene.
    m.ownerId = u.id;
    // Asigna bytes reales del archivo al objeto m; la línea de la derecha indica de qué registro se
    // obtiene.
    m.content = data;
    // Asigna tipo MIME del contenido al objeto m; la línea de la derecha indica de qué registro se
    // obtiene.
    m.contentType = type;
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    r.media().save(m);
    return m.id;
  }

  /** Guarda o reemplaza un documento por tipo, limpia su revisión y lo deja PENDIENTE. El perfil vuelve a INCOMPLETO. */
  public Respuestas.DatosDocumento guardarDocumentoPrivado(
    // UUID del perfil furgonista, distinto del UUID de su cuenta
    UUID driverId,
    // requisito al que corresponde el archivo
    TipoDocumento documentType,
    // archivo multipart enviado por el navegador
    MultipartFile file
  ) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var driver = drivers.bloquearPerfilPropio(driverId);
    // Lee los bytes del archivo y rechaza entradas vacías o mayores a 5 MiB antes de seguir
    // procesando.
    var data = leerArchivoValidandoTamano(file);
    // Identifica PNG, JPEG o PDF por sus primeros bytes; no confía solo en el nombre de archivo.
    String type = detectarTipoReal(data);
    // Detiene esta operación si se cumple la condición: Este documento debe ser una fotografía PNG
    // o JPEG.
    if (
      (documentType == TipoDocumento.FOTO_CONDUCTOR ||
        documentType == TipoDocumento.FOTO_VEHICULO) &&
      !type.startsWith("image/")
    ) throw ErrorDeNegocio.bad("Este documento debe ser una fotografía PNG o JPEG.");
    // Busca el registro existente; si no hay uno, construye un modelo nuevo para completarlo y
    // guardarlo.
    var d = r
      .documents()
      .findByDriverIdAndType(driverId, documentType)
      // Solo construye el valor alternativo si no se encontró un registro existente.
      .orElseGet(DocumentoFurgonista::new);
    // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto d; la línea de la
    // derecha indica de qué registro se obtiene.
    d.driverId = driverId;
    // Asigna tipo de requisito documental al objeto d; la línea de la derecha indica de qué
    // registro se obtiene.
    d.type = documentType;
    // Cambia el estado a PENDIENTE. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    d.status = EstadoDocumento.PENDIENTE;
    // Asigna observación de la revisión documental al objeto d; la línea de la derecha indica de
    // qué registro se obtiene.
    d.reviewNote = null;
    // Asigna bytes reales del archivo al objeto d; la línea de la derecha indica de qué registro se
    // obtiene.
    d.content = data;
    // Asigna tipo MIME del contenido al objeto d; la línea de la derecha indica de qué registro se
    // obtiene.
    d.contentType = type;
    // Limpia o acorta el nombre de descarga para quitar caracteres inseguros y respetar el límite
    // de almacenamiento.
    d.filename = Optional.ofNullable(file.getOriginalFilename())
      // Proporciona el valor alternativo cuando el resultado de la búsqueda está vacío.
      .orElse("documento")
      .replaceAll("[^a-zA-Z0-9._ -]", "_");
    if (
      d.filename.length() > 200
    ) /* Limpia o acorta el nombre de descarga para quitar caracteres inseguros y respetar el límite de almacenamiento. */ d.filename =
      d.filename.substring(d.filename.length() - 200);
    // Cambia el estado a INCOMPLETO. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    driver.status = EstadoPerfil.INCOMPLETO;
    // Guarda el objeto mediante su repositorio y devuelve el resultado para la respuesta de la
    // operación.
    return Respuestas.document(r.documents().save(d));
  }
}
