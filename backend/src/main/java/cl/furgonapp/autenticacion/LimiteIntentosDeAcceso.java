package cl.furgonapp.autenticacion;

import cl.furgonapp.compartido.ErrorDeNegocio;
import java.util.LinkedHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * LÍMITE DE INTENTOS DE ACCESO. Contadores en memoria por proceso e IP; al reiniciar se pierden y no se comparten entre servidores.
 */
// Spring crea y administra una instancia de este componente.
@Component
public class LimiteIntentosDeAcceso {

  private record Counter(long until, int count) {}

  private final LinkedHashMap<String, Counter> attempts = new LinkedHashMap<>();

  /** Rechaza con HTTP 429 cuando la ventana de quince minutos ya alcanzó el límite de intentos. */
  public synchronized void comprobarLimite(
    /* clave de firma o identificador de contador, según el tipo declarado */ String key,
    /* máximo de intentos admitidos en la ventana */ int limit
  ) {
    // Recupera el contador previo de esta clave; puede ser null si es el primer intento de la
    // ventana.
    var current = attempts.get(key);
    // Detiene esta operación si se cumple la condición: Demasiados intentos. Espera 15 minutos
    // antes de volver a intentar.
    if (
      current != null && current.until > System.currentTimeMillis() && current.count >= limit
    ) throw new ErrorDeNegocio(
      HttpStatus.TOO_MANY_REQUESTS,
      "Demasiados intentos. Espera 15 minutos antes de volver a intentar."
    );
  }

  /** Incrementa el contador de la IP, elimina ventanas vencidas y limita el tamaño del registro en memoria. */
  public synchronized void registrarIntento(
    /* clave de firma o identificador de contador, según el tipo declarado */ String key
  ) {
    // Lee el tiempo actual en milisegundos para decidir si una ventana de intentos sigue vigente.
    long now = System.currentTimeMillis();
    // Retira los contadores cuya ventana venció para no conservar entradas inútiles en memoria.
    attempts.entrySet().removeIf(e -> e.getValue().until <= now);
    // Mantiene como máximo 10.000 claves; si llega otra nueva, retira la entrada más antigua para
    // acotar la memoria.
    if (attempts.size() >= 10000 && !attempts.containsKey(key)) attempts.remove(
      attempts.keySet().iterator().next()
    );
    // Recupera el contador previo de esta clave; puede ser null si es el primer intento de la
    // ventana.
    var old = attempts.get(key);
    // Guarda el contador incrementado: 900.000 milisegundos equivalen a quince minutos desde el
    // primer intento.
    attempts.put(
      key,
      new Counter(old == null ? now + 900000 : old.until, old == null ? 1 : old.count + 1)
    );
  }
}
