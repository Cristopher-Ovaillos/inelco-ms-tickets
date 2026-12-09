import { config } from '../../config/index.ts';
import { logger } from '../../loaders/logger.ts';

// el diseño avisa a chat con un evento. mientras no haya cola de mensajes se lo llama directo.
// si chat no responde, la consulta queda igual: solo falta la sala
const avisarAChat = async (ruta: string, datos: object): Promise<{ codigo_invitado?: string } | null> => {
    try {
        const respuesta = await fetch(config.servicios.chat + '/api' + ruta, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos),
            signal: AbortSignal.timeout(3000),
        });
        if (!respuesta.ok) {
            throw new Error(`chat respondio ${respuesta.status}`);
        }
        const cuerpo = (await respuesta.json()) as { data: { codigo_invitado?: string } };
        return cuerpo.data;
    } catch (error) {
        logger.warn({ err: error }, 'no se pudo avisar a chat, se sigue sin eso');
        return null;
    }
};

// usuario_id null = invitado
export const abrirSala = (consultaId: number, usuarioId: string | null, mensajeInicial: string) => {
    return avisarAChat('/chats', { consulta_id: consultaId, usuario_id: usuarioId, mensaje_inicial: mensajeInicial });
};

export const sumarTecnico = (consultaId: number, usuarioId: string) => {
    return avisarAChat('/chats/internos/participantes', { consulta_id: consultaId, usuario_id: usuarioId });
};
