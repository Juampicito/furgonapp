package cl.furgonapp.compartido;

import cl.furgonapp.contratos.*;
import cl.furgonapp.cobertura.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.archivos.*;
import cl.furgonapp.notificaciones.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.usuarios.*;
import cl.furgonapp.vehiculos.*;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * ESCENARIO FICTICIO PARA TESTS. Solo se carga con el perfil test. No son cuentas ni datos reales de producción.
 */
// Spring crea y administra una instancia de este componente.
@Component
// Carga este componente únicamente cuando está activo el perfil indicado.
@org.springframework.context.annotation.Profile("test")
public class DatosParaPruebas implements CommandLineRunner {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // codificador BCrypt para guardar y comprobar contraseñas
  private final PasswordEncoder passwords;

  // Constructor de DatosParaPruebas: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public DatosParaPruebas(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* codificador BCrypt para guardar y comprobar contraseñas */ PasswordEncoder p
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en passwords el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    passwords = p;
  }

  // Se ejecuta solo con el perfil test y prepara registros ficticios para comprobar el flujo sin
  // usar datos reales.
  @Override
  // Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
  // pendientes.
  @Transactional
  public void run(/* argumentos que entrega Java al iniciar la aplicación */ String... args) {
    if (r.users().count() > 0) return;
    var admin = user("admin", "Equipo", "FurgonApp", Rol.ADMIN);
    var guardian = user("maria", "María", "González", Rol.APODERADO);
    // Asigna dirección escrita al objeto guardian; la línea de la derecha indica de qué registro se
    // obtiene.
    guardian.address = "Los Plátanos 1234, Macul";
    var otherGuardian = user("familia", "Familia", "Demo", Rol.APODERADO);
    var school = user("sanmarcos", "Colegio", "San Marcos", Rol.COLEGIO);
    var school2 = user("santamaria", "Colegio", "Santa María", Rol.COLEGIO);
    var san = school(school, "Colegio San Marcos", "Macul", "#178A45", "SM");
    var santa = school(school2, "Colegio Santa María", "Ñuñoa", "#2563EB", "SΜ");
    var a = driver(
      "carlos",
      "Carlos",
      "González",
      "Hyundai",
      "H1",
      20,
      "ABCD-12",
      EstadoPerfil.APROBADO,
      List.of("Macul", "Ñuñoa", "Peñalolén"),
      List.of(san, santa)
    );
    var b = driver(
      "patricia",
      "Patricia",
      "Muñoz",
      "Mercedes-Benz",
      "Sprinter",
      16,
      "EFGH-34",
      EstadoPerfil.APROBADO,
      List.of("La Florida", "Macul"),
      List.of(san)
    );
    driver(
      "rodrigo",
      "Rodrigo",
      "Soto",
      "Peugeot",
      "Boxer",
      20,
      "JKLM-56",
      EstadoPerfil.PENDIENTE_VERIFICACION,
      List.of("Maipú"),
      List.of(santa)
    );
    var d = driver(
      "andrea",
      "Andrea",
      "Rojas",
      "Ford",
      "Transit",
      12,
      "PQRS-78",
      EstadoPerfil.APROBADO,
      List.of("Macul", "Ñuñoa"),
      List.of(san, santa)
    );
    occupied(a, otherGuardian, san, 12);
    occupied(b, otherGuardian, san, 8);
    occupied(d, otherGuardian, san, 12);
    // Construye Notificacion en memoria. Todavía no se ha insertado en la base: eso ocurre al
    // llamar save o saveAndFlush.
    var notice = new Notificacion();
    // Asigna UUID de la cuenta de usuario al objeto notice; la línea de la derecha indica de qué
    // registro se obtiene.
    notice.userId = guardian.id;
    // Asigna título visible del aviso o componente al objeto notice; la línea de la derecha indica
    // de qué registro se obtiene.
    notice.title = "Bienvenida a FurgonApp";
    // Asigna mensaje legible del aviso o error al objeto notice; la línea de la derecha indica de
    // qué registro se obtiene.
    notice.message = "Guarda tu colegio y encuentra un transporte para tu familia.";
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    r.notifications().save(notice);
  }

  // Prepara la cuenta ficticia del escenario, con su rol y contraseña BCrypt; estos datos se usan
  // solo para pruebas o presentación.
  private Usuario user(
    /* correo electrónico */ String email,
    String first,
    String last,
    /* rol de acceso */ Rol role
  ) {
    // Construye Usuario en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var u = new Usuario();
    // Asigna correo electrónico al objeto u; la línea de la derecha indica de qué registro se
    // obtiene.
    u.email = email + "@furgonapp.demo";
    // Asigna nombres del usuario al objeto u; la línea de la derecha indica de qué registro se
    // obtiene.
    u.firstName = first;
    // Asigna apellidos del usuario al objeto u; la línea de la derecha indica de qué registro se
    // obtiene.
    u.lastName = last;
    // Asigna rol de acceso al objeto u; la línea de la derecha indica de qué registro se obtiene.
    u.role = role;
    // Asigna RUT declarado al objeto u; la línea de la derecha indica de qué registro se obtiene.
    u.rut = "12.345.678-5";
    // Asigna teléfono de contacto al objeto u; la línea de la derecha indica de qué registro se
    // obtiene.
    u.phone = "+56 9 1234 5678";
    // Guarda el resultado BCrypt de la contraseña; el texto original no se asigna al modelo
    // persistente.
    u.passwordHash = passwords.encode("FurgonDemo2026!");
    // Guarda el objeto mediante su repositorio y devuelve el resultado para la respuesta de la
    // operación.
    return r.users().save(u);
  }

  // Crea una ilustración SVG ficticia para el escenario de demostración; se guarda como imagen
  // pública.
  private UUID svg(
    /* UUID del propietario esperado */ UUID owner,
    /* cuerpo de la solicitud con los campos del formulario */ String body,
    String background
  ) {
    // Construye ImagenPublica en memoria. Todavía no se ha insertado en la base: eso ocurre al
    // llamar save o saveAndFlush.
    var m = new ImagenPublica();
    // Asigna UUID de la cuenta propietaria al objeto m; la línea de la derecha indica de qué
    // registro se obtiene.
    m.ownerId = owner;
    // Asigna tipo MIME del contenido al objeto m; la línea de la derecha indica de qué registro se
    // obtiene.
    m.contentType = "image/svg+xml";
    // Asigna bytes reales del archivo al objeto m; la línea de la derecha indica de qué registro se
    // obtiene.
    m.content = (
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' rx='24' fill='" +
      background +
      "'/>" +
      body +
      "</svg>"
    ).getBytes(StandardCharsets.UTF_8);
    // Guarda el objeto mediante su repositorio y devuelve el resultado para la respuesta de la
    // operación.
    return r.media().save(m).id;
  }

  // Construye el colegio ficticio del escenario con su propietario, datos y colores.
  private Colegio school(
    // cuenta de usuario sobre la que se está operando
    Usuario owner,
    // nombre del establecimiento
    String name,
    // comuna
    String commune,
    // color del furgón
    String color,
    String letters
  ) {
    // Construye Colegio en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var i = new Colegio();
    // Asigna UUID de la cuenta propietaria al objeto i; la línea de la derecha indica de qué
    // registro se obtiene.
    i.ownerId = owner.id;
    // Asigna nombre del establecimiento al objeto i; la línea de la derecha indica de qué registro
    // se obtiene.
    i.name = name;
    // Asigna comuna al objeto i; la línea de la derecha indica de qué registro se obtiene.
    i.commune = commune;
    // Asigna dirección escrita al objeto i; la línea de la derecha indica de qué registro se
    // obtiene.
    i.address = "Av. Central 1450";
    // Asigna región al objeto i; la línea de la derecha indica de qué registro se obtiene.
    i.region = "Región Metropolitana";
    // Asigna RBD del colegio al objeto i; la línea de la derecha indica de qué registro se obtiene.
    i.rbd = "12345";
    // Asigna correo electrónico al objeto i; la línea de la derecha indica de qué registro se
    // obtiene.
    i.email = owner.email;
    // Asigna teléfono de contacto al objeto i; la línea de la derecha indica de qué registro se
    // obtiene.
    i.phone = owner.phone;
    // Asigna descripción pública del colegio al objeto i; la línea de la derecha indica de qué
    // registro se obtiene.
    i.description = "Una comunidad que acompaña a cada familia, dentro y fuera del colegio.";
    // Asigna color principal institucional al objeto i; la línea de la derecha indica de qué
    // registro se obtiene.
    i.primaryColor = color;
    // Asigna UUID del logo público al objeto i; la línea de la derecha indica de qué registro se
    // obtiene.
    i.logoId = svg(
      owner.id,
      "<path d='M200 48l78 30v75c0 50-78 90-78 90s-78-40-78-90V78z' fill='white'/><text x='200' y='155' text-anchor='middle' font-family='Arial' font-size='45' font-weight='bold' fill='" +
        color +
        "'>" +
        letters +
        "</text>",
      color
    );
    // Guarda el objeto mediante su repositorio y devuelve el resultado para la respuesta de la
    // operación.
    return r.institutions().save(i);
  }

  // Prepara un perfil furgonista ficticio con vehículo, documentos y cobertura para los ensayos.
  private PerfilFurgonista driver(
    // correo electrónico
    String email,
    String first,
    String last,
    // marca del vehículo
    String brand,
    // modelo del vehículo
    String model,
    // capacidad total de asientos
    int capacity,
    // patente del vehículo
    String plate,
    // estado actual del registro
    EstadoPerfil status,
    // comunas atendidas cuando no hay territorio dibujado
    List<String> communes,
    List<Colegio> institutions
  ) {
    var u = user(email, first, last, Rol.FURGONISTA);
    // Construye PerfilFurgonista en memoria. Todavía no se ha insertado en la base: eso ocurre al
    // llamar save o saveAndFlush.
    var d = new PerfilFurgonista();
    // Asigna UUID de la cuenta de usuario al objeto d; la línea de la derecha indica de qué
    // registro se obtiene.
    d.userId = u.id;
    // Cambia el estado a status. En un modelo gestionado, JPA detecta esta asignación al confirmar
    // la transacción.
    d.status = status;
    // Asigna presentación escrita del servicio al objeto d; la línea de la derecha indica de qué
    // registro se obtiene.
    d.bio =
      "Transporte escolar cercano y responsable. Coordinación directa con las familias, servicio de ida y regreso y atención personalizada.";
    // Asigna UUID de una foto pública al objeto d; la línea de la derecha indica de qué registro se
    // obtiene.
    d.photoId = svg(
      u.id,
      "<circle cx='200' cy='118' r='56' fill='#D9A783'/><path d='M144 109c0-82 113-82 113 0l-27-27-58 9z' fill='#344239'/><path d='M95 300v-52c0-100 210-100 210 0v52z' fill='#285C4A'/><circle cx='181' cy='118' r='4' fill='#344239'/><circle cx='218' cy='118' r='4' fill='#344239'/><path d='M183 144q17 13 34 0' fill='none' stroke='#8A4C34' stroke-width='4'/>",
      "#E9EDE4"
    );
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    r.drivers().save(d);
    // Construye Vehiculo en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var v = new Vehiculo();
    // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto v; la línea de la
    // derecha indica de qué registro se obtiene.
    v.driverId = d.id;
    // Asigna patente del vehículo al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.plate = plate;
    // Asigna marca del vehículo al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.brand = brand;
    // Asigna modelo del vehículo al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.model = model;
    // Asigna color del furgón al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.color = "Blanco";
    // Asigna año de fabricación al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.manufactureYear = 2022;
    // Asigna capacidad total de asientos al objeto v; la línea de la derecha indica de qué registro
    // se obtiene.
    v.capacity = capacity;
    // Asigna UUID de una foto pública al objeto v; la línea de la derecha indica de qué registro se
    // obtiene.
    v.photoId = svg(
      u.id,
      "<ellipse cx='203' cy='240' rx='160' ry='13' fill='#D5DDD3'/><path d='M42 198V95q0-20 24-20h217l65 82v41z' fill='#FFF' stroke='#82988B' stroke-width='3'/><path d='M68 92h65v62H68zm78 0h65v62h-65zm78 0h47l45 62h-92z' fill='#A7C9C2'/><path d='M42 165h304v24H42z' fill='#F5BA42'/><circle cx='103' cy='208' r='28' fill='#2B3D35'/><circle cx='103' cy='208' r='12' fill='#CBD5CC'/><circle cx='287' cy='208' r='28' fill='#2B3D35'/><circle cx='287' cy='208' r='12' fill='#CBD5CC'/><text x='177' y='184' text-anchor='middle' font-family='Arial' font-size='15' font-weight='bold' fill='#3B3E2B'>ESCOLAR</text>",
      "#EEF2E9"
    );
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    r.vehicles().save(v);
    // Quita comunas repetidas con LinkedHashSet y recorre la selección conservando su orden.
    for (var commune : communes) {
      // Construye CoberturaPorComuna en memoria. Todavía no se ha insertado en la base: eso ocurre
      // al llamar save o saveAndFlush.
      var c = new CoberturaPorComuna();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto c; la línea de
      // la derecha indica de qué registro se obtiene.
      c.driverId = d.id;
      // Asigna comuna al objeto c; la línea de la derecha indica de qué registro se obtiene.
      c.commune = commune;
      // Asigna región al objeto c; la línea de la derecha indica de qué registro se obtiene.
      c.region = "Región Metropolitana";
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.coverage().save(c);
    }
    // Procesa cada elemento de esta colección para aplicar la validación o construir el escenario
    // correspondiente.
    for (var i : institutions) {
      // Construye ColegioAtendido en memoria. Todavía no se ha insertado en la base: eso ocurre al
      // llamar save o saveAndFlush.
      var x = new ColegioAtendido();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto x; la línea de
      // la derecha indica de qué registro se obtiene.
      x.driverId = d.id;
      // Asigna UUID del colegio al objeto x; la línea de la derecha indica de qué registro se
      // obtiene.
      x.institutionId = i.id;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.driverInstitutions().save(x);
    }
    // Procesa cada elemento de esta colección para aplicar la validación o construir el escenario
    // correspondiente.
    for (var t : TipoDocumento.values()) {
      // Construye DocumentoFurgonista en memoria. Todavía no se ha insertado en la base: eso ocurre
      // al llamar save o saveAndFlush.
      var doc = new DocumentoFurgonista();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto doc; la línea
      // de la derecha indica de qué registro se obtiene.
      doc.driverId = d.id;
      // Asigna tipo de requisito documental al objeto doc; la línea de la derecha indica de qué
      // registro se obtiene.
      doc.type = t;
      // Cambia el estado a status == EstadoPerfil.APROBADO ? EstadoDocumento.APROBADO :
      // EstadoDocumento.PENDIENTE. En un modelo gestionado, JPA detecta esta asignación al
      // confirmar la transacción.
      doc.status =
        status == EstadoPerfil.APROBADO ? EstadoDocumento.APROBADO : EstadoDocumento.PENDIENTE;
      // Limpia o acorta el nombre de descarga para quitar caracteres inseguros y respetar el límite
      // de almacenamiento.
      doc.filename = t.name().toLowerCase() + "-demo.txt";
      // Asigna tipo MIME del contenido al objeto doc; la línea de la derecha indica de qué registro
      // se obtiene.
      doc.contentType = "text/plain";
      // Asigna bytes reales del archivo al objeto doc; la línea de la derecha indica de qué
      // registro se obtiene.
      doc.content = ("DOCUMENTO DEMOSTRATIVO FURGONAPP — " + t + " — Sin validez oficial").getBytes(
        StandardCharsets.UTF_8
      );
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.documents().save(doc);
    }
    return d;
  }

  // Inserta contratos ficticios para que las pruebas puedan comprobar vehículos con cupos ocupados.
  private void occupied(
    // perfil del furgonista, con su estado y cobertura
    PerfilFurgonista d,
    // cuenta de usuario sobre la que se está operando
    Usuario guardian,
    Colegio institution,
    int count
  ) {
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var v = r.vehicles().findByDriverId(d.id).orElseThrow();
    for (int n = 0; n < count; n++) {
      // Construye Cotizacion en memoria. Todavía no se ha insertado en la base: eso ocurre al
      // llamar save o saveAndFlush.
      var q = new Cotizacion();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto q; la línea de
      // la derecha indica de qué registro se obtiene.
      q.driverId = d.id;
      // Asigna UUID de la cuenta del apoderado al objeto q; la línea de la derecha indica de qué
      // registro se obtiene.
      q.guardianId = guardian.id;
      // Asigna UUID del colegio al objeto q; la línea de la derecha indica de qué registro se
      // obtiene.
      q.institutionId = institution.id;
      // Asigna dirección escrita al objeto q; la línea de la derecha indica de qué registro se
      // obtiene.
      q.address = "Dirección demostrativa " + n;
      // Asigna comuna al objeto q; la línea de la derecha indica de qué registro se obtiene.
      q.commune = institution.commune;
      // Asigna mensualidad sugerida por el servidor al objeto q; la línea de la derecha indica de
      // qué registro se obtiene.
      q.suggestedPrice = new BigDecimal("75000");
      // Asigna mensualidad ofrecida por el furgonista al objeto q; la línea de la derecha indica de
      // qué registro se obtiene.
      q.offeredPrice = q.suggestedPrice;
      // Cambia el estado a ACEPTADA. En un modelo gestionado, JPA detecta esta asignación al
      // confirmar la transacción.
      q.status = EstadoCotizacion.ACEPTADA;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.quotes().save(q);
      // Construye Contrato en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
      // save o saveAndFlush.
      var c = new Contrato();
      // Asigna UUID de la cotización de origen al objeto c; la línea de la derecha indica de qué
      // registro se obtiene.
      c.quoteId = q.id;
      // Asigna UUID de la cuenta del apoderado al objeto c; la línea de la derecha indica de qué
      // registro se obtiene.
      c.guardianId = guardian.id;
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto c; la línea de
      // la derecha indica de qué registro se obtiene.
      c.driverId = d.id;
      // Asigna UUID del vehículo reservado al objeto c; la línea de la derecha indica de qué
      // registro se obtiene.
      c.vehicleId = v.id;
      // Asigna UUID del colegio al objeto c; la línea de la derecha indica de qué registro se
      // obtiene.
      c.institutionId = institution.id;
      // Asigna mensualidad acordada, sin efectuar un cobro al objeto c; la línea de la derecha
      // indica de qué registro se obtiene.
      c.monthlyPrice = q.offeredPrice;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.contracts().save(c);
    }
  }
}
