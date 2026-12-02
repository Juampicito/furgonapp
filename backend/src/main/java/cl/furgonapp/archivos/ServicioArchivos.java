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
@Service
@Transactional
public class ServicioArchivos {

  private final Repositorios r;
  private final UsuarioAutenticado actor;
  private final ServicioFurgonistas drivers;

  public ServicioArchivos(Repositorios r, UsuarioAutenticado a, ServicioFurgonistas d) {
    this.r = r;
    actor = a;
    drivers = d;
  }

  /** Lee los bytes y rechaza archivos vacíos o mayores a 5 MiB antes de almacenarlos. */
  public byte[] leerArchivoValidandoTamano(MultipartFile file) {
    try {
      if (
        file.isEmpty() || file.getSize() > 5 * 1024 * 1024
      ) throw ErrorDeNegocio.bad("El archivo debe pesar entre 1 byte y 5 MB.");
      return file.getBytes();
    } catch (IOException e) {
      throw ErrorDeNegocio.bad("No se pudo leer el archivo.");
    }
  }

  /** Reconoce las cabeceras de PNG, JPEG y PDF; no confía únicamente en la extensión o MIME enviados por el navegador. */
  public String detectarTipoReal(byte[] data) {
    if (
      data.length > 4 &&
      data[0] == (byte) 0x89 &&
      data[1] == 0x50 &&
      data[2] == 0x4e &&
      data[3] == 0x47
    ) return "image/png";
    if (
      data.length > 3 &&
      data[0] == (byte) 0xff &&
      data[1] == (byte) 0xd8 &&
      data[2] == (byte) 0xff
    ) return "image/jpeg";
    if (
      data.length > 4 &&
      new String(data, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals(
        "%PDF-"
      )
    ) return "application/pdf";
    throw ErrorDeNegocio.bad(
      "Solo se permiten archivos PDF, PNG y JPEG válidos."
    );
  }

  /** Acepta PNG/JPEG decodificables de hasta 6000 píxeles por lado y guarda sus bytes con propietario. Devuelve el UUID público. */
  public UUID guardarImagenPublica(MultipartFile file) {
    var u = actor.obtener();
    var data = leerArchivoValidandoTamano(file);
    String type = detectarTipoReal(data);
    if (!type.startsWith("image/")) throw ErrorDeNegocio.bad(
      "La fotografía o logo debe ser PNG o JPEG."
    );
    try {
      var image = javax.imageio.ImageIO.read(
        new java.io.ByteArrayInputStream(data)
      );
      if (
        image == null || image.getWidth() > 6000 || image.getHeight() > 6000
      ) throw ErrorDeNegocio.bad(
        "Imagen inválida o demasiado grande (máximo 6000 píxeles)."
      );
    } catch (IOException e) {
      throw ErrorDeNegocio.bad("Imagen inválida.");
    }
    var m = new ImagenPublica();
    m.ownerId = u.id;
    m.content = data;
    m.contentType = type;
    r.media().save(m);
    return m.id;
  }

  /** Guarda o reemplaza un documento por tipo, limpia su revisión y lo deja PENDIENTE. El perfil vuelve a INCOMPLETO. */
  public Respuestas.DatosDocumento guardarDocumentoPrivado(
    UUID driverId,
    TipoDocumento documentType,
    MultipartFile file
  ) {
    var driver = drivers.bloquearPerfilPropio(driverId);
    var data = leerArchivoValidandoTamano(file);
    String type = detectarTipoReal(data);
    if (
      (documentType == TipoDocumento.FOTO_CONDUCTOR ||
        documentType == TipoDocumento.FOTO_VEHICULO) &&
      !type.startsWith("image/")
    ) throw ErrorDeNegocio.bad(
      "Este documento debe ser una fotografía PNG o JPEG."
    );
    var d = r
      .documents()
      .findByDriverIdAndType(driverId, documentType)
      .orElseGet(DocumentoFurgonista::new);
    d.driverId = driverId;
    d.type = documentType;
    d.status = EstadoDocumento.PENDIENTE;
    d.reviewNote = null;
    d.content = data;
    d.contentType = type;
    d.filename = Optional.ofNullable(file.getOriginalFilename())
      .orElse("documento")
      .replaceAll("[^a-zA-Z0-9._ -]", "_");
    if (d.filename.length() > 200) d.filename = d.filename.substring(
      d.filename.length() - 200
    );
    driver.status = EstadoPerfil.INCOMPLETO;
    return Respuestas.document(r.documents().save(d));
  }
}
