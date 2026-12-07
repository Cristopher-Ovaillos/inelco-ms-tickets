import { z } from 'zod';

const nombrePrioridad = z.string().trim().min(1, 'El nombre es obligatorio').max(50, 'Máximo 50 caracteres');

export const crearPrioridadSchema = z.object({
    body: z.object({
        nombre: nombrePrioridad,
    }),
});

export const editarPrioridadSchema = z.object({
    // lo que llega por la URL es texto: coerce lo convierte a numero antes de validar
    params: z.object({
        prioridad_id: z.coerce.number().int().positive(),
    }),
    body: z.object({
        nombre: nombrePrioridad,
    }),
});

export type CrearPrioridadDto = z.infer<typeof crearPrioridadSchema>['body'];

// en la URL un booleano llega como el texto 'true' o 'false'. z.coerce.boolean() daria true
// para cualquier texto no vacio (incluido 'false'), por eso se aceptan solo esos dos textos
const booleanoDeLaUrl = z
    .enum(['true', 'false'], 'Debe ser true o false')
    .transform((texto) => texto === 'true');

export const listarTopicosSchema = z.object({
    query: z.object({
        activo: booleanoDeLaUrl.optional(),
        tipo: z.enum(['tecnica', 'comercial']).optional(),
    }),
});

export type ListarTopicosQuery = z.infer<typeof listarTopicosSchema>['query'];

const datosTopico = {
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'Máximo 100 caracteres'),
    prioridad_id: z.number('prioridad_id debe ser un número').int().positive(),
    // null = topico comercial
    especialidad_id: z.number('especialidad_id debe ser un número o null').int().positive().nullable(),
};

export const crearTopicoSchema = z.object({
    body: z.object({
        nombre: datosTopico.nombre,
        descripcion: z.string().trim().optional(),
        prioridad_id: datosTopico.prioridad_id,
        especialidad_id: datosTopico.especialidad_id,
    }),
});

export const editarTopicoSchema = z.object({
    params: z.object({
        topico_id: z.coerce.number().int().positive(),
    }),
    body: z.object({
        nombre: datosTopico.nombre,
        descripcion: z.string().trim().nullable(),
        prioridad_id: datosTopico.prioridad_id,
        especialidad_id: datosTopico.especialidad_id,
        activo: z.boolean('activo debe ser true o false'),
    }),
});

export type CrearTopicoBody = z.infer<typeof crearTopicoSchema>['body'];
export type EditarTopicoBody = z.infer<typeof editarTopicoSchema>['body'];
