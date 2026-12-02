package cl.furgonapp.cobertura;

/**
 * REGLAS DEL NEGOCIO: GEOCODIFICACION. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
public interface ServicioGeocodificacion {
  /** Comprueba que dirección y comuna no estén vacías y devuelve la comuna recibida; no consulta ni certifica el domicilio con Google. */
  String validarComuna(/* dirección escrita */ String address, String suppliedCommune);
}
