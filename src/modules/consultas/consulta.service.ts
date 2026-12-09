import { AppError } from '../../core/errors/AppError.ts';
import {
    type CrearConsultaTecnicaDto,
    type CrearConsultaComercialDto,
    type ListarConsultasQuery,
    type AsignarEmpleadoBody,
    type CerrarConsultaBody,
    type CalificarConsultaBody,
} from './consulta.schema.ts';
import * as repository from './consulta.repository.ts';
import { obtenerClima } from './clima.client.ts';
import { abrirSala, sumarTecnico } from './chat.client.ts';
import { buscarUsuarioDeEmpleado } from './users.client.ts';
import { type Identidad } from '../../core/middlewares/identidad.ts';
import * as catalogoRepository from '../catalogos/catalogo.repository.ts';
import { toConsultaTecnicaDto, toConsultaListaDto, toConsultaDetalleDto, toReasignacionDto } from './consulta.mapper.ts';
import * as solucionRepository from '../soluciones/solucion.repository.ts';
import { toSolucionDto } from '../soluciones/solucion.mapper.ts';
import { enviarAlCrm } from './crm.client.ts';

export const crearConsultaTecnica = async (dto: CrearConsultaTecnicaDto, usuarioId: string) => {
    const clima = dto.ubicacion
        ? await obtenerClima(dto.ubicacion.latitud, dto.ubicacion.longitud)
        : null;

    // se guarda tal cual: el tecnico ve el clima de cuando se hizo el reclamo
    const datosSistema = {
        ubicacion: dto.ubicacion ?? null,
        clima,
        obtenido_en: new Date().toISOString(),
    };

    try {
        const { consulta, tecnica } = await repository.crearConsultaTecnica(dto, datosSistema);
        await abrirSala(consulta.id, usuarioId, consulta.descripcion);
        return toConsultaTecnicaDto(consulta, tecnica);
    } catch (error) {
        // 23503 = clave foranea: no existe el topico o la prioridad.
        // cliente_id no se chequea porque vive en la base de users
        if ((error as { code?: string }).code === '23503') {
            const constraint = (error as { constraint?: string }).constraint ?? '';
            const campo = constraint.includes('topico') ? 'topico_id' : 'prioridad_id';
            throw new AppError('Error de validación', 400, true, { [campo]: [`No existe ese ${campo}`] });
        }
        throw error;
    }
};

// la prioridad no la elige quien consulta: sale del topico
export const crearConsultaComercial = async (dto: CrearConsultaComercialDto, usuarioId: string | null) => {
    const topico = await catalogoRepository.buscarTopico(dto.topico_id);
    // un topico con especialidad es tecnico
    if (!topico || !topico.activo || topico.especialidad_id !== null) {
        throw new AppError('Error de validación', 400, true, { topico_id: ['Elegí un tópico comercial'] });
    }

    const id = await repository.crearConsultaComercial(dto, topico.prioridad_id);
    const sala = await abrirSala(id, usuarioId, dto.descripcion);
    const consulta = await recargarConsulta(id);
    // con el codigo el invitado vuelve a su conversacion: se entrega solo ahora
    return { ...consulta, codigo_chat: sala?.codigo_invitado ?? null };
};

// busca la consulta; si no existe responde 404
const obtenerConsultaExistente = async (id: number) => {
    const consulta = await repository.buscarConsultaPorId(id);
    if (!consulta) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    return consulta;
};

export const obtenerConsulta = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    const soluciones = await solucionRepository.listarPorConsulta(id);
    return toConsultaDetalleDto(consulta, soluciones);
};

export const listarSolucionesDeConsulta = async (id: number) => {
    await obtenerConsultaExistente(id);
    const soluciones = await solucionRepository.listarPorConsulta(id);
    return soluciones.map(toSolucionDto);
};

/*  acciones sobre una consulta.
    orden de las respuestas: 404 si no existe, 409 si el estado de la consulta no lo permite */

// despues de un UPDATE se vuelve a leer la consulta para devolverla completa
const recargarConsulta = async (id: number) => {
    const consulta = await repository.buscarConsultaPorId(id);
    if (!consulta) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    return toConsultaListaDto(consulta);
};

export const cambiarPrioridad = async (id: number, prioridadId: number) => {
    const consulta = await repository.buscarConsultaPorId(id);
    if (!consulta) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    try {
        await repository.actualizarPrioridad(id, prioridadId);
    } catch (error) {
        // 23503 = clave foranea: no existe esa prioridad
        if ((error as { code?: string }).code === '23503') {
            throw new AppError('Error de validación', 400, true, { prioridad_id: ['No existe esa prioridad'] });
        }
        throw error;
    }
    return recargarConsulta(id);
};

export const cambiarEstado = async (id: number, estado: string) => {
    const consulta = await obtenerConsultaExistente(id);
    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta está cerrada', 409, true);
    }
    await repository.actualizarEstado(id, estado);
    return recargarConsulta(id);
};

