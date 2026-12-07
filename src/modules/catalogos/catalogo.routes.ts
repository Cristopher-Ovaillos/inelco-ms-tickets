import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import { crearPrioridadSchema, editarPrioridadSchema } from './catalogo.schema.ts';
import {
    listarTopicos,
    listarPrioridades,
    crearPrioridad,
    editarPrioridad,
} from './catalogo.controller.ts';

export const topicoRoutes = Router();
export const prioridadRoutes = Router();

topicoRoutes.get('/', asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los tópicos activos, ordenados por nombre'
    // #swagger.responses[200] = { description: 'Lista de tópicos' }
    return listarTopicos(req, res);
}));

prioridadRoutes.get('/', asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista las prioridades, ordenadas por id'
    // #swagger.responses[200] = { description: 'Lista de prioridades' }
    return listarPrioridades(req, res);
}));

prioridadRoutes.post(
    '/',
    validateRequest(crearPrioridadSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Catálogos']
        // #swagger.summary = 'Crea una prioridad'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { nombre: { type: 'string', example: 'Crítica' } }
            } } }
        } */
        // #swagger.responses[201] = { description: 'Prioridad creada' }
        // #swagger.responses[409] = { description: 'Ya existe una prioridad con ese nombre' }
        return crearPrioridad(req, res);
    }),
);

prioridadRoutes.put(
    '/:prioridad_id',
    validateRequest(editarPrioridadSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Catálogos']
        // #swagger.summary = 'Cambia el nombre de una prioridad'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { nombre: { type: 'string', example: 'Crítica' } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Prioridad actualizada' }
        // #swagger.responses[404] = { description: 'No existe esa prioridad' }
        // #swagger.responses[409] = { description: 'Ya existe una prioridad con ese nombre' }
        return editarPrioridad(req, res);
    }),
);