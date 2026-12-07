import { type Request, type Response } from 'express';
import { sendSuccess, sendPaginated } from '../../core/utils/responseHandler.ts';
import { type ListarConsultasQuery } from './consulta.schema.ts';
import * as service from './consulta.service.ts';

export const crearTecnica = async (req: Request, res: Response) => {
    const consulta = await service.crearConsultaTecnica(req.body);
    sendSuccess(res, consulta, 201, 'Consulta técnica creada');
};

export const detalle = async (req: Request, res: Response) => {
    const consulta = await service.obtenerConsulta(Number(req.params.consulta_id));
    sendSuccess(res, consulta);
};

export const listarSoluciones = async (req: Request, res: Response) => {
    const soluciones = await service.listarSolucionesDeConsulta(Number(req.params.consulta_id));
    sendSuccess(res, soluciones);
};

export const listar = async (req: Request, res: Response) => {
    // validateRequest ya valido y convirtio req.query; express no lo sabe, por eso se indica el tipo
    const query = req.query as unknown as ListarConsultasQuery;
    const resultado = await service.listarConsultas(query);
    sendPaginated(res, resultado.data, resultado.page, resultado.limit, resultado.total);
};
