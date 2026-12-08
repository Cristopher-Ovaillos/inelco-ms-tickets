import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import {
    listarSolucionesSchema, editarSolucionSchema, cambiarEstadoSolucionSchema, hacerPublicaSchema,
} from './solucion.schema.ts';
import { listar, editar, cambiarEstado, hacerPublica } from './solucion.controller.ts';
import { autenticado, requierePermiso } from '../../core/middlewares/identidad.ts';
import { puedeCambiarEstado, soloElAutor } from './solucion.acceso.ts';

const router = Router();

router.get(
    '/',
    requierePermiso('APROBAR_SOLUCION'),
    validateRequest(listarSolucionesSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Soluciones']
        // #swagger.summary = 'Lista las soluciones con filtros. Por aprobar: estado=verificada y es_publica=false'
        // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
        // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
        // #swagger.parameters['estado'] = { in: 'query', type: 'string', enum: ['propuesta', 'aplicada', 'verificada', 'fallida'] }
        // #swagger.parameters['es_publica'] = { in: 'query', type: 'boolean' }
        // #swagger.responses[200] = { description: 'Lista paginada de soluciones' }
        return listar(req, res);
    }),
);

router.put('/:solucion_id', requierePermiso('GESTIONAR_SOLUCIONES'), validateRequest(editarSolucionSchema), soloElAutor, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Soluciones']
    // #swagger.summary = 'El empleado autor edita descripcion y tipo mientras la solucion esta en propuesta'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                descripcion: { type: 'string', example: 'Reemplazar el módulo de lazo' },
                tipo: { type: 'string', enum: ['temporal', 'definitiva', 'parche'] }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Solución actualizada' }
    // #swagger.responses[404] = { description: 'No existe o no la puede ver' }
    // #swagger.responses[409] = { description: 'Ya no está en propuesta' }
    return editar(req, res);
}));

router.patch('/:solucion_id/estado', autenticado, validateRequest(cambiarEstadoSolucionSchema), puedeCambiarEstado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Soluciones']
    // #swagger.summary = 'Cambia el estado: aplicada la marca un empleado, verificada el cliente, fallida cualquiera de los dos'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: { estado: { type: 'string', enum: ['aplicada', 'verificada', 'fallida'] } }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Solución actualizada' }
    // #swagger.responses[404] = { description: 'No existe o no la puede ver' }
    // #swagger.responses[409] = { description: 'Transición inválida desde el estado actual' }
    return cambiarEstado(req, res);
}));

// publicar no exige ser el autor: la idea es que otra persona la revise
router.patch(
    '/:solucion_id/hacer-publica',
    requierePermiso('APROBAR_SOLUCION'),
    validateRequest(hacerPublicaSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Soluciones']
        // #swagger.summary = 'Publica o despublica una solucion verificada'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { es_publica: { type: 'boolean', example: true } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Solución actualizada' }
        // #swagger.responses[404] = { description: 'No existe esa solución' }
        // #swagger.responses[409] = { description: 'La solución no está verificada' }
        return hacerPublica(req, res);
    }),
);

export default router;
