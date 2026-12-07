import { z } from 'zod';
import { TIPOS_SOLUCION } from '../catalogos/catalogo.enums.ts';

const page = z.coerce.number().int().min(0).default(0);
const limit = z.coerce.number().int().min(1).max(100).default(20);

// fecha del calendario con formato YYYY-MM-DD
const fecha = z.iso.date('Debe ser una fecha YYYY-MM-DD');

export const metricasSchema = z.object({
    query: z.object({
        fecha_inicio: fecha,
        fecha_fin: fecha,
    }).refine((q) => q.fecha_inicio <= q.fecha_fin, 'fecha_inicio no puede ser posterior a fecha_fin'),
});

export const resueltasSchema = z.object({
    query: z.object({
        page: page,
        limit: limit,
        // minimo 2 letras: con una sola se traerian casi todas las consultas
        q: z.string().trim().min(2, 'q necesita al menos 2 caracteres').max(200),
        topico_id: z.coerce.number().int().positive().optional(),
        especialidad_id: z.coerce.number().int().positive().optional(),
        tipo_solucion: z.enum(TIPOS_SOLUCION).optional(),
    }),
});

export const calificacionesSchema = z.object({
    query: z.object({
        page: page,
        limit: limit,
        empleado_id: z.uuid('empleado_id inválido'),
    }),
});

export type MetricasQuery = z.infer<typeof metricasSchema>['query'];
export type ResueltasQuery = z.infer<typeof resueltasSchema>['query'];
export type CalificacionesQuery = z.infer<typeof calificacionesSchema>['query'];
