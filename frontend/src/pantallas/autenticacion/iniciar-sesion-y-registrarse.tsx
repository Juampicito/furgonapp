'use client';

/**
 * INICIAR SESIÓN / CREAR CUENTA. Aquí están los campos y botones de acceso. El envío usa cliente-api.ts; la contraseña se verifica en el backend.
 */
import { useState } from 'react';
import {
  BusFront,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import { iniciarSesion, registrarCuenta } from '@/conexion-con-servidor/cliente-api';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';
import type { Role } from '@/datos/tipos-de-datos';

// Muestra acceso y registro en una misma pantalla. Los useState conservan campos; onSubmit envía
// los datos y redirige al panel del rol recibido.
export default function InicioSesionYRegistro() {
  // mode guarda pestaña activa: login o register; setMode lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [mode, setMode] = useState<'login' | 'register'>('login');
  // role guarda rol seleccionado al crear una cuenta; ADMIN no pertenece al registro público;
  // setRole lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [role, setRole] = useState<Exclude<Role, 'ADMIN'>>('APODERADO');
  // email guarda correo escrito en el formulario; setEmail lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [email, setEmail] = useState('');
  // password guarda contraseña escrita, mantenida solo en el estado local del formulario;
  // setPassword lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [password, setPassword] = useState('');
  // confirmation guarda repetición de contraseña para detectar errores antes de enviar el registro;
  // setConfirmation lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [confirmation, setConfirmation] = useState('');
  // firstName guarda nombre escrito; setFirstName lo cambia y hace que React vuelva a mostrar el
  // componente con ese valor.
  const [firstName, setFirstName] = useState('');
  // lastName guarda apellido escrito; setLastName lo cambia y hace que React vuelva a mostrar el
  // componente con ese valor.
  const [lastName, setLastName] = useState('');
  // visible guarda si la contraseña se ve como texto o se oculta; setVisible lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [visible, setVisible] = useState(false);
  // busy guarda si hay una operación en curso, para deshabilitar acciones; setBusy lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [busy, setBusy] = useState(false);
  // error guarda mensaje de error que se mostrará en pantalla; setError lo cambia y hace que React
  // vuelva a mostrar el componente con ese valor.
  const [error, setError] = useState('');
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <main className="welcome">
      <header className="welcome-nav">
        <a href="/" className="brand">
          <span className="brand-icon">
            <BusFront size={24} />
          </span>
          Furgon<span>App</span>
          <i />
        </a>
        <span className="auth-header-note">Tu comunidad, más cerca</span>
      </header>
      <div className="welcome-body">
        <section className="welcome-intro">
          <span className="eyebrow">CONECTAMOS CAMINOS, ACERCAMOS FAMILIAS</span>
          <h1>
            Un buen viaje
            <br />
            empieza <em>aquí.</em>
          </h1>
          <p>
            El transporte escolar de tu comunidad,
            <br className="desktop-only" /> más simple, cercano y organizado.
          </p>
          <div className="welcome-illustration" aria-hidden="true">
            <div className="road road-one" />
            <div className="road road-two" />
            <span className="map-marker marker-school">
              <GraduationCap size={29} />
            </span>
            <span className="map-marker marker-home">
              <HeartHandshake size={26} />
            </span>
            <div className="bus-art">
              <BusFront size={82} strokeWidth={1.3} />
              <span>FurgonApp</span>
            </div>
          </div>
          <div className="welcome-benefits">
            <span>
              <ShieldCheck size={17} /> Tu cuenta personal
            </span>
            <span>
              <HeartHandshake size={17} /> Tu comunidad escolar
            </span>
          </div>
        </section>
        <section className="access auth-access">
          <div className="auth-tabs" aria-label="Acceso a la plataforma">
            <button
              type="button"
              aria-pressed={
                /* Informa a tecnologías de asistencia qué pestaña está seleccionada; no determina permisos del usuario. */ mode ===
                'login'
              }
              onClick={() => /* Actualiza pestaña activa: login o register y React vuelve a mostrar el componente con el nuevo valor. */ {
                // Actualiza pestaña activa: login o register y React vuelve a mostrar el componente
                // con el nuevo valor.
                setMode('login');
                // Limpia el error anterior antes de probar nuevamente.
                setError('');
                // Actualiza contraseña escrita, mantenida solo en el estado local del formulario y
                // React vuelve a mostrar el componente con el nuevo valor.
                setPassword('');
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              aria-pressed={mode === 'register'}
              onClick={() => /* Actualiza pestaña activa: login o register y React vuelve a mostrar el componente con el nuevo valor. */ {
                // Actualiza pestaña activa: login o register y React vuelve a mostrar el componente
                // con el nuevo valor.
                setMode('register');
                // Limpia el error anterior antes de probar nuevamente.
                setError('');
                // Actualiza contraseña escrita, mantenida solo en el estado local del formulario y
                // React vuelve a mostrar el componente con el nuevo valor.
                setPassword('');
                // Actualiza repetición de contraseña para detectar errores antes de enviar el
                // registro y React vuelve a mostrar el componente con el nuevo valor.
                setConfirmation('');
              }}
            >
              Crear cuenta
            </button>
          </div>
          <span className="eyebrow">TU ESPACIO EN FURGONAPP</span>
          <h2>{mode === 'login' ? 'Qué bueno verte de nuevo' : 'Empieza a conectar'}</h2>
          <p>
            {mode === 'login'
              ? 'Ingresa con tu correo y contraseña.'
              : 'Crea tu cuenta y completa tu perfil para comenzar.'}
          </p>
          <form
            className="auth-form"
            onSubmit={async (
              e,
            ) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
              // Evita el envío HTML que recargaría la página; el formulario se resolverá con
              // JavaScript y peticiones a la API.
              e.preventDefault();
              // Limpia el error anterior antes de probar nuevamente.
              setError('');
              // Detiene solo el registro cuando la contraseña y su confirmación son distintas; el
              // login no usa confirmación.
              if (mode === 'register' && password !== confirmation) {
                // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
                setError('Las contraseñas no coinciden.');
                return;
              }
              // Bloquea temporalmente las acciones para no enviar otra petición mientras esta sigue
              // en curso.
              setBusy(true);
              try {
                // await espera el JWT del login o del registro. El resultado es la ruta del rol
                // real de la cuenta y después se navega a ella.
                const destination =
                  mode === 'login'
                    ? await iniciarSesion(email, password)
                    : await registrarCuenta({ email, password, firstName, lastName, role });
                // Navega a la pantalla de destino. replace sustituye la entrada del historial;
                // assign/href permiten volver atrás.
                window.location.assign('/' + destination);
              } catch (error) {
                // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
                setError(error instanceof Error ? error.message : 'No se pudo ingresar.');
                // Vuelve a habilitar las acciones al terminar o fallar la operación.
                setBusy(false);
              }
            }}
          >
            {/* Campos exclusivos de crear cuenta: no se incluyen en el formulario de inicio de sesión. */}
            {mode === 'register' && (
              <>
                <Campo label="Tipo de cuenta">
                  <select
                    value={role}
                    onChange={(e) =>
                      /* Actualiza rol seleccionado al crear una cuenta; ADMIN no pertenece al registro público y React vuelve a mostrar el componente con el nuevo valor. */ setRole(
                        e.target.value as Exclude<Role, 'ADMIN'>,
                      )
                    }
                  >
                    <option value="APODERADO">Apoderado</option>
                    <option value="FURGONISTA">Furgonista</option>
                    <option value="COLEGIO">Colegio</option>
                  </select>
                </Campo>
                <div className="auth-names">
                  <Campo label="Nombre">
                    <input
                      required
                      maxLength={100}
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) =>
                        /* Actualiza nombre escrito y React vuelve a mostrar el componente con el nuevo valor. */ setFirstName(
                          e.target.value,
                        )
                      }
                    />
                  </Campo>
                  <Campo label="Apellido">
                    <input
                      required
                      maxLength={100}
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) =>
                        /* Actualiza apellido escrito y React vuelve a mostrar el componente con el nuevo valor. */ setLastName(
                          e.target.value,
                        )
                      }
                    />
                  </Campo>
                </div>
              </>
            )}
            <Campo label="Correo electrónico">
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="username"
                value={email}
                onChange={(e) =>
                  /* Actualiza correo escrito en el formulario y React vuelve a mostrar el componente con el nuevo valor. */ setEmail(
                    e.target.value,
                  )
                }
              />
            </Campo>
            <div className="auth-password">
              <Campo label="Contraseña">
                <input
                  type={
                    /* El ternario cambia solo cómo se muestra el campo: visible=true deja leer la contraseña y false la oculta; su valor no cambia. */ visible
                      ? 'text'
                      : 'password'
                  }
                  required
                  minLength={mode === 'register' ? 12 : undefined}
                  maxLength={72}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) =>
                    /* Actualiza contraseña escrita, mantenida solo en el estado local del formulario y React vuelve a mostrar el componente con el nuevo valor. */ setPassword(
                      e.target.value,
                    )
                  }
                />
              </Campo>
              <button
                type="button"
                className="icon-button"
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() =>
                  /* Actualiza si la contraseña se ve como texto o se oculta y React vuelve a mostrar el componente con el nuevo valor. */ setVisible(
                    !visible,
                  )
                }
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {/* Campos exclusivos de crear cuenta: no se incluyen en el formulario de inicio de sesión. */}
            {mode === 'register' && (
              <>
                <small className="muted">
                  Usa al menos 12 caracteres. Puedes utilizar una frase larga.
                </small>
                <Campo label="Confirmar contraseña">
                  <input
                    type={visible ? 'text' : 'password'}
                    required
                    minLength={12}
                    maxLength={72}
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(e) =>
                      /* Actualiza repetición de contraseña para detectar errores antes de enviar el registro y React vuelve a mostrar el componente con el nuevo valor. */ setConfirmation(
                        e.target.value,
                      )
                    }
                  />
                </Campo>
                {role === 'FURGONISTA' && (
                  <p className="soft-note">
                    Antes de recibir solicitudes tendrás que completar tus datos, registrar tu
                    vehículo y enviar tus documentos a revisión.
                  </p>
                )}
                {role === 'COLEGIO' && (
                  <p className="soft-note">
                    Después de registrarte, completa los datos de tu institución en tu panel.
                  </p>
                )}
              </>
            )}
            {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
            {error && (
              <div role="alert" className="inline-error">
                {error}
              </div>
            )}
            <Boton
              disabled={
                /* Evita un segundo envío desde este botón mientras hay una petición en curso. Las validaciones reales se repiten en el servidor. */ busy
              }
            >
              {busy ? 'Un momento…' : mode === 'login' ? 'Ingresar' : 'Registrarme'}
              <ArrowRight size={18} />
            </Boton>
          </form>
        </section>
      </div>
      <footer className="welcome-footer">
        <span>Hecho para acompañar a tu comunidad.</span>
        <span>FurgonApp</span>
      </footer>
    </main>
  );
}
