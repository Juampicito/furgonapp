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
    // id: identificador único UUID del registro.
    UUID id,
    // email: correo electrónico.
    String email,
    // role: rol de acceso.
    Rol role,
    // firstName: nombres del usuario.
    String firstName,
    // lastName: apellidos del usuario.
    String lastName,
    // rut: RUT declarado.
    String rut,
    // phone: teléfono de contacto.
    String phone,
    // address: dirección escrita.
    String address,
    // active: indicador de cuenta habilitada.
    boolean active
  ) {}

  // Convierte una cuenta a su respuesta pública: deja fuera passwordHash.
  public static DatosUsuario user(/* cuenta de usuario sobre la que se está operando */ Usuario u) {
    // Entrega únicamente los campos públicos de este DTO; no incluye credenciales ni bytes
    // privados.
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
    // id: identificador único UUID del registro.
    UUID id,
    // driverId: UUID del perfil furgonista, distinto del UUID de su cuenta.
    UUID driverId,
    // type: tipo de requisito documental.
    TipoDocumento type,
    // status: estado actual del registro.
    EstadoDocumento status,
    // filename: nombre con que se descarga el archivo.
    String filename,
    // reviewNote: observación de la revisión documental.
    String reviewNote,
    // updatedAt: instante de última modificación.
    Instant updatedAt
  ) {}

  // Convierte un documento a metadatos para el panel; los bytes se descargan por un endpoint
  // privado.
  public static DatosDocumento document(
    /* documento privado y su revisión */ DocumentoFurgonista d
  ) {
    // Entrega únicamente los campos públicos de este DTO; no incluye credenciales ni bytes
    // privados.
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
    // id: identificador único UUID del registro.
    UUID id,
    // plate: patente del vehículo.
    String plate,
    // brand: marca del vehículo.
    String brand,
    // model: modelo del vehículo.
    String model,
    // manufactureYear: año de fabricación.
    int manufactureYear,
    // color: color del furgón.
    String color,
    // capacity: capacidad total de asientos.
    int capacity,
    // photoId: UUID de una foto pública.
    UUID photoId,
    // occupied: cantidad de asientos ocupados por contratos activos.
    long occupied,
    // available: asientos disponibles, calculados como capacidad menos ocupados.
    long available
  ) {}

  // Calcula ocupados y disponibles a partir de los contratos; la capacidad total no cambia aquí.
  public static DatosVehiculo vehicle(
    /* vehículo cuyo perfil o cupos se consultan */ Vehiculo v,
    /* cantidad de contratos activos que ya ocupan asientos */ long used
  ) {
    // Entrega el DTO del vehículo: occupied = contratos activos; available = capacity - occupied.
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
      // Los cupos disponibles se derivan: capacidad total menos contratos activos. No se guarda un
      // segundo contador que pueda quedar desactualizado.
      v.capacity - used
    );
  }

  public record DatosFurgonista(
    // id: identificador único UUID del registro.
    UUID id,
    // userId: UUID de la cuenta de usuario.
    UUID userId,
    // name: nombre del establecimiento.
    String name,
    // initials: iniciales usadas si falta fotografía.
    String initials,
    // status: estado actual del registro.
    EstadoPerfil status,
    // photoId: UUID de una foto pública.
    UUID photoId,
    // bio: presentación escrita del servicio.
    String bio,
    DatosVehiculo vehicle,
    // communes: comunas atendidas cuando no hay territorio dibujado.
    List<String> communes,
    // institutionIds: UUID de colegios atendidos.
    List<UUID> institutionIds,
    // verifiedDocuments: tipos de documentos aprobados, sin incluir sus archivos.
    List<TipoDocumento> verifiedDocuments,
    // territory: lista ordenada de vértices del territorio.
    List<cl.furgonapp.cobertura.PuntoGeografico> territory
  ) {}
}
