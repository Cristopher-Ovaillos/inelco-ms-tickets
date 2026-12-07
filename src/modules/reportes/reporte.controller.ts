import { type Request, type Response } from 'express';
import { sendSuccess, sendPaginated } from '../../core/utils/responseHandler.ts';
import { type MetricasQuery, type ResueltasQuery, type CalificacionesQuery } from './reporte.schema.ts';
import * as service from './reporte.service.ts';

// validateRequest ya valido y convirtio req.query; express no lo sabe, por eso se indica el tipo

export const metricas = async (req: Request, res: Response) => {
    const resultado = await service.obtenerMetricas(req.query as unknown as MetricasQuery);
    sendSuccess(res, resultado);
};

export const resueltas = async (req: Request, res: Response) => {
    const resultado = await service.buscarResueltas(req.query as unknown as ResueltasQuery);
    sendPaginated(res, resultado.data, resultado.page, resultado.limit, resultado.total);
};

export const calificaciones = async (req: Request, res: Response) => {
    const resultado = await service.listarCalificaciones(req.query as unknown as CalificacionesQuery);
    sendPaginated(res, resultado.data, resultado.page, resultado.limit, resultado.total);
};
