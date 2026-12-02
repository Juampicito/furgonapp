package cl.furgonapp.usuarios;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Usuario. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "app_user")
public class Usuario extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, unique = true)
  /** Correo de la cuenta o contacto del colegio. */
  public String email;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Contraseña transformada con BCrypt; nunca se devuelve a la interfaz. */
  public String passwordHash;

  // Guarda el nombre del estado del enum, en lugar de su posición numérica.
  @Enumerated(EnumType.STRING)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Perfil de acceso: ADMIN, FURGONISTA, APODERADO o COLEGIO. */
  public Rol role;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Nombres del usuario. */
  public String firstName;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Apellidos del usuario. */
  public String lastName;

  /** RUT declarado por el usuario. */
  public String rut;
  /** Teléfono de contacto. */
  public String phone;
  /** Dirección escrita. */
  public String address;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Si es false, la cuenta no puede operar aunque tenga un JWT vigente. */
  public boolean active = true;
}
