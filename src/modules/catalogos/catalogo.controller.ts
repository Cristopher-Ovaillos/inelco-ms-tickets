import { type Request, type Response } from "express";

import { sendSuccess } from "../../core/utils/responseHandler.ts";

import * as service from './catalogo.service.ts';

export const listarTopicos = async (_req: Request, res: Response) =>{
    const topicos = await service.listarTopicos();
    sendSuccess(res, topicos);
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