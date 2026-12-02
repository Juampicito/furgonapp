package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.ErrorDeNegocio;
import org.springframework.stereotype.Service;

/**
 * VALIDACIÓN LOCAL DE COMUNA. Conserva la comuna suministrada tras comprobar datos mínimos; no llama a un geocodificador externo.
 */
@Service
public class ValidarComunaRecibida implements ServicioGeocodificacion {

  /** Comprueba que dirección y comuna no estén vacías y devuelve la comuna recibida; no consulta ni certifica el domicilio con Google. */
  public String validarComuna(String address, String suppliedCommune) {
    if (
      address == null ||
      address.isBlank() ||
      suppliedCommune == null ||
      suppliedCommune.isBlank()
    ) throw ErrorDeNegocio.bad("Indica dirección y comuna.");
    return suppliedCommune.trim();
  }
}
