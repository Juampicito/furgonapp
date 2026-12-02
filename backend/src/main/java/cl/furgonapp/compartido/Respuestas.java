package cl.furgonapp.compartido;

import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.usuarios.*;
import cl.furgonapp.vehiculos.*;
import java.time.Instant;
import java.util.*;

/**
 * DATOS QUE ENTREGA LA API (DTO). Selecciona campos públicos y calcula cupos; no serializa contraseña ni bytes documentales.
 */
public final class Respuestas {

  public record DatosUsuario(
    UUID id,
    String email,
    Rol role,
    String firstName,
    String lastName,
    String rut,
    String phone,
    String address,
    boolean active
  ) {}

  public static DatosUsuario user(Usuario u) {
    return new DatosUsuario(
      u.id,
      u.email,
      u.role,
      u.firstName,
      u.lastName,
      u.rut,
      u.phone,
      u.address,
      u.active
    );
  }

  public record DatosDocumento(
    UUID id,
    UUID driverId,
    TipoDocumento type,
    EstadoDocumento status,
    String filename,
    String reviewNote,
    Instant updatedAt
  ) {}

  public static DatosDocumento document(DocumentoFurgonista d) {
    return new DatosDocumento(
      d.id,
      d.driverId,
      d.type,
      d.status,
      d.filename,
      d.reviewNote,
      d.updatedAt
    );
  }

  public record DatosVehiculo(
    UUID id,
    String plate,
    String brand,
    String model,
    int manufactureYear,
    String color,
    int capacity,
    UUID photoId,
    long occupied,
    long available
  ) {}

  public static DatosVehiculo vehicle(Vehiculo v, long used) {
    return new DatosVehiculo(
      v.id,
      v.plate,
      v.brand,
      v.model,
      v.manufactureYear,
      v.color,
      v.capacity,
      v.photoId,
      used,
      v.capacity - used
    );
  }

  public record DatosFurgonista(
    UUID id,
    UUID userId,
    String name,
    String initials,
    EstadoPerfil status,
    UUID photoId,
    String bio,
    DatosVehiculo vehicle,
    List<String> communes,
    List<UUID> institutionIds,
    List<TipoDocumento> verifiedDocuments,
    List<cl.furgonapp.cobertura.PuntoGeografico> territory
  ) {}
}
