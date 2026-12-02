package cl.furgonapp.compartido;

import org.springframework.http.HttpStatus;

/**
 * ERROR CONTROLADO. Transporta estado HTTP y mensaje para que RespuestasDeError responda 400, 403, 404 o 409.
 */
public class ErrorDeNegocio extends RuntimeException {

  public final HttpStatus status;

  public ErrorDeNegocio(HttpStatus s, String m) {
    super(m);
    status = s;
  }

  public static ErrorDeNegocio bad(String m) {
    return new ErrorDeNegocio(HttpStatus.BAD_REQUEST, m);
  }

  public static ErrorDeNegocio forbidden() {
    return new ErrorDeNegocio(
      HttpStatus.FORBIDDEN,
      "No tienes permiso para realizar esta acción."
    );
  }

  public static ErrorDeNegocio missing() {
    return new ErrorDeNegocio(HttpStatus.NOT_FOUND, "Recurso no encontrado.");
  }

  public static ErrorDeNegocio conflict(String m) {
    return new ErrorDeNegocio(HttpStatus.CONFLICT, m);
  }
}
