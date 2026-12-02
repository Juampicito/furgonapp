package cl.furgonapp.compartido;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.contratos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.notificaciones.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.usuarios.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * DATOS VISIBLES POR ROL. cargarSegunRol arma /api/workspace y filtra solicitudes, contratos y perfiles según la cuenta.
 */
@Service
@Transactional(readOnly = true)
public class DatosDelPanel {

  private final Repositorios r;
  private final UsuarioAutenticado actor;
  private final ServicioFurgonistas drivers;
  private final ServicioCotizaciones quotes;

  public DatosDelPanel(
    Repositorios r,
    UsuarioAutenticado a,
    ServicioFurgonistas d,
    ServicioCotizaciones q
  ) {
    this.r = r;
    actor = a;
    drivers = d;
    quotes = q;
  }

  public record DatosCotizacion(
    UUID id,
    UUID guardianId,
    UUID driverId,
    UUID institutionId,
    String address,
    String commune,
    BigDecimal suggestedPrice,
    BigDecimal offeredPrice,
    EstadoCotizacion status,
    Instant createdAt,
    String guardianName,
    String guardianPhone,
    String guardianEmail,
    String driverName,
    String institutionName
  ) {}

  public record DatosContrato(
    UUID id,
    UUID quoteId,
    UUID driverId,
    UUID institutionId,
    BigDecimal monthlyPrice,
    EstadoContrato status,
    Instant createdAt,
    String guardianName,
    String driverName,
    String institutionName,
    String paymentStatus
  ) {}

  /** Combina cotización, participantes y colegio para el panel. Esta vista se usa únicamente dentro del alcance filtrado por rol. */
  public DatosCotizacion datosDeCotizacion(Cotizacion q) {
    var g = r.users().findById(q.guardianId).orElseThrow();
    var d = r.drivers().findById(q.driverId).orElseThrow();
    var u = r.users().findById(d.userId).orElseThrow();
    return new DatosCotizacion(
      q.id,
      q.guardianId,
      q.driverId,
      q.institutionId,
      q.address,
      q.commune,
      q.suggestedPrice,
      q.offeredPrice,
      q.status,
      q.createdAt,
      g.firstName + " " + g.lastName,
      g.phone,
      g.email,
      u.firstName + " " + u.lastName,
      r.institutions().findById(q.institutionId).orElseThrow().name
    );
  }

  /** Prepara el contrato para la interfaz y declara el pago como pendiente de implementación. */
  public DatosContrato datosDeContrato(Contrato c) {
    var q = datosDeCotizacion(r.quotes().findById(c.quoteId).orElseThrow());
    return new DatosContrato(
      c.id,
      c.quoteId,
      c.driverId,
      c.institutionId,
      c.monthlyPrice,
      c.status,
      c.createdAt,
      q.guardianName(),
      q.driverName(),
      q.institutionName(),
      "PENDIENTE_IMPLEMENTACION"
    );
  }

  /** Construye el panel según la cuenta: ADMIN ve el conjunto, furgonista sus datos, apoderado sus solicitudes y colegio sus asociados. */
  public Map<String, Object> cargarSegunRol() {
    var u = actor.obtener();
    var data = new LinkedHashMap<String, Object>();
    data.put("user", Respuestas.user(u));
    data.put("institutions", r.institutions().findAll());
    data.put("maxPriceDeviationPercentage", quotes.maxDeviation);
    data.put(
      "notifications",
      r.notifications().findByUserIdOrderByCreatedAtDesc(u.id)
    );
    List<Cotizacion> qs = List.of();
    List<Contrato> cs = List.of();
    List<PerfilFurgonista> ds = List.of();
    switch (u.role) {
      case ADMIN -> {
        data.put(
          "users",
          r.users().findAll().stream().map(Respuestas::user).toList()
        );
        data.put(
          "documents",
          r.documents().findAll().stream().map(Respuestas::document).toList()
        );
        data.put("notifications", r.notifications().findAll());
        qs = r.quotes().findAll();
        cs = r.contracts().findAll();
        ds = r.drivers().findAll();
      }
      case FURGONISTA -> {
        var d = r
          .drivers()
          .findByUserId(u.id)
          .orElseThrow(ErrorDeNegocio::missing);
        ds = List.of(d);
        qs = r.quotes().findByDriverId(d.id);
        cs = r.contracts().findByDriverId(d.id);
        data.put(
          "documents",
          r
            .documents()
            .findByDriverId(d.id)
            .stream()
            .map(Respuestas::document)
            .toList()
        );
      }
      case APODERADO -> {
        data.put(
          "savedInstitutionIds",
          r
            .savedInstitutions()
            .findByGuardianId(u.id)
            .stream()
            .map(x -> x.institutionId)
            .toList()
        );
        qs = r.quotes().findByGuardianId(u.id);
        cs = r.contracts().findByGuardianId(u.id);
      }
      case COLEGIO -> {
        var institution = r.institutions().findByOwnerId(u.id);
        ds = institution
          .map(i ->
            r
              .drivers()
              .findAll()
              .stream()
              .filter(d ->
                r
                  .driverInstitutions()
                  .existsByDriverIdAndInstitutionId(d.id, i.id)
              )
              .toList()
          )
          .orElse(List.of());
      }
    }
    data.put("drivers", ds.stream().map(drivers::datosPublicos).toList());
    data.put(
      "quotes",
      qs
        .stream()
        .sorted(Comparator.comparing((Cotizacion q) -> q.createdAt).reversed())
        .map(this::datosDeCotizacion)
        .toList()
    );
    data.put("contracts", cs.stream().map(this::datosDeContrato).toList());
    return data;
  }
}
