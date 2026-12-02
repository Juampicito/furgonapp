package cl.furgonapp.autenticacion;

import cl.furgonapp.compartido.ErrorDeNegocio;
import java.util.LinkedHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;


/**
 * LÍMITE DE INTENTOS DE ACCESO. Contadores en memoria por proceso e IP; al reiniciar se pierden y no se comparten entre servidores.
 */
@Component
public class LimiteIntentosDeAcceso {

  private record Counter(long until, int count) {}

  private final LinkedHashMap<String, Counter> attempts = new LinkedHashMap<>();

  /** Rechaza con HTTP 429 cuando la ventana de quince minutos ya alcanzó el límite de intentos. */
  public synchronized void comprobarLimite(String key, int limit) {
    var current = attempts.get(key);
    if (
      current != null &&
      current.until > System.currentTimeMillis() &&
      current.count >= limit
    ) throw new ErrorDeNegocio(
      HttpStatus.TOO_MANY_REQUESTS,
      "Demasiados intentos. Espera 15 minutos antes de volver a intentar."
    );
  }

  /** Incrementa el contador de la IP, elimina ventanas vencidas y limita el tamaño del registro en memoria. */
  public synchronized void registrarIntento(String key) {
    long now = System.currentTimeMillis();
    attempts.entrySet().removeIf(e -> e.getValue().until <= now);
    if (attempts.size() >= 10000 && !attempts.containsKey(key)) attempts.remove(
      attempts.keySet().iterator().next()
    );
    var old = attempts.get(key);
    attempts.put(
      key,
      new Counter(
        old == null ? now + 900000 : old.until,
        old == null ? 1 : old.count + 1
      )
    );
  }
}
