import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import {
    crearConsultaTecnicaSchema, listarConsultasSchema, consultaIdSchema,
    asignarEmpleadoSchema, cambiarEstadoSchema, cambiarPrioridadSchema, cerrarConsultaSchema, calificarConsultaSchema,
    marcarFrecuenteSchema,
} from './consulta.schema.ts';
import {
    crearTecnica, listar, detalle, listarSoluciones, asignarEmpleado, cambiarEstado, cambiarPrioridad,
    solicitarTecnico, reabrir, cerrar, calificar, listarReasignaciones, marcarFrecuente,
} from './consulta.controller.ts';
import { crearSolucionSchema } from '../soluciones/solucion.schema.ts';
import { crear as crearSolucion } from '../soluciones/solucion.controller.ts';
import { metricasSchema, resueltasSchema, calificacionesSchema } from '../reportes/reporte.schema.ts';
import { metricas, resueltas, calificaciones } from '../reportes/reporte.controller.ts';

const router = Router();

router.post('/tecnicas', validateRequest(crearConsultaTecnicaSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Crea una consulta técnica y guarda el clima del lugar como foto del sistema'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                cliente_id: { type: 'string', example: 'id de un cliente de users' },
                topico_id: { type: 'integer', example: 1 },
                prioridad_id: { type: 'integer', example: 3 },
                descripcion: { type: 'string', example: 'La central de incendio marca falla de lazo' },
                sistema_externo_id: { type: 'string', example: 'CENTRAL-0042' },
                ubicacion: { type: 'object', properties: {
                    latitud: { type: 'number', example: -32.95 },
                    longitud: { type: 'number', example: -60.64 } } }
            }
        } } }
    } */
    // #swagger.responses[201] = { description: 'Consulta creada' }
    // #swagger.responses[400] = { description: 'Datos inválidos o tópico/prioridad inexistente' }
    return crearTecnica(req, res);
}));

router.get('/', validateRequest(listarConsultasSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Lista consultas paginadas con filtros (sin login todavia: sin filtro por usuario)'
    // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
    // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
    // #swagger.parameters['estado'] = { in: 'query', type: 'string', description: 'Uno o varios separados por coma: abierta,en_progreso,cerrada' }
    // #swagger.parameters['tipo'] = { in: 'query', type: 'string', enum: ['tecnica', 'comercial'] }
    // #swagger.parameters['prioridad_id'] = { in: 'query', type: 'integer' }
    // #swagger.parameters['topico_id'] = { in: 'query', type: 'integer' }
    // #swagger.parameters['cliente_id'] = { in: 'query', type: 'string', description: 'UUID' }
    // #swagger.parameters['empleado_id'] = { in: 'query', type: 'string', description: 'UUID, o null para las sin asignar' }
    // #swagger.parameters['search'] = { in: 'query', type: 'string', description: 'Texto en la descripción' }
    // #swagger.parameters['orden'] = { in: 'query', type: 'string', enum: ['-fecha_creacion', 'fecha_creacion', '-prioridad_id', '-fecha_cierre'] }
    // #swagger.responses[200] = { description: 'Lista paginada de consultas' }
    // #swagger.responses[400] = { description: 'Filtro inválido (estado, orden, uuid)' }
    return listar(req, res);
}));

router.get(
    '/metricas',
    validateRequest(metricasSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Metricas de consultas entre dos fechas'
        // #swagger.parameters['fecha_inicio'] = { in: 'query', type: 'string', required: true, description: 'YYYY-MM-DD' }
        // #swagger.parameters['fecha_fin'] = { in: 'query', type: 'string', required: true, description: 'YYYY-MM-DD' }
        // #swagger.responses[200] = { description: 'Metricas del rango' }
        // #swagger.responses[400] = { description: 'Fechas inválidas o fecha_inicio posterior a fecha_fin' }
        return metricas(req, res);
    }),
);

router.get(
    '/resueltas',
    validateRequest(resueltasSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Busca consultas cerradas con una solucion aplicada o verificada'
        // #swagger.parameters['q'] = { in: 'query', type: 'string', required: true, description: 'Texto a buscar, minimo 2 caracteres' }
        // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
        // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
        // #swagger.parameters['topico_id'] = { in: 'query', type: 'integer' }
        // #swagger.parameters['especialidad_id'] = { in: 'query', type: 'integer' }
        // #swagger.parameters['tipo_solucion'] = { in: 'query', type: 'string', enum: ['temporal', 'definitiva', 'parche'] }
        // #swagger.responses[200] = { description: 'Lista paginada, una fila por consulta' }
        // #swagger.responses[400] = { description: 'q falta o es muy corta' }
        return resueltas(req, res);
    }),
);

router.get(
    '/calificaciones',
    validateRequest(calificacionesSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Calificaciones de las consultas cerradas de un empleado'
        // #swagger.parameters['empleado_id'] = { in: 'query', type: 'string', description: 'UUID del empleado', required: true }
        // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
        // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
        // #swagger.responses[200] = { description: 'Promedio, totales y lista paginada de calificaciones' }
        return calificaciones(req, res);
    }),
);

