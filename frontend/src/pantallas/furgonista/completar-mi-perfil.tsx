'use client';

/**
 * PASOS PARA COMPLETAR EL PERFIL. Une datos personales, foto, vehículo, documentos y cobertura; el botón final solicita revisión administrativa.
 */
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { EtiquetaEstado, Boton } from '@/componentes/controles/botones-formularios-y-modales';

import { MisDatosPersonales } from '@/pantallas/mi-cuenta/mis-datos-personales';

import { FotoYPresentacion } from '@/pantallas/furgonista/mi-foto-y-presentacion';
import { MiVehiculo } from '@/pantallas/furgonista/mi-vehiculo';
import { MisDocumentos } from '@/pantallas/furgonista/mis-documentos';
import { MiCobertura } from '@/pantallas/furgonista/mi-cobertura';

export function CompletarPerfilFurgonista({ initialStep = 0 }: { initialStep?: number }) {
  const { data, run, busy } = useDatosDeSesion();
  const driver = data.drivers[0];
  const [step, setStep] = useState(initialStep);
  if (!driver) return null;
  return (
    <>
      <div className="setup-heading">
        <div>
          <h2>Tu perfil, listo para el camino</h2>
          <p>Completa la información y solicita una revisión del equipo.</p>
        </div>
        <EtiquetaEstado status={driver.status} />
      </div>
      <div className="steps">
        {['Datos personales', 'Mi vehículo', 'Documentación', 'Área de cobertura'].map(
          (label, i) => (
            <button key={label} className={step === i ? 'active' : ''} onClick={() => setStep(i)}>
              <span>{i + 1}</span>
              {label}
            </button>
          ),
        )}
      </div>
      {step === 0 && (
        <>
          <MisDatosPersonales onDone={() => setStep(1)} />
          <FotoYPresentacion />
        </>
      )}
      {step === 1 && (
        <MiVehiculo vehicle={driver.vehicle} driverId={driver.id} onDone={() => setStep(2)} />
      )}
      {step === 2 && <MisDocumentos />}
      {step === 3 && <MiCobertura />}
      <div className="panel verification-callout">
        <ShieldCheck size={30} />
        <div>
          <h3>Verificación del perfil</h3>
          <p>
            Una vez completados los cuatro pasos, un administrador podrá revisar tus documentos y
            aprobar tu perfil. La revisión la realiza el equipo de administración.
          </p>
        </div>
        <Boton
          disabled={busy}
          onClick={() =>
            run(
              () => consultarApi(`/drivers/${driver.id}/submit`, 'POST'),
              'Perfil enviado a revisión. Ingresa como administrador para aprobarlo.',
            )
          }
        >
          Solicitar revisión
        </Boton>
      </div>
    </>
  );
}
