import { toSolucionDto } from '../soluciones/solucion.mapper.ts';
import * as repository from './reporte.repository.ts';
import { type MetricasQuery, type ResueltasQuery, type CalificacionesQuery } from './reporte.schema.ts';

// redondea a un decimal: 12.345 pasa a 12.3
const redondear = (numero: number): number => {
    return Math.round(numero * 10) / 10;
};

// porcentaje de parte sobre total; si no hay nada que dividir devuelve 0 en vez de NaN
const porcentaje = (parte: number, total: number): number => {
    if (total === 0) {
        return 0;
    }
    return redondear((parte * 100) / total);
};

/*  que cuenta cada numero (los nombres de los campos estaban fijados, pero no que cuenta cada uno; estas son las
    definiciones elegidas):
      total_consultas       consultas creadas dentro del rango
      resueltas             consultas cerradas dentro del rango
      tasa_reapertura_pct   de las creadas, cuantas se reabrieron alguna vez
      autogestion_pct       de las resueltas, cuantas se cerraron sin empleado asignado
      satisfaccion_promedio promedio de las calificaciones de las resueltas (null si no hay)
      carga_por_empleado    lo que cada empleado tiene sin cerrar hoy, sin importar el rango */
export const obtenerMetricas = async (q: MetricasQuery) => {
    const r = await repository.calcularMetricas(q.fecha_inicio, q.fecha_fin);

    const totalCreadas = Number(r.creadas.total);
    const reabiertas = Number(r.creadas.reabiertas);
    const resueltas = Number(r.cerradas.resueltas);
    const autogestionadas = Number(r.cerradas.autogestionadas);

    let tiempoPromedio: number | null = null;
    if (r.cerradas.minutos !== null) {
        tiempoPromedio = redondear(Number(r.cerradas.minutos));
    }
    let satisfaccion: number | null = null;
    if (r.cerradas.satisfaccion !== null) {
        satisfaccion = Math.round(Number(r.cerradas.satisfaccion) * 100) / 100;
    }

    return {
        fecha_inicio: q.fecha_inicio,
        fecha_fin: q.fecha_fin,
        total_consultas: totalCreadas,
        resueltas: resueltas,
        tiempo_promedio_resolucion_min: tiempoPromedio,
        tasa_reapertura_pct: porcentaje(reabiertas, totalCreadas),
        autogestion_pct: porcentaje(autogestionadas, resueltas),
        satisfaccion_promedio: satisfaccion,
        por_topico: r.porTopico.map((fila) => ({
            topico_id: fila.topico_id,
            topico_nombre: fila.topico_nombre,
            total: Number(fila.total),
        })),
        resueltas_por_dia: r.resueltasPorDia.map((fila) => ({
            fecha: fila.fecha,
            total: Number(fila.total),
        })),
        carga_por_empleado: r.carga.map((fila) => ({
            empleado_id: fila.empleado_id,
            abiertas: Number(fila.abiertas),
            en_progreso: Number(fila.en_progreso),
        })),
    };
};

export const buscarResueltas = async (q: ResueltasQuery) => {
    const offset = q.page * q.limit;
    const { filas, total } = await repository.buscarResueltas(q, offset);

    const data = filas.map((fila) => ({
        consulta_id: fila.consulta_id,
        topico_id: fila.consulta_topico_id,
        topico_nombre: fila.topico_nombre,
        especialidad_id: fila.especialidad_id,
        descripcion: fila.consulta_descripcion,
        fecha_cierre: fila.fecha_cierre.toISOString(),
        solucion: toSolucionDto(fila),
    }));

    return { data: data, page: q.page, limit: q.limit, total: total };
};

// calificaciones de las consultas cerradas de un empleado
export const listarCalificaciones = async (q: CalificacionesQuery) => {
    const offset = q.page * q.limit;
    const { resumen, items } = await repository.listarCalificaciones(q.empleado_id, q.limit, offset);

    const calificadas = Number(resumen.calificadas);
    let promedio: number | null = null;
    if (resumen.promedio !== null) {
        promedio = Math.round(Number(resumen.promedio) * 100) / 100;
    }

    const data = {
        promedio: promedio,
        calificadas: calificadas,
        cerradas: Number(resumen.cerradas),
        items: items.map((fila) => ({
            consulta_id: fila.consulta_id,
            cliente_id: fila.cliente_id,
            calificacion_atencion: fila.calificacion_atencion,
            comentario_calificacion: fila.comentario_calificacion,
            fecha_cierre: fila.fecha_cierre.toISOString(),
        })),
    };

    // la paginacion cuenta los items, que son las consultas calificadas
    return { data: data, page: q.page, limit: q.limit, total: calificadas };
};
