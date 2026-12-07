import { type ConsultaRow, type ConsultaTecnicaRow, type ConsultaListaRow, type ReasignacionRow } from './consulta.repository.ts';
import { type SolucionRow } from '../soluciones/solucion.repository.ts';
import { toSolucionDto } from '../soluciones/solucion.mapper.ts';

export const toConsultaTecnicaDto = (consulta: ConsultaRow, tecnica: ConsultaTecnicaRow) => ({
    id: consulta.id,
    cliente_id: consulta.cliente_id,
    empleado_id: consulta.empleado_id,
    topico_id: consulta.topico_id,
    prioridad_id: consulta.prioridad_id,
    estado: consulta.estado,
    descripcion: consulta.descripcion,
    fecha_creacion: consulta.fecha_creacion.toISOString(),
    sistema_externo_id: tecnica.sistema_externo_id,
    datos_sistema_cache: tecnica.datos_sistema_cache,
});

// el listado deja datos_sistema_cache en null: no se carga la lista con ese json: pesa y solo hace falta en el detalle
export const toConsultaListaDto = (fila: ConsultaListaRow) => {
    return toConsultaDto(fila, null);
};

// el detalle muestra la foto del sistema y las soluciones de la consulta
export const toConsultaDetalleDto = (fila: ConsultaListaRow, soluciones: SolucionRow[]) => {
    const dto = toConsultaDto(fila, fila.datos_sistema_cache);
    const solucionesDto = soluciones.map(toSolucionDto);
    // los tres puntos copian todos los campos de dto y despues se suma el campo soluciones
    return { ...dto, soluciones: solucionesDto };
};

const toConsultaDto = (fila: ConsultaListaRow, datosSistema: unknown) => {
    // una consulta abierta todavia no tiene fecha de cierre
    let fechaCierre: string | null = null;
    if (fila.fecha_cierre) {
        fechaCierre = fila.fecha_cierre.toISOString();
    }

    return {
        id: fila.id,
        tipo: fila.tipo,
        cliente_id: fila.cliente_id,
        empleado_id: fila.empleado_id,
        topico_id: fila.topico_id,
        topico_nombre: fila.topico_nombre,
        especialidad_id: fila.especialidad_id,
        prioridad_id: fila.prioridad_id,
        prioridad_nombre: fila.prioridad_nombre,
        estado: fila.estado,
        descripcion: fila.descripcion,
        fue_autogestionada: fila.fue_autogestionada,
        intervencion_ia: fila.intervencion_ia,
        veces_reabierta: fila.veces_reabierta,
        es_frecuente: fila.es_frecuente,
        calificacion_atencion: fila.calificacion_atencion,
        comentario_calificacion: fila.comentario_calificacion,
        fecha_creacion: fila.fecha_creacion.toISOString(),
        fecha_actualizacion: fila.fecha_actualizacion.toISOString(),
        fecha_cierre: fechaCierre,
        sistema_externo_id: fila.sistema_externo_id,
        datos_sistema_cache: datosSistema,
        guest_nombre: fila.guest_nombre,
        guest_email: fila.guest_email,
        guest_telefono: fila.guest_telefono,
        derivada_a_ventas: fila.derivada_a_ventas,
    };
};

export const toReasignacionDto = (fila: ReasignacionRow) => ({
    id: fila.id,
    consulta_id: fila.consulta_id,
    tecnico_origen_id: fila.tecnico_origen_id,
    tecnico_destino_id: fila.tecnico_destino_id,
    motivo: fila.motivo,
    fecha_asignacion: fila.fecha_asignacion.toISOString(),
});
