import { db } from '../../config/database.ts';
import { type ResueltasQuery } from './reporte.schema.ts';
import { type SolucionRow } from '../soluciones/solucion.repository.ts';

/*  consultas para los reportes. postgres devuelve COUNT y AVG como texto (son bigint y numeric),
    por eso cada resultado numerico se convierte con Number() antes de salir de aca */

// las fechas del filtro son dias completos: desde el inicio del primer dia hasta el fin del ultimo.
// "fecha_fin::date + 1" es el dia siguiente a las 00:00, y el < deja afuera ese instante.
// la columna se pasa como parametro porque cada consulta mide una fecha distinta
const enRango = (columna: string): string => {
    return columna + " >= $<fecha_inicio>::date AND " + columna + " < ($<fecha_fin>::date + 1)";
};

export const calcularMetricas = async (fechaInicio: string, fechaFin: string) => {
    const p = { fecha_inicio: fechaInicio, fecha_fin: fechaFin };

    // consultas creadas en el rango
    const creadas = await db.one<{ total: string; reabiertas: string }>(
        'SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE veces_reabierta > 0) AS reabiertas' +
        ' FROM consultas WHERE ' + enRango('fecha_creacion'), p);

    // consultas cerradas en el rango, con su tiempo de resolucion en minutos
    const cerradas = await db.one<{
        resueltas: string; minutos: string | null; autogestionadas: string; satisfaccion: string | null;
    }>(
        'SELECT COUNT(*) AS resueltas,' +
        ' AVG(EXTRACT(EPOCH FROM (fecha_cierre - fecha_creacion)) / 60) AS minutos,' +
        ' COUNT(*) FILTER (WHERE fue_autogestionada) AS autogestionadas,' +
        ' AVG(calificacion_atencion) AS satisfaccion' +
        ' FROM consultas WHERE estado = \'cerrada\' AND ' + enRango('fecha_cierre'), p);

    const porTopico = await db.any<{ topico_id: number; topico_nombre: string; total: string }>(
        'SELECT c.topico_id, t.nombre AS topico_nombre, COUNT(*) AS total' +
        ' FROM consultas c JOIN topicos t ON t.id = c.topico_id' +
        ' WHERE ' + enRango('c.fecha_creacion') +
        ' GROUP BY c.topico_id, t.nombre ORDER BY total DESC, t.nombre', p);

    const resueltasPorDia = await db.any<{ fecha: string; total: string }>(
        'SELECT TO_CHAR(fecha_cierre::date, \'YYYY-MM-DD\') AS fecha, COUNT(*) AS total' +
        ' FROM consultas WHERE estado = \'cerrada\' AND ' + enRango('fecha_cierre') +
        ' GROUP BY fecha_cierre::date ORDER BY fecha_cierre::date', p);

    // carga de hoy: lo que cada empleado tiene sin cerrar. no depende del rango de fechas
    const carga = await db.any<{ empleado_id: string; abiertas: string; en_progreso: string }>(
        'SELECT empleado_id,' +
        ' COUNT(*) FILTER (WHERE estado = \'abierta\') AS abiertas,' +
        ' COUNT(*) FILTER (WHERE estado = \'en_progreso\') AS en_progreso' +
        ' FROM consultas WHERE empleado_id IS NOT NULL AND estado <> \'cerrada\'' +
        ' GROUP BY empleado_id ORDER BY empleado_id');

    return { creadas, cerradas, porTopico, resueltasPorDia, carga };
};

export interface ResueltaRow extends SolucionRow {
    // columnas de la consulta; las de la solucion vienen en SolucionRow
    consulta_topico_id: number;
    topico_nombre: string;
    especialidad_id: number | null;
    consulta_descripcion: string;
    fecha_cierre: Date;
}

/*  consultas cerradas que tienen al menos una solucion aplicada o verificada, buscadas por texto.
    una consulta puede tener varias soluciones y se devuelve una por consulta: DISTINCT ON (c.id)
    se queda con la primera fila de cada consulta segun el ORDER BY de adentro, que pone primero la
    solucion mas reciente. el ORDER BY de afuera ordena el resultado final por fecha de cierre. */
export const buscarResueltas = async (q: ResueltasQuery, offset: number) => {
    let where =
        " WHERE c.estado = 'cerrada' AND s.estado IN ('aplicada', 'verificada')" +
        " AND (c.descripcion ILIKE '%' || $<q> || '%' OR s.descripcion ILIKE '%' || $<q> || '%')";
    if (q.topico_id) {
        where += ' AND c.topico_id = $<topico_id>';
    }
    if (q.especialidad_id) {
        where += ' AND t.especialidad_id = $<especialidad_id>';
    }
    if (q.tipo_solucion) {
        where += ' AND s.tipo = $<tipo_solucion>';
    }

    const desde =
        ' FROM consultas c' +
        ' JOIN topicos t ON t.id = c.topico_id' +
        ' JOIN soluciones s ON s.consulta_id = c.id' +
        where;

    const valores = {
        q: q.q,
        topico_id: q.topico_id,
        especialidad_id: q.especialidad_id,
        tipo_solucion: q.tipo_solucion,
        limit: q.limit,
        offset: offset,
    };

    const filas = await db.any<ResueltaRow>(
        'SELECT * FROM (' +
        ' SELECT DISTINCT ON (c.id)' +
        ' s.id, s.consulta_id, s.empleado_id, s.descripcion, s.es_publica, s.origen, s.estado, s.tipo,' +
        ' s.fecha_creacion, s.fecha_actualizacion,' +
        ' c.topico_id AS consulta_topico_id, t.nombre AS topico_nombre, t.especialidad_id,' +
        ' c.descripcion AS consulta_descripcion, c.fecha_cierre' +
        desde +
        ' ORDER BY c.id, s.fecha_creacion DESC, s.id DESC' +
        ') AS una_por_consulta' +
        ' ORDER BY fecha_cierre DESC, consulta_id DESC LIMIT $<limit> OFFSET $<offset>',
        valores,
    );
    const resultado = await db.one<{ total: string }>('SELECT COUNT(DISTINCT c.id) AS total' + desde, valores);

    return { filas, total: Number(resultado.total) };
};

export interface CalificacionRow {
    consulta_id: number;
    cliente_id: string | null;
    calificacion_atencion: number;
    comentario_calificacion: string | null;
    fecha_cierre: Date;
}

export const listarCalificaciones = async (empleadoId: string, limit: number, offset: number) => {
    // resumen del empleado: cuantas cerro, cuantas fueron calificadas y el promedio
    const resumen = await db.one<{ cerradas: string; calificadas: string; promedio: string | null }>(
        'SELECT COUNT(*) AS cerradas,' +
        ' COUNT(calificacion_atencion) AS calificadas,' +
        ' AVG(calificacion_atencion) AS promedio' +
        " FROM consultas WHERE empleado_id = $1 AND estado = 'cerrada'",
        [empleadoId]);

    const items = await db.any<CalificacionRow>(
        'SELECT id AS consulta_id, cliente_id, calificacion_atencion, comentario_calificacion, fecha_cierre' +
        " FROM consultas WHERE empleado_id = $1 AND estado = 'cerrada' AND calificacion_atencion IS NOT NULL" +
        ' ORDER BY fecha_cierre DESC, id DESC LIMIT $2 OFFSET $3',
        [empleadoId, limit, offset]);

    return { resumen, items };
};
