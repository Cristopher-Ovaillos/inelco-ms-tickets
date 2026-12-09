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
    if (tiene(identidad, 'VER_CONSULTAS', 'ATENDER_COMERCIAL', 'VER_TODAS_CONSULTAS')) {
        next();
        return;
    }
    throw sinPermiso();
};

// solo responde si o no, sin buscar nada, para poder usarla tambien desde soluciones
export const puedeVer = (identidad: Identidad, consulta: repository.ConsultaListaRow): boolean => {
    if (identidad.tipo === 'cliente') {
        return consulta.cliente_id === identidad.clienteId;
    }
    if (tiene(identidad, 'VER_TODAS_CONSULTAS')) {
        return true;
    }
    if (consulta.empleado_id !== null) {
        return consulta.empleado_id === identidad.empleadoId;
    }
    // nadie la tomo: la ve quien podria tomarla.
    // una comercial la toma quien atiende comercial, una tecnica quien domina la especialidad del topico
    if (consulta.tipo === 'comercial') {
        return tiene(identidad, 'ATENDER_COMERCIAL');
    }
    if (consulta.especialidad_id === null) {
        return false;
    }
    return tiene(identidad, 'VER_CONSULTAS') && identidad.especialidades.includes(consulta.especialidad_id);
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
    // tomar una que no esta en su cola seria la forma de saltearse el filtro: para esa persona no existe
    if (!puedeVer(identidad, consulta)) {
        throw new AppError('Consulta no encontrada', 404, true);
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

// una comercial la manda un invitado (sin identidad) o un cliente. el cliente_id sale de la sesion,
// nunca del cuerpo, y con sesion no valen los datos de invitado
export const invitadoOCliente = (req: Request, _res: Response, next: NextFunction): void => {
    if (req.identidad && req.identidad.tipo !== 'cliente') {
        throw sinPermiso();
    }
    if (req.body) {
        req.body.cliente_id = null;
        if (req.identidad) {
            req.body.cliente_id = req.identidad.clienteId;
            delete req.body.guest_nombre;
            delete req.body.guest_email;
            delete req.body.guest_telefono;
        }
    }
    next();
};
