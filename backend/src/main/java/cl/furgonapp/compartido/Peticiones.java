package cl.furgonapp.compartido;

import cl.furgonapp.documentos.EstadoDocumento;
import cl.furgonapp.furgonistas.EstadoPerfil;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;

/**
 * DATOS QUE RECIBE LA API (DTO). Las anotaciones @NotBlank, @Size, etc. validan los cuerpos JSON antes de ejecutar los servicios.
 */
public final class Peticiones {

  public record ActualizarUsuario(
    // firstName: nombres del usuario. No admite texto vacío ni solo espacios. Límite de tamaño: max
    // = 100 caracteres.
    @NotBlank @Size(max = 100) String firstName,
    // lastName: apellidos del usuario. No admite texto vacío ni solo espacios. Límite de tamaño:
    // max = 100 caracteres.
    @NotBlank @Size(max = 100) String lastName,
    // rut: RUT declarado. No admite texto vacío ni solo espacios. Límite de tamaño: max = 20
    // caracteres.
    @NotBlank @Size(max = 20) String rut,
    // phone: teléfono de contacto. No admite texto vacío ni solo espacios. Límite de tamaño: max =
    // 30 caracteres.
    @NotBlank @Size(max = 30) String phone,
    // email: correo electrónico. No admite texto vacío ni solo espacios. Valida el formato del
    // correo; no comprueba que la casilla exista.
    @Email @NotBlank String email,
    // address: dirección escrita. Límite de tamaño: max = 255 caracteres.
    @Size(max = 255) String address
  ) {}

  public record ActualizarPresentacion(
    /* bio: presentación escrita del servicio. Límite de tamaño: max = 2000 caracteres. */ @Size(
      max = 2000
    )
    String bio,
    /* photoId: UUID de una foto pública. */ UUID photoId
  ) {}

  public record ActualizarVehiculo(
    // plate: patente del vehículo. No admite texto vacío ni solo espacios. El patrón de la
    // anotación define exactamente qué caracteres y longitud admite.
    @NotBlank @Pattern(regexp = "[A-Za-z0-9-]{5,10}") String plate,
    // brand: marca del vehículo. No admite texto vacío ni solo espacios.
    @NotBlank String brand,
    // model: modelo del vehículo. No admite texto vacío ni solo espacios.
    @NotBlank String model,
    // manufactureYear: año de fabricación.
    @Min(1980) @Max(2030) int manufactureYear,
    // color: color del furgón. No admite texto vacío ni solo espacios.
    @NotBlank String color,
    // capacity: capacidad total de asientos.
    @Min(1) @Max(60) int capacity,
    // photoId: UUID de una foto pública.
    UUID photoId
  ) {}

  public record ActualizarCobertura(
    // region: región. No admite texto vacío ni solo espacios.
    @NotBlank String region,
    // communes: comunas atendidas cuando no hay territorio dibujado. No admite texto vacío ni solo
    // espacios. Límite de tamaño: max = 50 elementos.
    @Size(max = 50) List<@NotBlank @Size(max = 100) String> communes,
    // institutionIds: UUID de colegios atendidos. La colección debe contener al menos un elemento.
    @NotEmpty Set<UUID> institutionIds,
    // territory: lista ordenada de vértices del territorio. Es obligatorio: no admite null. Límite
    // de tamaño: min = 3, max = 100 elementos.
    @NotNull
    @Size(min = 3, max = 100)
    List<@jakarta.validation.Valid @NotNull VerticeDelTerritorio> territory
  ) {}

  public record VerticeDelTerritorio(
    /* latitude: latitud, entre -90 y 90. Es obligatorio: no admite null. Respeta el mínimo numérico declarado en la anotación. Respeta el máximo numérico declarado en la anotación. */ @NotNull
    @DecimalMin("-90")
    @DecimalMax("90")
    Double latitude,
    /* longitude: longitud, entre -180 y 180. Es obligatorio: no admite null. Respeta el mínimo numérico declarado en la anotación. Respeta el máximo numérico declarado en la anotación. */ @NotNull
    @DecimalMin("-180")
    @DecimalMax("180")
    Double longitude
  ) {}

