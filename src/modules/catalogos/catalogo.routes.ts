import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import {
    crearPrioridadSchema, editarPrioridadSchema,
    listarTopicosSchema, crearTopicoSchema, editarTopicoSchema,
} from './catalogo.schema.ts';
import {
    listarTopicos,
    listarTopicosComerciales,
    crearTopico,
    editarTopico,
    listarPrioridades,
    crearPrioridad,
    editarPrioridad,
} from './catalogo.controller.ts';
import { autenticado, requierePermiso } from '../../core/middlewares/identidad.ts';

export const topicoRoutes = Router();
export const prioridadRoutes = Router();

// sin sesion: el formulario de invitado necesita esta lista
topicoRoutes.get('/comerciales', asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Tópicos comerciales activos, publicos'
    // #swagger.responses[200] = { description: 'Lista de tópicos' }
    return listarTopicosComerciales(req, res);
}));

// catalogos: para leerlos alcanza con la sesion, para cambiarlos hace falta permiso
topicoRoutes.get('/', autenticado, validateRequest(listarTopicosSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los tópicos con su prioridad y especialidad, ordenados por nombre'
    // #swagger.parameters['activo'] = { in: 'query', type: 'boolean', description: 'true o false. Sin este filtro vienen todos' }
    // #swagger.parameters['tipo'] = { in: 'query', type: 'string', enum: ['tecnica', 'comercial'], description: 'Comercial = sin especialidad' }
    // #swagger.responses[200] = { description: 'Lista de tópicos' }
    // #swagger.responses[400] = { description: 'Filtro inválido' }
    return listarTopicos(req, res);
}));

topicoRoutes.post(
    '/',
    requierePermiso('GESTIONAR_CATALOGOS'),
    validateRequest(crearTopicoSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Catálogos']
        // #swagger.summary = 'Crea un tópico. especialidad_id null = comercial'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: {
                    nombre: { type: 'string', example: 'Mantenimiento preventivo' },
                    descripcion: { type: 'string', example: 'revisiones programadas' },
                    prioridad_id: { type: 'integer', example: 2 },
                    especialidad_id: { type: 'integer', nullable: true, example: 1 }
                }
            } } }
        } */
        // #swagger.responses[201] = { description: 'Tópico creado' }
        // #swagger.responses[400] = { description: 'Datos inválidos o la prioridad no existe' }
        // #swagger.responses[409] = { description: 'Ya existe un tópico con ese nombre' }
        return crearTopico(req, res);
    }),
);

topicoRoutes.put(
    '/:topico_id',
    requierePermiso('GESTIONAR_CATALOGOS'),
    validateRequest(editarTopicoSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Catálogos']
        // #swagger.summary = 'Edita un tópico completo, incluido activo'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: {
                    nombre: { type: 'string', example: 'Mantenimiento preventivo' },
                    descripcion: { type: 'string', nullable: true, example: 'revisiones programadas' },
                    prioridad_id: { type: 'integer', example: 2 },
                    especialidad_id: { type: 'integer', nullable: true, example: 1 },
                    activo: { type: 'boolean', example: true }
                }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Tópico actualizado' }
        // #swagger.responses[400] = { description: 'Datos inválidos o la prioridad no existe' }
        // #swagger.responses[404] = { description: 'No existe ese tópico' }
        // #swagger.responses[409] = { description: 'Ya existe un tópico con ese nombre' }
        return editarTopico(req, res);
    }),
);

prioridadRoutes.get('/', autenticado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista las prioridades, ordenadas por id'
    // #swagger.responses[200] = { description: 'Lista de prioridades' }
    return listarPrioridades(req, res);
}));

prioridadRoutes.post(
    '/',
    requierePermiso('GESTIONAR_PRIORIDADES'),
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
    requierePermiso('GESTIONAR_PRIORIDADES'),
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