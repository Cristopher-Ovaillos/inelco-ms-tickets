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
