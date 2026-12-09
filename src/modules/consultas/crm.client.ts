import { config } from '../../config/index.ts';
import { logger } from '../../loaders/logger.ts';
import { AppError } from '../../core/errors/AppError.ts';

export interface Oportunidad {
    consulta_id: number;
    cliente_id: string | null;
    nombre: string | null;
    email: string | null;
    telefono: string | null;
    descripcion: string;
}

// ventas se sigue en otro sistema (CRM). con CRM_API_URL vacia todavia no hay ninguno conectado.
// devuelve si el CRM la recibio
export const enviarAlCrm = async (oportunidad: Oportunidad): Promise<boolean> => {
    if (!config.crm.url) {
        logger.warn({ consulta_id: oportunidad.consulta_id }, 'no hay CRM conectado: la consulta queda marcada y abierta');
        return false;
    }

    try {
        const respuesta = await fetch(config.crm.url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(oportunidad),
            signal: AbortSignal.timeout(3000),
        });
        if (!respuesta.ok) {
            throw new Error(`el CRM respondio ${respuesta.status}`);
        }
    } catch (error) {
        logger.warn({ err: error }, 'el CRM no respondio');
        throw new AppError('El sistema de ventas no respondió: la consulta no se derivó', 502, true);
    }
    return true;
};
