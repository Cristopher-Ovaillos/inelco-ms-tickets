import { type Request, type Response } from "express";

import { sendSuccess } from "../../core/utils/responseHandler.ts";

import { type ListarTopicosQuery } from './catalogo.schema.ts';
import * as service from './catalogo.service.ts';

export const listarTopicos = async (req: Request, res: Response) =>{
    // validateRequest ya valido y convirtio req.query; express no lo sabe, por eso se indica el tipo
    const topicos = await service.listarTopicos(req.query as unknown as ListarTopicosQuery);
    sendSuccess(res, topicos);
};

export const crearTopico = async (req: Request, res: Response) => {
    const topico = await service.crearTopico(req.body);
    sendSuccess(res, topico, 201, 'Tópico creado');
};

export const editarTopico = async (req: Request, res: Response) => {
    const topico = await service.editarTopico(Number(req.params.topico_id), req.body);
    sendSuccess(res, topico);
};

export const listarPrioridades = async (_req: Request, res: Response) => {
    const prioridades = await service.listarPrioridades();
    sendSuccess(res, prioridades);
};

export const crearPrioridad = async (req: Request, res: Response) => {
    const prioridad = await service.crearPrioridad(req.body.nombre);
    sendSuccess(res, prioridad, 201, 'Prioridad creada');
};

export const editarPrioridad = async (req: Request, res: Response) => {
    const id = Number(req.params.prioridad_id);
    const prioridad = await service.editarPrioridad(id, req.body.nombre);
    sendSuccess(res, prioridad);
};

export const listarTopicosComerciales = async (_req: Request, res: Response) => {
    const topicos = await service.listarTopicos({ activo: true, tipo: 'comercial' });
    sendSuccess(res, topicos);
};
