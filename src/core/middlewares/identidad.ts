import { type Request, type Response, type NextFunction } from 'express';
import { AppError } from '../errors/AppError.ts';

// quien hace el pedido. el gateway lo manda en cabeceras X-* (ver resolverIdentidad.ts en el gateway)
export interface Identidad {
    usuarioId: string;
    tipo: 'cliente' | 'empleado';
    clienteId: string | null;
    empleadoId: string | null;
    permisos: string[];
    especialidades: number[];
}

// solo es para TypeScript, no ejecuta nada: agrega el campo identidad al tipo Request de express.
// sin esto, escribir req.identidad no pasa la comprobacion de tipos
declare global {
    namespace Express {
        interface Request {
            identidad?: Identidad;
        }
    }
}

// deshace el join(',') que hace el gateway en resolverIdentidad.ts
// ej: 'VER_METRICAS,VER_CONSULTAS' vuelve a ser ['VER_METRICAS', 'VER_CONSULTAS']
const lista = (valor: string | undefined): string[] => {
    // sin permisos el join da '', y ''.split(',') devolveria [''] en vez de una lista vacia
    if (!valor) {
        return [];
    }
    return valor.split(',');
};

// corre en todas las rutas (router.use en routes.ts). arma req.identidad y nunca corta la peticion:
// cortar es trabajo de los guardias de abajo
export const leerIdentidad = (req: Request, _res: Response, next: NextFunction): void => {
    const usuarioId = req.header('x-usuario-id');
    const tipo = req.header('x-tipo-usuario');

    if (usuarioId && (tipo === 'cliente' || tipo === 'empleado')) {
        req.identidad = {
            usuarioId: usuarioId,
            tipo: tipo,
            // un empleado no trae x-cliente-id y un cliente no trae x-empleado-id
            clienteId: req.header('x-cliente-id') || null,
            empleadoId: req.header('x-empleado-id') || null,
            permisos: lista(req.header('x-permisos')),
            // las cabeceras son texto: los ids vuelven a ser numeros
            especialidades: lista(req.header('x-especialidades')).map(Number),
        };
    }
    next();
};

// devuelve lo que armo leerIdentidad, o corta con 401 si no hay
export const identidadDe = (req: Request): Identidad => {
    if (!req.identidad) {
        throw new AppError('Se requiere iniciar sesión', 401, true);
    }
    return req.identidad;
};

// verdadero si tiene al menos uno de los permisos pedidos. con ...codigos se le pueden pasar varios
export const tiene = (identidad: Identidad, ...codigos: string[]): boolean => {
    for (const codigo of codigos) {
        if (identidad.permisos.includes(codigo)) {
            return true;
        }
    }
    return false;
};

// guardia: alcanza con tener sesion
export const autenticado = (req: Request, _res: Response, next: NextFunction): void => {
    identidadDe(req);
    next();
};

// fabrica un guardia: requierePermiso('GESTIONAR_CLIENTES') devuelve el middleware que va en la ruta.
// sin sesion responde 401, con sesion pero sin el permiso 403
export const requierePermiso = (...codigos: string[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const identidad = identidadDe(req);
        if (!tiene(identidad, ...codigos)) {
            throw new AppError('No tenés permiso para esta acción', 403, true);
        }
        next();
    };
};

// guardia: solo clientes
export const soloCliente = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo !== 'cliente') {
        throw new AppError('Esta acción es solo para clientes', 403, true);
    }
    next();
};

// guardia: solo empleados
export const soloEmpleado = (req: Request, _res: Response, next: NextFunction): void => {
    const identidad = identidadDe(req);
    if (identidad.tipo !== 'empleado') {
        throw new AppError('Esta acción es solo para empleados', 403, true);
    }
    next();
};
