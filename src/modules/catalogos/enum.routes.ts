import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import {
    listarEstadosConsulta,
    listarOrigenesSolucion,
    listarEstadosSolucion,
    listarTiposSolucion,
} from './enum.controller.ts';
import { autenticado } from '../../core/middlewares/identidad.ts';

// cada ruta lleva su camino completo y el router se monta en la raiz (ver src/routes.ts)
const router = Router();

router.get('/estados-consulta', autenticado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los estados posibles de una consulta'
    // #swagger.responses[200] = { description: 'abierta, en_progreso, cerrada' }
    return listarEstadosConsulta(req, res);
}));

router.get('/origenes-solucion', autenticado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los orígenes posibles de una solución'
    // #swagger.responses[200] = { description: 'ia, tecnico, base_conocimiento' }
    return listarOrigenesSolucion(req, res);
}));

router.get('/estados-solucion', autenticado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los estados posibles de una solución'
    // #swagger.responses[200] = { description: 'propuesta, aplicada, verificada, fallida' }
    return listarEstadosSolucion(req, res);
}));

router.get('/tipos-solucion', autenticado, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Catálogos']
    // #swagger.summary = 'Lista los tipos posibles de una solución'
    // #swagger.responses[200] = { description: 'temporal, definitiva, parche' }
    return listarTiposSolucion(req, res);
}));

export default router;