  public record ActualizarColegio(
    // name: nombre del establecimiento. No admite texto vacío ni solo espacios. Límite de tamaño:
    // max = 150 caracteres.
    @NotBlank @Size(max = 150) String name,
    // rbd: RBD del colegio. Límite de tamaño: max = 30 caracteres.
    @Size(max = 30) String rbd,
    // address: dirección escrita. No admite texto vacío ni solo espacios.
    @NotBlank String address,
    // region: región. No admite texto vacío ni solo espacios.
    @NotBlank String region,
    // commune: comuna. No admite texto vacío ni solo espacios.
    @NotBlank String commune,
    // placeId: identificador del lugar confirmado en Google Places. No admite texto vacío ni solo
    // espacios. Límite de tamaño: max = 255 caracteres.
    @NotBlank @Size(max = 255) String placeId,
    // latitude: latitud, entre -90 y 90. Es obligatorio: no admite null. Respeta el mínimo numérico
    // declarado en la anotación. Respeta el máximo numérico declarado en la anotación.
    @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
    // longitude: longitud, entre -180 y 180. Es obligatorio: no admite null. Respeta el mínimo
    // numérico declarado en la anotación. Respeta el máximo numérico declarado en la anotación.
    @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
    // phone: teléfono de contacto. No admite texto vacío ni solo espacios.
    @NotBlank String phone,
    // email: correo electrónico. No admite texto vacío ni solo espacios. Valida el formato del
    // correo; no comprueba que la casilla exista.
    @Email @NotBlank String email,
    // description: descripción pública del colegio. Límite de tamaño: max = 2000 caracteres.
    @Size(max = 2000) String description,
    // logoId: UUID del logo público.
    UUID logoId,
    // primaryColor: color principal institucional. Es obligatorio: no admite null. El formato
    // aceptado es #RRGGBB.
    @Pattern(regexp = "#[0-9a-fA-F]{6}") @NotNull String primaryColor,
    // secondaryColor: color secundario institucional. Es obligatorio: no admite null. El formato
    // aceptado es #RRGGBB.
    @Pattern(regexp = "#[0-9a-fA-F]{6}") @NotNull String secondaryColor
  ) {}

  public record NuevaCotizacion(
    // driverId: UUID del perfil furgonista, distinto del UUID de su cuenta. Es obligatorio: no
    // admite null.
    @NotNull UUID driverId,
    // institutionId: UUID del colegio. Es obligatorio: no admite null.
    @NotNull UUID institutionId,
    // address: dirección escrita. No admite texto vacío ni solo espacios. Límite de tamaño: max =
    // 255 caracteres.
    @NotBlank @Size(max = 255) String address,
    // commune: comuna. No admite texto vacío ni solo espacios. Límite de tamaño: max = 100
    // caracteres.
    @NotBlank @Size(max = 100) String commune,
    // latitude: latitud, entre -90 y 90. Respeta el mínimo numérico declarado en la anotación.
    // Respeta el máximo numérico declarado en la anotación.
    @DecimalMin("-90") @DecimalMax("90") Double latitude,
    // longitude: longitud, entre -180 y 180. Respeta el mínimo numérico declarado en la anotación.
    // Respeta el máximo numérico declarado en la anotación.
    @DecimalMin("-180") @DecimalMax("180") Double longitude
  ) {}

  public record OfertaMensual(
    // monthlyPrice: mensualidad acordada, sin efectuar un cobro. Es obligatorio: no admite null.
    // Respeta el mínimo numérico declarado en la anotación. Admite hasta nueve dígitos enteros y
    // ningún decimal para los pesos.
    @NotNull @DecimalMin("1") @Digits(integer = 9, fraction = 0) BigDecimal monthlyPrice
  ) {}

  public record RevisionDocumento(
    // status: estado actual del registro. Es obligatorio: no admite null.
    @NotNull EstadoDocumento status,
    // note: observación escrita para la revisión del documento. Límite de tamaño: max = 255
    // caracteres.
    @Size(max = 255) String note
  ) {}

  public record RevisionPerfil(
    // status: estado actual del registro. Es obligatorio: no admite null.
    @NotNull EstadoPerfil status,
    // reason: motivo de la revisión o rechazo del perfil. Límite de tamaño: max = 255 caracteres.
    @Size(max = 255) String reason
  ) {}

  public record EstadoDeCuenta(
    /* active: indicador de cuenta habilitada. Es obligatorio: no admite null. */ @NotNull
    Boolean active
  ) {}
}
