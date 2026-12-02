'use client';

/**
 * COLEGIOS GUARDADOS DEL APODERADO. Aquí se agregan y quitan favoritos. Entrar a un colegio abre buscar-furgonista-y-cotizar.tsx.
 */
import { useState } from 'react';
import {
  GraduationCap,
  ArrowRight,
  MapPin,
  Check,
  BusFront,
  FileCheck2,
  Heart,
} from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import {
  Boton,
  Indicador,
  EstadoVacio,
  Modal,
} from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';

import { MapaDeColegios } from '@/componentes/mapas/mapa-de-colegios';

import type { Institution } from '@/datos/tipos-de-datos';
import { BuscarFurgonistaYSolicitarCotizacion } from '@/pantallas/apoderado/buscar-furgonista-y-cotizar';

// Lista favoritos del apoderado, permite guardarlos o quitarlos y abre la búsqueda de transporte
// dentro del colegio elegido.
export function MisColegios() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // selected guarda elemento seleccionado para abrir su ficha o diálogo; setSelected lo cambia y
  // hace que React vuelva a mostrar el componente con ese valor.
  const [selected, setSelected] = useState<Institution | null>(null);
  // remove guarda el valor editable de este componente; setRemove lo cambia y hace que React vuelva
  // a mostrar el componente con ese valor.
  const [remove, setRemove] = useState<Institution | null>(null);
  // Cruza el directorio de colegios con los UUID favoritos de esta cuenta para mostrar solo los
  // guardados.
  const saved = data.institutions.filter((i) => data.savedInstitutionIds?.includes(i.id));
  if (selected)
    // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
    // estado y los datos calculados arriba.
    return (
      <BuscarFurgonistaYSolicitarCotizacion
        institution={data.institutions.find((i) => i.id === selected.id) ?? selected}
        onBack={() => setSelected(null)}
      />
    );
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <>
      <div className="overview-banner guardian-banner">
        <div>
          <span className="eyebrow">CERCA DE LO QUE MÁS IMPORTA</span>
          <h2>El próximo viaje empieza en tu colegio.</h2>
          <p>Encuentra a los furgonistas de tu comunidad y viaja con tranquilidad.</p>
          <a href="#buscar-colegio" className="text-link">
            Encontrar mi institución <ArrowRight size={17} />
          </a>
        </div>
        <div className="banner-art">
          <GraduationCap size={115} strokeWidth={1.1} />
        </div>
      </div>
      <div className="stats-grid three">
        <Indicador
          label="Mis instituciones"
          value={saved.length}
          foot="Tu comunidad en un solo lugar"
          icon={<GraduationCap size={20} />}
        />
        <Indicador
          label="Cotizaciones abiertas"
          value={
            data.quotes.filter((q) =>
              ['SOLICITADA', 'EN_REVISION', 'OFERTA_ENVIADA'].includes(q.status),
            ).length
          }
          foot="Sigue el estado de tus solicitudes"
          icon={<BusFront size={20} />}
        />
        <Indicador
          label="Viajes confirmados"
          value={data.contracts.length}
          foot="Contratos con cupo reservado"
          icon={<FileCheck2 size={20} />}
        />
      </div>
      <div className="section-title">
        <div>
          <h2>Mis instituciones</h2>
          <p>Selecciona un colegio para encontrar transporte.</p>
        </div>
        <Heart size={20} className="muted" />
      </div>
      {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
      {!saved.length ? (
        <EstadoVacio title="Tu comunidad te espera">
          Busca y guarda una institución para comenzar. Puedes agregar más de una.
        </EstadoVacio>
      ) : (
        <div className="institution-grid">
          {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
          {saved.map((i) => (
            <article className="panel institution-card" key={i.id}>
              <div className="institution-top" style={{ borderColor: i.primaryColor }}>
                {i.logoId ? (
                  <img alt={`Logo ${i.name}`} src={`/api/media/${i.logoId}`} />
                ) : (
                  <GraduationCap size={38} />
                )}
                <span className="saved-label">
                  <Check size={14} /> Guardada
                </span>
              </div>
              <h3>{i.name}</h3>
              <p>
                <MapPin size={15} />
                {i.commune}
              </p>
              <div className="row-between">
                <Boton
                  variant="secondary"
                  onClick={() =>
                    /* Actualiza elemento seleccionado para abrir su ficha o diálogo y React vuelve a mostrar el componente con el nuevo valor. */ setSelected(
                      i,
                    )
                  }
                >
                  Entrar al colegio <ArrowRight size={16} />
                </Boton>
                <button
                  className="icon-button"
                  title="Quitar institución"
                  aria-label={`Quitar ${i.name}`}
                  onClick={() =>
                    /* Actualiza remove y React vuelve a mostrar el componente con el nuevo valor. */ setRemove(
                      i,
                    )
                  }
                >
                  ×
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <section className="panel institution-search" id="buscar-colegio">
        <div className="panel-title">
          <h3>Encuentra tu institución</h3>
          <p>Un mismo espacio para todos los colegios de tu familia.</p>
        </div>
        <MapaDeColegios
          institutions={data.institutions}
          selectedIds={data.savedInstitutionIds ?? []}
          busy={busy}
          actionLabel="Guardar institución"
          selectedActionLabel="Entrar al colegio"
          onChoose={(
            institution,
          ) => /* Recibe el colegio elegido en el mapa y aplica la selección o acción de favorito definida por esta pantalla. */ {
            if (data.savedInstitutionIds?.includes(institution.id))
              /* Actualiza elemento seleccionado para abrir su ficha o diálogo y React vuelve a mostrar el componente con el nuevo valor. */ setSelected(
                institution,
              );
            else
              /* Guarda o quita la relación de favorito entre esta cuenta y el colegio elegido. */ void run(
                () =>
                  /* Guarda o quita la relación de favorito entre esta cuenta y el colegio elegido. */ consultarApi(
                    `/guardians/me/institutions/${institution.id}`,
                    'POST',
                  ),
                'Institución guardada',
              );
          }}
        />
      </section>
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {remove && (
        <Modal
          title="¿Quitar institución?"
          onClose={() =>
            /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setRemove(
              null,
            )
          }
        >
          <p>
            {remove.name} dejará de aparecer en tus instituciones guardadas. Tus contratos se
            conservarán.
          </p>
          <div className="modal-actions">
            <Boton
              variant="secondary"
              onClick={() =>
                /* Cierra o limpia remove: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setRemove(
                  null,
                )
              }
            >
              Volver
            </Boton>
            <Boton
              variant="danger"
              disabled={busy}
              onClick={async () => /* Guarda o quita la relación de favorito entre esta cuenta y el colegio elegido. */ {
                // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el
                // servidor guardó la operación.
                if (
                  await run(
                    () =>
                      /* Guarda o quita la relación de favorito entre esta cuenta y el colegio elegido. */ consultarApi(
                        `/guardians/me/institutions/${remove.id}`,
                        'DELETE',
                      ),
                    'Institución quitada',
                  )
                )
                  // Cierra o limpia remove: null indica que ya no hay un elemento seleccionado para
                  // ese diálogo o resultado.
                  setRemove(null);
              }}
            >
              Quitar institución
            </Boton>
          </div>
        </Modal>
      )}
    </>
  );
}
