import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { listarTopicos, listarPrioridades } from './catalogo.controller.ts';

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