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
    @NotBlank @Size(max = 100) String firstName,
    @NotBlank @Size(max = 100) String lastName,
    @NotBlank @Size(max = 20) String rut,
    @NotBlank @Size(max = 30) String phone,
    @Email @NotBlank String email,
    @Size(max = 255) String address
  ) {}

  public record ActualizarPresentacion(@Size(max = 2000) String bio, UUID photoId) {}

  public record ActualizarVehiculo(
    @NotBlank @Pattern(regexp = "[A-Za-z0-9-]{5,10}") String plate,
    @NotBlank String brand,
    @NotBlank String model,
    @Min(1980) @Max(2030) int manufactureYear,
    @NotBlank String color,
    @Min(1) @Max(60) int capacity,
    UUID photoId
  ) {}

  public record ActualizarCobertura(
    @NotBlank String region,
    @Size(max = 50) List<@NotBlank @Size(max = 100) String> communes,
    @NotEmpty Set<UUID> institutionIds,
    @NotNull @Size(min = 3, max = 100) List<@jakarta.validation.Valid @NotNull VerticeDelTerritorio> territory
  ) {}

  public record VerticeDelTerritorio(@NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude, @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {}

  public record ActualizarColegio(
    @NotBlank @Size(max = 150) String name,
    @Size(max = 30) String rbd,
    @NotBlank String address,
    @NotBlank String region,
    @NotBlank String commune,
    @NotBlank @Size(max = 255) String placeId,
    @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
    @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
    @NotBlank String phone,
    @Email @NotBlank String email,
    @Size(max = 2000) String description,
    UUID logoId,
    @Pattern(regexp = "#[0-9a-fA-F]{6}") @NotNull String primaryColor,
    @Pattern(regexp = "#[0-9a-fA-F]{6}") @NotNull String secondaryColor
  ) {}

  public record NuevaCotizacion(
    @NotNull UUID driverId,
    @NotNull UUID institutionId,
    @NotBlank @Size(max = 255) String address,
    @NotBlank @Size(max = 100) String commune,
    @DecimalMin("-90") @DecimalMax("90") Double latitude,
    @DecimalMin("-180") @DecimalMax("180") Double longitude
  ) {}

  public record OfertaMensual(
    @NotNull
    @DecimalMin("1")
    @Digits(integer = 9, fraction = 0)
    BigDecimal monthlyPrice
  ) {}

  public record RevisionDocumento(
    @NotNull EstadoDocumento status,
    @Size(max = 255) String note
  ) {}

  public record RevisionPerfil(
    @NotNull EstadoPerfil status,
    @Size(max = 255) String reason
  ) {}

  public record EstadoDeCuenta(@NotNull Boolean active) {}
}
