package cl.furgonapp.compartido;

import java.util.Map;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

/**
 * ERRORES HTTP. Traduce errores de negocio, validación y persistencia a respuestas legibles para los formularios.
 */
// Centraliza cómo se convierten las excepciones en respuestas HTTP.
@RestControllerAdvice
public class RespuestasDeError {

  // Traduce un ErrorDeNegocio a su estado HTTP y a un cuerpo JSON con message.
  @ExceptionHandler(ErrorDeNegocio.class)
  ResponseEntity<?> api(ErrorDeNegocio e) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
  }

  // Agrupa los errores de cada campo para que la interfaz pueda mostrar qué hay que corregir.
  @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
  ResponseEntity<?> validation(org.springframework.web.bind.MethodArgumentNotValidException e) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return ResponseEntity.badRequest().body(
      Map.of(
        "message",
        "Revisa los campos del formulario.",
        "errors",
        e
          .getBindingResult()
          .getFieldErrors()
          // Abre un recorrido declarativo de la colección; las operaciones posteriores describen
          // qué filtrar o transformar.
          .stream()
          // Transforma cada elemento al dato que indica la función o referencia de método.
          .map(x -> x.getField() + ": " + x.getDefaultMessage())
          // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
          .toList()
      )
    );
  }

  // Representa un conflicto de estado o persistencia con HTTP 409.
  @ExceptionHandler({
    org.springframework.dao.DataIntegrityViolationException.class,
    org.springframework.dao.CannotAcquireLockException.class,
  })
  ResponseEntity<?> conflict(Exception e) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return ResponseEntity.status(409).body(
      Map.of(
        "message",
        "La operación entra en conflicto con los datos actuales. Actualiza e inténtalo nuevamente."
      )
    );
  }

  // Representa una operación sin permisos con HTTP 403.
  @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
  ResponseEntity<?> forbidden() {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return ResponseEntity.status(403).body(
      Map.of("message", "No tienes permiso para realizar esta acción.")
    );
  }

  // Representa una solicitud inválida con HTTP 400 y un mensaje entendible para el usuario.
  @ExceptionHandler({
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
    org.springframework.web.multipart.MaxUploadSizeExceededException.class,
  })
  ResponseEntity<?> bad(Exception e) {
    // Construye la respuesta de error con estado HTTP y mensaje; no expone la traza interna al
    // cliente.
    return ResponseEntity.badRequest().body(
      Map.of(
        "message",
        "Solicitud inválida. Comprueba los datos y el tamaño del archivo (máximo 5 MB)."
      )
    );
  }
}
