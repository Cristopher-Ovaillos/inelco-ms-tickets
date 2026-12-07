import { type Request, type Response } from 'express';
import { sendSuccess } from '../../core/utils/responseHandler.ts';
import {
    ESTADOS_CONSULTA,
    ORIGENES_SOLUCION,
    ESTADOS_SOLUCION,
    TIPOS_SOLUCION,
} from './catalogo.enums.ts';

export const listarEstadosConsulta = async (_req: Request, res: Response) => {
    sendSuccess(res, ESTADOS_CONSULTA);
};

export const listarOrigenesSolucion = async (_req: Request, res: Response) => {
    sendSuccess(res, ORIGENES_SOLUCION);
};

export const listarEstadosSolucion = async (_req: Request, res: Response) => {
    sendSuccess(res, ESTADOS_SOLUCION);
};

export const listarTiposSolucion = async (_req: Request, res: Response) => {
    sendSuccess(res, TIPOS_SOLUCION);
};
