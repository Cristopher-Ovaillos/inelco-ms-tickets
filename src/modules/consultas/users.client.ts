import { config } from '../../config/index.ts';
import { logger } from '../../loaders/logger.ts';
import { type Identidad } from '../../core/middlewares/identidad.ts';

interface NombreEmpleado {
    id: string;
    usuario_id: string;
}

// aca solo se conoce el empleado_id y la sala se maneja por usuario_id, que lo sabe users.
// se reenvia quien hace el pedido porque users pide sesion. si falla devuelve null
export const buscarUsuarioDeEmpleado = async (empleadoId: string, identidad: Identidad): Promise<string | null> => {
    try {
        const respuesta = await fetch(config.servicios.users + '/api/empleados/nombres', {
            headers: { 'x-usuario-id': identidad.usuarioId, 'x-tipo-usuario': identidad.tipo },
            signal: AbortSignal.timeout(3000),
        });
        if (!respuesta.ok) {
            throw new Error(`users respondio ${respuesta.status}`);
        }
        const cuerpo = (await respuesta.json()) as { data: NombreEmpleado[] };
        const empleado = cuerpo.data.find((e) => e.id === empleadoId);
        if (!empleado) {
            return null;
        }
        return empleado.usuario_id;
    } catch (error) {
        logger.warn({ err: error }, 'no se pudo consultar users');
        return null;
    }
};
