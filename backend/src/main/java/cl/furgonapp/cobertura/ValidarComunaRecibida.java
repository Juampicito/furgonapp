package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.ErrorDeNegocio;
import org.springframework.stereotype.Service;

/**
 * VALIDACIÓN LOCAL DE COMUNA. Conserva la comuna suministrada tras comprobar datos mínimos; no llama a un geocodificador externo.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
public class ValidarComunaRecibida implements ServicioGeocodificacion {

  /** Comprueba que dirección y comuna no estén vacías y devuelve la comuna recibida; no consulta ni certifica el domicilio con Google. */
  public String validarComuna(/* dirección escrita */ String address, String suppliedCommune) {
    // Detiene esta operación si se cumple la condición: Indica dirección y comuna.
    if (
      address == null || address.isBlank() || suppliedCommune == null || suppliedCommune.isBlank()
    ) throw ErrorDeNegocio.bad("Indica dirección y comuna.");
    return suppliedCommune.trim();
  }
}
