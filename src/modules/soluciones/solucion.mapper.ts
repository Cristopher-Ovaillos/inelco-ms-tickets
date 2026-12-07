import { type SolucionRow } from './solucion.repository.ts';

// las fechas salen de la base como Date; la API las devuelve como texto ISO
export const toSolucionDto = (fila: SolucionRow) => ({
    id: fila.id,
    consulta_id: fila.consulta_id,
    empleado_id: fila.empleado_id,
    descripcion: fila.descripcion,
    es_publica: fila.es_publica,
    origen: fila.origen,
    estado: fila.estado,
    tipo: fila.tipo,
    fecha_creacion: fila.fecha_creacion.toISOString(),
    fecha_actualizacion: fila.fecha_actualizacion.toISOString(),
});
