import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import {
    crearConsultaTecnicaSchema, listarConsultasSchema, consultaIdSchema,
} from './consulta.schema.ts';
import {
    crearTecnica, listar, detalle, listarSoluciones,
} from './consulta.controller.ts';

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

// va despues de las rutas fijas (/tecnicas): si no, "tecnicas" se leeria como un consulta_id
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

export default router;