export const asignarEmpleado = async (id: number, body: AsignarEmpleadoBody, quienAsigna: Identidad) => {
    const consulta = await obtenerConsultaExistente(id);

    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta está cerrada', 409, true);
    }
    if (consulta.empleado_id === body.empleado_id) {
        throw new AppError('Ese empleado ya tiene la consulta', 409, true);
    }

    // al asignarla por primera vez pasa de abierta a en_progreso
    let nuevoEstado = consulta.estado;
    if (consulta.estado === 'abierta') {
        nuevoEstado = 'en_progreso';
    }
    let motivo: string | null = null;
    if (body.motivo) {
        motivo = body.motivo;
    }

    const resultado = await repository.asignarEmpleado(
        id, consulta.empleado_id, body.empleado_id, motivo, nuevoEstado,
    );
    if (!resultado) {
        // entre la lectura y el UPDATE otro cambio el empleado
        throw new AppError('La consulta cambió de empleado mientras se asignaba, probá de nuevo', 409, true);
    }

    // sin estar en la sala el tecnico no puede leer ni responder el chat
    const usuarioId = await buscarUsuarioDeEmpleado(body.empleado_id, quienAsigna);
    if (usuarioId) {
        await sumarTecnico(id, usuarioId);
    }
    return recargarConsulta(id);
};

/*  todavia no asigna a nadie: elegir un tecnico disponible necesita datos del servicio de users
    (empleados y estado de empleo). hasta entonces la consulta queda en espera, que es una
    respuesta valida */
export const solicitarTecnico = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta está cerrada', 409, true);
    }
    if (consulta.empleado_id !== null) {
        throw new AppError('La consulta ya tiene un empleado asignado', 409, true);
    }
    return toConsultaListaDto(consulta);
};

export const reabrirConsulta = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    if (consulta.estado !== 'cerrada') {
        throw new AppError('La consulta no está cerrada', 409, true);
    }
    await repository.reabrirConsulta(id);
    return recargarConsulta(id);
};

export const cerrarConsulta = async (id: number, body: CerrarConsultaBody) => {
    const consulta = await obtenerConsultaExistente(id);

    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta ya está cerrada', 409, true);
    }

    // cerrada sin empleado asignado = se resolvio sola, sin que intervenga una persona
    const fueAutogestionada = consulta.empleado_id === null;
    let calificacion: number | null = null;
    if (body.calificacion_atencion !== undefined) {
        calificacion = body.calificacion_atencion;
    }

    let comentario: string | null = null;
    if (body.comentario_calificacion) {
        comentario = body.comentario_calificacion;
    }

    await repository.cerrarConsulta(id, fueAutogestionada, calificacion, comentario);
    return recargarConsulta(id);
};

export const calificarConsulta = async (id: number, body: CalificarConsultaBody) => {
    const consulta = await obtenerConsultaExistente(id);
    if (consulta.estado !== 'cerrada') {
        throw new AppError('La consulta no está cerrada', 409, true);
    }
    if (consulta.calificacion_atencion !== null) {
        throw new AppError('La consulta ya tiene calificación', 409, true);
    }
    let comentario: string | null = null;
    if (body.comentario_calificacion) {
        comentario = body.comentario_calificacion;
    }
    await repository.guardarCalificacion(id, body.calificacion_atencion, comentario);
    return recargarConsulta(id);
};

// solo comprueba que la consulta exista
export const marcarFrecuente = async (id: number, esFrecuente: boolean) => {
    const actualizada = await repository.actualizarFrecuente(id, esFrecuente);
    if (!actualizada) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    return recargarConsulta(id);
};

export const listarReasignaciones = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    const filas = await repository.listarReasignaciones(consulta.id);
    return filas.map(toReasignacionDto);
};

export const listarConsultas = async (q: ListarConsultasQuery, cola: repository.Cola | null) => {
    const offset = q.page * q.limit;
    const { filas, total } = await repository.listarConsultas(q, offset, cola);
    const data = filas.map(toConsultaListaDto);

    return { data: data, page: q.page, limit: q.limit, total: total };
};

// el diseño manda la oportunidad al sistema de ventas externo. ese sistema todavia no esta:
// queda marcada, que es el dato desde el que despues se envia
export const derivarAVentas = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    if (consulta.tipo !== 'comercial') {
        throw new AppError('Solo se derivan las consultas comerciales', 409, true);
    }
    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta está cerrada', 409, true);
    }
    if (consulta.derivada_a_ventas) {
        throw new AppError('La consulta ya fue derivada a ventas', 409, true);
    }
    // primero el CRM: si falla, la consulta no queda como derivada sin que ventas la haya recibido
    const recibida = await enviarAlCrm({
        consulta_id: id,
        cliente_id: consulta.cliente_id,
        nombre: consulta.guest_nombre,
        email: consulta.guest_email,
        telefono: consulta.guest_telefono,
        descripcion: consulta.descripcion,
    });
    await repository.marcarDerivada(id);
    // si ventas ya la tiene, soporte termino. sin CRM queda abierta para seguirla desde aca
    if (recibida) {
        await repository.cerrarConsulta(id, false, null, null);
    }
    return recargarConsulta(id);
};
