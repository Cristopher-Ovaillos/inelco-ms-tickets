import { type Request, type Response, type NextFunction } from 'express';
import { AppError } from '../../core/errors/AppError.ts';
import { identidadDe, tiene, type Identidad } from '../../core/middlewares/identidad.ts';
import * as repository from './consulta.repository.ts';

// quien puede hacer que con una consulta. los guardias se conectan en consulta.routes.ts

const sinPermiso = () => {
    return new AppError('No tenés permiso para esta acción', 403, true);
};

// el cliente entra siempre, despues se mira si la consulta es suya. el empleado necesita permiso
export const puedeEntrarAConsultas = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo === 'cliente') {
        next();
        return;
    }
    if (tiene(identidad, 'VER_CONSULTAS', 'VER_TODAS_CONSULTAS')) {
        next();
        return;
    }
    throw sinPermiso();
};

// solo responde si o no, sin buscar nada, para poder usarla tambien desde soluciones
export const puedeVer = (identidad: Identidad, consulta: { cliente_id: string | null; empleado_id: string | null }): boolean => {
    if (identidad.tipo === 'cliente') {
        return consulta.cliente_id === identidad.clienteId;
    }
    if (tiene(identidad, 'VER_TODAS_CONSULTAS')) {
        return true;
    }
    // las que nadie tomo las ven todos los tecnicos, si no, no podrian tomarlas
    if (consulta.empleado_id === null) {
        return true;
    }
    return consulta.empleado_id === identidad.empleadoId;
};

// /consultas/42 no dice de quien es la 42: hay que buscarla.
// 404 y no 403 para no confirmar que la consulta de otro existe
export const accesoAConsulta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const identidad = identidadDe(req);
    const consulta = await repository.buscarConsultaPorId(Number(req.params.consulta_id));

    if (!consulta || !puedeVer(identidad, consulta)) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    // queda para el guardia siguiente, asi no la busca otra vez
    res.locals.consulta = consulta;
    next();
};

// ver una consulta no alcanza para trabajar en ella: un empleado tiene que ser el asignado.
// va despues de accesoAConsulta, que dejo la consulta en res.locals
export const soloElAsignado = (req: Request, res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo === 'empleado' && res.locals.consulta.empleado_id !== identidad.empleadoId) {
        throw sinPermiso();
    }
    next();
};

// igual que el anterior, pero quien reasigna puede aunque no la tenga asignada
export const asignadoOQuienReasigna = (req: Request, res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (tiene(identidad, 'REASIGNAR_CONSULTAS')) {
        next();
        return;
    }
    soloElAsignado(req, res, next);
};

// quien reasigna asigna a cualquiera. los demas solo pueden tomar para si una consulta libre
export const puedeAsignar = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const identidad = identidadDe(req);
    if (tiene(identidad, 'REASIGNAR_CONSULTAS')) {
        next();
        return;
    }

    const consulta = await repository.buscarConsultaPorId(Number(req.params.consulta_id));
    const estaLibre = consulta !== null && consulta.empleado_id === null;
    const laTomaParaSi = req.body.empleado_id === identidad.empleadoId;

    if (!estaLibre || !laTomaParaSi) {
        throw sinPermiso();
    }
    next();
};

// /calificaciones?empleado_id=... : cada tecnico ve las suyas, VER_METRICAS ve las de cualquiera
export const calificacionesPropiasOPermiso = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo === 'empleado') {
        if (req.query.empleado_id === identidad.empleadoId || tiene(identidad, 'VER_METRICAS')) {
            next();
            return;
        }
    }
    throw sinPermiso();
};

// el cliente de una consulta nueva sale de la sesion y no del cuerpo, para que nadie la cree a nombre de otro.
// va antes de validar para que se valide el dato ya reemplazado
export const ponerClienteDeLaSesion = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (req.body) {
        req.body.cliente_id = identidad.clienteId;
    }
    next();
};

// lo mismo con el autor de una solucion
export const ponerEmpleadoDeLaSesion = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (req.body) {
        req.body.empleado_id = identidad.empleadoId;
    }
    next();
};

// cierran el cliente y el tecnico, pero la calificacion es opinion del cliente
export const calificaSoloElCliente = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo !== 'cliente' && req.body) {
        delete req.body.calificacion_atencion;
        delete req.body.comentario_calificacion;
    }
    next();
};
