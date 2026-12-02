package cl.furgonapp.compartido;

import org.springframework.http.HttpStatus;

/**
 * ERROR CONTROLADO. Transporta estado HTTP y mensaje para que RespuestasDeError responda 400, 403, 404 o 409.
 */
public class ErrorDeNegocio extends RuntimeException {

  public final HttpStatus status;

  // Crea una excepción con estado HTTP y mensaje; el manejador central la convierte después a una
  // respuesta para la interfaz.
  public ErrorDeNegocio(HttpStatus s, String m) {
    // Entrega el mensaje al constructor de la excepción base para que getMessage pueda recuperarlo
    // después.
    super(m);
    // Guarda en status el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    status = s;
  }

  // Representa una solicitud inválida con HTTP 400 y un mensaje entendible para el usuario.
  public static ErrorDeNegocio bad(String m) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return new ErrorDeNegocio(HttpStatus.BAD_REQUEST, m);
  }

  // Representa una operación sin permisos con HTTP 403.
  public static ErrorDeNegocio forbidden() {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return new ErrorDeNegocio(HttpStatus.FORBIDDEN, "No tienes permiso para realizar esta acción.");
  }

  // Representa un recurso que no existe con HTTP 404.
  public static ErrorDeNegocio missing() {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return new ErrorDeNegocio(HttpStatus.NOT_FOUND, "Recurso no encontrado.");
  }

  // Representa un conflicto de estado o persistencia con HTTP 409.
  public static ErrorDeNegocio conflict(String m) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return new ErrorDeNegocio(HttpStatus.CONFLICT, m);
  }
}
