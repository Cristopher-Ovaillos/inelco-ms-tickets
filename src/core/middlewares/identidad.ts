import { type Request, type Response, type NextFunction } from 'express';
import { AppError } from '../errors/AppError.ts';

// quien hace el pedido, tal como lo dejo el gateway en las cabeceras X-*
export interface Identidad {
    usuarioId: string;
    tipo: 'cliente' | 'empleado';
    clienteId: string | null;
    empleadoId: string | null;
    permisos: string[];
    especialidades: number[];
}

declare global {
    namespace Express {
        interface Request {
            identidad?: Identidad;
        }
    }
}

// las listas viajan en una sola cabecera separadas por coma. una cabecera vacia es una lista vacia
const lista = (valor: string | undefined): string[] => {
    if (!valor) {
        return [];
    }
    return valor.split(',').map((x) => x.trim()).filter((x) => x !== '');
};

// arma req.identidad con las cabeceras. sin X-Usuario-Id no hay identidad: no corta nada,
// el corte lo hacen los guardias de cada ruta
export const leerIdentidad = (req: Request, _res: Response, next: NextFunction): void => {
    const usuarioId = req.header('x-usuario-id');
    const tipo = req.header('x-tipo-usuario');

    if (usuarioId && (tipo === 'cliente' || tipo === 'empleado')) {
        req.identidad = {
            usuarioId: usuarioId,
            tipo: tipo,
            clienteId: req.header('x-cliente-id') || null,
            empleadoId: req.header('x-empleado-id') || null,
            permisos: lista(req.header('x-permisos')),
            especialidades: lista(req.header('x-especialidades')).map(Number),
        };
    }
    next();
};

// la identidad de quien pide, o 401 si no hay. la usa el controller para pasarsela al service
export const identidadDe = (req: Request): Identidad => {
    if (!req.identidad) {
        throw new AppError('Se requiere iniciar sesión', 401, true);
    }
    return req.identidad;
};

// verdadero si la persona tiene al menos uno de esos permisos
export const tiene = (identidad: Identidad, ...codigos: string[]): boolean => {
    return codigos.some((codigo) => identidad.permisos.includes(codigo));
};

// guardia: alcanza con tener sesion
export const autenticado = (req: Request, _res: Response, next: NextFunction): void => {
    identidadDe(req);
    next();
};

// guardia: sesion y al menos uno de los permisos. sin sesion 401, con sesion pero sin permiso 403
export const requierePermiso = (...codigos: string[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const identidad = identidadDe(req);
        if (!tiene(identidad, ...codigos)) {
            throw new AppError('No tenés permiso para esta acción', 403, true);
        }
        next();
    };
};

export const soloCliente = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo !== 'cliente') {
        throw new AppError('Esta acción es solo para clientes', 403, true);
    }
    next();
};

export const soloEmpleado = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo !== 'empleado') {
        throw new AppError('Esta acción es solo para empleados', 403, true);
    }
    next();
};
