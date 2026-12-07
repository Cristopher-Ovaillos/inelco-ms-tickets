import { type Request, type Response } from 'express';
import { sendSuccess, sendPaginated } from '../../core/utils/responseHandler.ts';
import { type ListarSolucionesQuery } from './solucion.schema.ts';
import * as service from './solucion.service.ts';

export const crear = async (req: Request, res: Response) => {
    const solucion = await service.crearSolucion(Number(req.params.consulta_id), req.body);
    sendSuccess(res, solucion, 201, 'Solución creada');
};

export const listar = async (req: Request, res: Response) => {
    // validateRequest ya valido y convirtio req.query; express no lo sabe, por eso se indica el tipo
    const resultado = await service.listarSoluciones(req.query as unknown as ListarSolucionesQuery);
    sendPaginated(res, resultado.data, resultado.page, resultado.limit, resultado.total);
};

export const editar = async (req: Request, res: Response) => {
    const solucion = await service.editarSolucion(Number(req.params.solucion_id), req.body);
    sendSuccess(res, solucion);
};

export const cambiarEstado = async (req: Request, res: Response) => {
    const solucion = await service.cambiarEstadoSolucion(Number(req.params.solucion_id), req.body.estado);
    sendSuccess(res, solucion);
};

export const hacerPublica = async (req: Request, res: Response) => {
    const solucion = await service.hacerPublica(Number(req.params.solucion_id), req.body.es_publica);
    sendSuccess(res, solucion);
};
