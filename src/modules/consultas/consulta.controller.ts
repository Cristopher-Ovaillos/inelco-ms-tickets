import { type Request, type Response } from 'express';
import { sendSuccess, sendPaginated } from '../../core/utils/responseHandler.ts';
import { type ListarConsultasQuery } from './consulta.schema.ts';
import * as service from './consulta.service.ts';
import { type Cola } from './consulta.repository.ts';
import { identidadDe, tiene } from '../../core/middlewares/identidad.ts';

export const crearTecnica = async (req: Request, res: Response) => {
    const consulta = await service.crearConsultaTecnica(req.body, identidadDe(req).usuarioId);
    sendSuccess(res, consulta, 201, 'Consulta técnica creada');
};

export const crearComercial = async (req: Request, res: Response) => {
    // un invitado no tiene identidad: la sala queda sin usuario
    let usuarioId: string | null = null;
    if (req.identidad) {
        usuarioId = req.identidad.usuarioId;
    }
    const consulta = await service.crearConsultaComercial(req.body, usuarioId);
    sendSuccess(res, consulta, 201, 'Consulta comercial creada');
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
    // en el listado no hay una consulta para revisar sino muchas: se pisa el filtro antes de buscar,
    // asi nadie trae las de otro cambiando la direccion
    const identidad = identidadDe(req);
    if (identidad.tipo === 'cliente') {
        query.cliente_id = identidad.clienteId as string;
    }
    let cola: Cola | null = null;
    if (identidad.tipo === 'empleado' && !tiene(identidad, 'VER_TODAS_CONSULTAS')) {
        // el texto 'null' pide las que nadie tomo: de esas ve solo las que podria tomar (ver puedeVer)
        if (query.empleado_id === 'null') {
            cola = {
                comerciales: tiene(identidad, 'ATENDER_COMERCIAL'),
                tecnicas: tiene(identidad, 'VER_CONSULTAS'),
                especialidades: identidad.especialidades,
            };
        } else {
            query.empleado_id = identidad.empleadoId as string;
        }
    }
    const resultado = await service.listarConsultas(query, cola);
    sendPaginated(res, resultado.data, resultado.page, resultado.limit, resultado.total);
};

// acciones sobre una consulta. el id sale de la URL
const idDeLaUrl = (req: Request): number => {
    return Number(req.params.consulta_id);
};

export const asignarEmpleado = async (req: Request, res: Response) => {
    const consulta = await service.asignarEmpleado(idDeLaUrl(req), req.body, identidadDe(req));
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

export const derivarAVentas = async (req: Request, res: Response) => {
    const consulta = await service.derivarAVentas(idDeLaUrl(req));
    sendSuccess(res, consulta);
};
