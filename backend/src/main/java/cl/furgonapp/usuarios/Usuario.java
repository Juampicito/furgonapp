package cl.furgonapp.usuarios;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Usuario. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "app_user")
public class Usuario extends EntidadConFechas {

  @Column(nullable = false, unique = true)
  /** Correo de la cuenta o contacto del colegio. */
  public String email;

  @Column(nullable = false)
  /** Contraseña transformada con BCrypt; nunca se devuelve a la interfaz. */
  public String passwordHash;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Perfil de acceso: ADMIN, FURGONISTA, APODERADO o COLEGIO. */
  public Rol role;

  @Column(nullable = false)
  /** Nombres del usuario. */
  public String firstName;

  @Column(nullable = false)
  /** Apellidos del usuario. */
  public String lastName;

  /** RUT declarado por el usuario. */
  public String rut;
  /** Teléfono de contacto. */
  public String phone;
  /** Dirección escrita. */
  public String address;

  @Column(nullable = false)
  /** Si es false, la cuenta no puede operar aunque tenga un JWT vigente. */
  public boolean active = true;
}
