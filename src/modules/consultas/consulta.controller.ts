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

// acciones sobre una consulta. el id sale de la URL
const idDeLaUrl = (req: Request): number => {
    return Number(req.params.consulta_id);
};

export const asignarEmpleado = async (req: Request, res: Response) => {
    const consulta = await service.asignarEmpleado(idDeLaUrl(req), req.body);
    sendSuccess(res, consulta);
};

export const cambiarEstado = async (req: Request, res: Response) => {
    const consulta = await service.cambiarEstado(idDeLaUrl(req), req.body.estado);
    sendSuccess(res, consulta);
};

export const cambiarPrioridad = async (req: Request, res: Response) => {
    const consulta = await service.cambiarPrioridad(idDeLaUrl(req), req.body.prioridad_id);
    sendSuccess(res, consulta);
};

export const solicitarTecnico = async (req: Request, res: Response) => {
    const consulta = await service.solicitarTecnico(idDeLaUrl(req));
    sendSuccess(res, consulta);
};

export const reabrir = async (req: Request, res: Response) => {
    const consulta = await service.reabrirConsulta(idDeLaUrl(req));
    sendSuccess(res, consulta);
};

export const cerrar = async (req: Request, res: Response) => {
    const consulta = await service.cerrarConsulta(idDeLaUrl(req), req.body);
    sendSuccess(res, consulta);
};

export const calificar = async (req: Request, res: Response) => {
    const consulta = await service.calificarConsulta(idDeLaUrl(req), req.body);
    sendSuccess(res, consulta);
};

export const marcarFrecuente = async (req: Request, res: Response) => {
    const consulta = await service.marcarFrecuente(idDeLaUrl(req), req.body.es_frecuente);
    sendSuccess(res, consulta);
};

export const listarReasignaciones = async (req: Request, res: Response) => {
    const reasignaciones = await service.listarReasignaciones(idDeLaUrl(req));
    sendSuccess(res, reasignaciones);
};
