import { z } from 'zod';
import { booleanoQuery } from '../../core/utils/query.ts';
import { ESTADOS_SOLUCION, TIPOS_SOLUCION } from '../catalogos/catalogo.enums.ts';

const descripcion = z.string().trim().min(1, 'La descripción es obligatoria');
const idDeLaUrl = z.coerce.number().int().positive();

// origen "ia" no se acepta: esas soluciones las crea el sistema, no una persona
export const crearSolucionSchema = z.object({
    params: z.object({ consulta_id: idDeLaUrl }),
    body: z.object({
        empleado_id: z.uuid('empleado_id inválido').optional(),
        descripcion: descripcion,
        origen: z.enum(['tecnico', 'base_conocimiento']),
        tipo: z.enum(TIPOS_SOLUCION),
    }),
});

export const listarSolucionesSchema = z.object({
    query: z.object({
        page: z.coerce.number().int().min(0).default(0),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        estado: z.enum(ESTADOS_SOLUCION).optional(),
        es_publica: booleanoQuery.optional(),
    }),
});

export const editarSolucionSchema = z.object({
    params: z.object({ solucion_id: idDeLaUrl }),
    body: z.object({
        descripcion: descripcion,
        tipo: z.enum(TIPOS_SOLUCION),
    }),
});

// propuesta no se puede pedir: es el estado inicial, nunca un destino
export const cambiarEstadoSolucionSchema = z.object({
    params: z.object({ solucion_id: idDeLaUrl }),
    body: z.object({ estado: z.enum(['aplicada', 'verificada', 'fallida']) }),
});

export const hacerPublicaSchema = z.object({
    params: z.object({ solucion_id: idDeLaUrl }),
    body: z.object({ es_publica: z.boolean('es_publica debe ser true o false') }),
});

export type CrearSolucionBody = z.infer<typeof crearSolucionSchema>['body'];
export type ListarSolucionesQuery = z.infer<typeof listarSolucionesSchema>['query'];
export type EditarSolucionBody = z.infer<typeof editarSolucionSchema>['body'];
