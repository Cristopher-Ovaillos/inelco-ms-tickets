import { z } from 'zod';

export const crearConsultaTecnicaSchema = z.object({
    body: z.object({
        cliente_id: z.uuid('cliente_id inválido'),
        topico_id: z.number('topico_id debe ser un número').int().positive(),
        prioridad_id: z.number('prioridad_id debe ser un número').int().positive(),
        descripcion: z.string().min(1, 'La descripción es obligatoria').max(2000),
        sistema_externo_id: z.string().min(1, 'El sistema es obligatorio').max(100),
        ubicacion: z.object({
            latitud: z.number().min(-90).max(90),
            longitud: z.number().min(-180).max(180),
        }).optional(),
    }),
});

export type CrearConsultaTecnicaDto = z.infer<typeof crearConsultaTecnicaSchema>['body'];

export const listarConsultasSchema = z.object({
    query: z.object({
        //lo que llega por la URL es texto: coerce lo convierte a numero antes de validar
        page: z.coerce.number().int().min(0).default(0),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        //uno o varios estados separados por coma, ej: abierta,en_progreso
        estado: z.string().refine((texto) => {
            const estados = texto.split(',');
            const validos = ['abierta', 'en_progreso', 'cerrada'];
            return estados.every((estado) => validos.includes(estado));
        }, 'Estado inválido: abierta, en_progreso o cerrada, separados por coma').optional(),
        tipo: z.enum(['tecnica', 'comercial']).optional(),
        prioridad_id: z.coerce.number().int().positive().optional(),
        topico_id: z.coerce.number().int().positive().optional(),
        cliente_id: z.uuid('cliente_id inválido').optional(),
        //un id de empleado, o el texto null para pedir las consultas sin asignar
        empleado_id: z.union([z.uuid(), z.literal('null')], 'empleado_id debe ser un UUID o null').optional(),
        search: z.string().trim().max(200).optional(),
        //lista cerrada: este valor termina eligiendo el ORDER BY del SQL
        orden: z.enum(['-fecha_creacion', 'fecha_creacion', '-prioridad_id', '-fecha_cierre']).default('-fecha_creacion'),
    }),
});

// rutas que llevan solo el id de la consulta: /consultas/:consulta_id
export const consultaIdSchema = z.object({
    params: z.object({
        consulta_id: z.coerce.number().int().positive(),
    }),
});

export type ListarConsultasQuery = z.infer<typeof listarConsultasSchema>['query'];

// el id de la consulta viene en la URL en todas las acciones; el resto cambia en cada una
const consultaId = z.coerce.number().int().positive();

export const asignarEmpleadoSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    body: z.object({
        empleado_id: z.uuid('empleado_id inválido'),
        motivo: z.string().trim().max(500).optional(),
    }),
});

export const cambiarEstadoSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    // cerrar no va aca: tiene su propio endpoint porque exige otras comprobaciones
    body: z.object({ estado: z.enum(['abierta', 'en_progreso']) }),
});

export const cambiarPrioridadSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    body: z.object({ prioridad_id: z.number('prioridad_id debe ser un número').int().positive() }),
});

// el cuerpo es opcional: un empleado cierra sin mandar nada, un cliente puede calificar al cerrar
export const cerrarConsultaSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    body: z.object({
        calificacion_atencion: z.number().int().min(1).max(5).optional(),
        comentario_calificacion: z.string().trim().max(500).optional(),
    }).default({}),
});

export const calificarConsultaSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    body: z.object({
        calificacion_atencion: z.number('La calificación debe ser un número').int().min(1).max(5),
        comentario_calificacion: z.string().trim().max(500).optional(),
    }),
});

export const marcarFrecuenteSchema = z.object({
    params: z.object({ consulta_id: consultaId }),
    body: z.object({ es_frecuente: z.boolean('es_frecuente debe ser true o false') }),
});

export type AsignarEmpleadoBody = z.infer<typeof asignarEmpleadoSchema>['body'];
export type CerrarConsultaBody = z.infer<typeof cerrarConsultaSchema>['body'];
export type CalificarConsultaBody = z.infer<typeof calificarConsultaSchema>['body'];

// el invitado deja nombre y correo. al cliente con sesion no se le piden: ya estan en su cuenta
export const crearConsultaComercialSchema = z.object({
    body: z.object({
        // lo completa el guardia invitadoOCliente, null = invitado
        cliente_id: z.uuid('cliente_id inválido').nullable(),
        topico_id: z.number('topico_id debe ser un número').int().positive(),
        descripcion: z.string().trim().min(1, 'La descripción es obligatoria').max(2000),
        guest_nombre: z.string().trim().max(100).optional(),
        guest_email: z.email('El email no es válido').max(150).optional(),
        guest_telefono: z.string().trim().max(50).optional(),
    }).superRefine((body, contexto) => {
        if (body.cliente_id !== null) {
            return;
        }
        if (!body.guest_nombre) {
            contexto.addIssue({ code: 'custom', path: ['guest_nombre'], message: 'El nombre es obligatorio' });
        }
        if (!body.guest_email) {
            contexto.addIssue({ code: 'custom', path: ['guest_email'], message: 'El email es obligatorio' });
        }
    }),
});

export type CrearConsultaComercialDto = z.infer<typeof crearConsultaComercialSchema>['body'];