// va despues de las rutas fijas (/tecnicas, /metricas, /resueltas, /calificaciones):
// si no, "metricas" se leeria como un consulta_id
router.get('/:consulta_id', validateRequest(consultaIdSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Detalle de una consulta con su foto del sistema y sus soluciones'
    // #swagger.responses[200] = { description: 'Detalle de la consulta' }
    // #swagger.responses[404] = { description: 'No existe' }
    return detalle(req, res);
}));

router.get('/:consulta_id/soluciones', validateRequest(consultaIdSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Soluciones']
    // #swagger.summary = 'Soluciones de una consulta, de la mas nueva a la mas vieja'
    // #swagger.responses[200] = { description: 'Lista de soluciones' }
    // #swagger.responses[404] = { description: 'No existe' }
    return listarSoluciones(req, res);
}));

router.post(
    '/:consulta_id/soluciones',
    validateRequest(crearSolucionSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Soluciones']
        // #swagger.summary = 'Un empleado propone una solucion. Nace en estado propuesta'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: {
                    empleado_id: { type: 'string', example: 'UUID del empleado que la propone' },
                    descripcion: { type: 'string', example: 'Reemplazar el módulo de lazo' },
                    origen: { type: 'string', enum: ['tecnico', 'base_conocimiento'] },
                    tipo: { type: 'string', enum: ['temporal', 'definitiva', 'parche'] }
                }
            } } }
        } */
        // #swagger.responses[201] = { description: 'Solución creada' }
        // #swagger.responses[400] = { description: 'Datos inválidos (origen ia no se acepta)' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        // #swagger.responses[409] = { description: 'La consulta está cerrada' }
        return crearSolucion(req, res);
    }),
);

router.get('/:consulta_id/reasignaciones', validateRequest(consultaIdSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Historial de asignaciones de la consulta, de la mas reciente a la mas antigua'
    // #swagger.responses[200] = { description: 'Lista de reasignaciones' }
    // #swagger.responses[404] = { description: 'No existe' }
    return listarReasignaciones(req, res);
}));

router.put('/:consulta_id/asignar-empleado', validateRequest(asignarEmpleadoSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Asigna la consulta a un empleado y deja el historial'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                empleado_id: { type: 'string', example: 'UUID del empleado' },
                motivo: { type: 'string', example: 'Se va de licencia' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta con el empleado asignado' }
    // #swagger.responses[409] = { description: 'Cerrada o ya la tiene ese empleado' }
    return asignarEmpleado(req, res);
}));

router.put('/:consulta_id/cambiar-estado', validateRequest(cambiarEstadoSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Cambia el estado entre abierta y en_progreso'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: { estado: { type: 'string', enum: ['abierta', 'en_progreso'] } }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta actualizada' }
    // #swagger.responses[409] = { description: 'La consulta esta cerrada' }
    return cambiarEstado(req, res);
}));

router.put(
    '/:consulta_id/cambiar-prioridad',
    validateRequest(cambiarPrioridadSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Consultas']
        // #swagger.summary = 'Cambia la prioridad de la consulta'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { prioridad_id: { type: 'integer', example: 3 } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Consulta actualizada' }
        // #swagger.responses[400] = { description: 'La prioridad no existe' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        return cambiarPrioridad(req, res);
    }),
);

router.post('/:consulta_id/solicitar-tecnico', validateRequest(consultaIdSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'El cliente pide un tecnico. Todavia no asigna: la consulta queda en espera'
    // #swagger.responses[200] = { description: 'Consulta (empleado_id sigue en null)' }
    // #swagger.responses[409] = { description: 'Cerrada o ya tiene empleado' }
    return solicitarTecnico(req, res);
}));

router.post('/:consulta_id/reabrir', validateRequest(consultaIdSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Reabre una consulta cerrada (suma una reapertura)'
    // #swagger.responses[200] = { description: 'Consulta abierta de nuevo' }
    // #swagger.responses[409] = { description: 'La consulta no esta cerrada' }
    return reabrir(req, res);
}));

router.post('/:consulta_id/cerrar', validateRequest(cerrarConsultaSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Cierra la consulta, con calificacion y comentario opcionales'
    /* #swagger.requestBody = {
        required: false,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                calificacion_atencion: { type: 'integer', example: 5 },
                comentario_calificacion: { type: 'string', example: 'Muy buena atención' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta cerrada' }
    // #swagger.responses[409] = { description: 'Ya esta cerrada' }
    return cerrar(req, res);
}));

router.post('/:consulta_id/calificar', validateRequest(calificarConsultaSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Califica una consulta ya cerrada'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                calificacion_atencion: { type: 'integer', example: 5 },
                comentario_calificacion: { type: 'string', example: 'Muy buena atención' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta con su calificacion' }
    // #swagger.responses[409] = { description: 'No esta cerrada o ya tiene calificacion' }
    return calificar(req, res);
}));

router.patch(
    '/:consulta_id/marcar-frecuente',
    validateRequest(marcarFrecuenteSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Consultas']
        // #swagger.summary = 'Marca o desmarca una consulta como frecuente'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { es_frecuente: { type: 'boolean', example: true } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Consulta actualizada' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        return marcarFrecuente(req, res);
    }),
);

export default router;
