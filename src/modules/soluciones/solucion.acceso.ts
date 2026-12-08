import { type Request, type Response, type NextFunction } from 'express';
import { AppError } from '../../core/errors/AppError.ts';
import { identidadDe, tiene } from '../../core/middlewares/identidad.ts';
import { puedeVer } from '../consultas/consulta.acceso.ts';
import * as consultaRepository from '../consultas/consulta.repository.ts';
import * as repository from './solucion.repository.ts';

// cada rol puede marcar algo distinto: el tecnico "aplicada", el cliente "verificada",
// y "fallida" cualquiera de los dos
export const puedeCambiarEstado = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const identidad = identidadDe(req);

    if (identidad.tipo === 'empleado' && !tiene(identidad, 'GESTIONAR_SOLUCIONES')) {
        throw new AppError('No tenés permiso para esta acción', 403, true);
    }

    // una solucion no sabe de que cliente es: eso lo sabe su consulta
    const solucion = await repository.buscarSolucion(Number(req.params.solucion_id));
    if (!solucion) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    const consulta = await consultaRepository.buscarConsultaPorId(solucion.consulta_id);
    if (!consulta || !puedeVer(identidad, consulta)) {
        throw new AppError('Solución no encontrada', 404, true);
    }

    if (identidad.tipo === 'cliente' && req.body.estado === 'aplicada') {
        throw new AppError('Solo un técnico puede marcarla como aplicada', 403, true);
    }
    if (identidad.tipo === 'empleado' && req.body.estado === 'verificada') {
        throw new AppError('Solo el cliente puede verificarla', 403, true);
    }
    next();
};

// el texto de una solucion lo edita solo quien la escribio
export const soloElAutor = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const identidad = identidadDe(req);
    const solucion = await repository.buscarSolucion(Number(req.params.solucion_id));

    if (!solucion || solucion.empleado_id !== identidad.empleadoId) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    next();
};
