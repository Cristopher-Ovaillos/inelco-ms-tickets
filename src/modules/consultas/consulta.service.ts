import { AppError } from '../../core/errors/AppError.ts';
import {
    type CrearConsultaTecnicaDto,
    type ListarConsultasQuery,
    type AsignarEmpleadoBody,
} from './consulta.schema.ts';
import * as repository from './consulta.repository.ts';
import { obtenerClima } from './clima.client.ts';
import { toConsultaTecnicaDto, toConsultaListaDto, toConsultaDetalleDto, toReasignacionDto } from './consulta.mapper.ts';
import * as solucionRepository from '../soluciones/solucion.repository.ts';
import { toSolucionDto } from '../soluciones/solucion.mapper.ts';

export const crearConsultaTecnica = async (dto: CrearConsultaTecnicaDto) => {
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

export const asignarEmpleado = async (id: number, body: AsignarEmpleadoBody) => {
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
    return recargarConsulta(id);
};

export const listarReasignaciones = async (id: number) => {
    const consulta = await obtenerConsultaExistente(id);
    const filas = await repository.listarReasignaciones(consulta.id);
    return filas.map(toReasignacionDto);
};

export const listarConsultas = async (q: ListarConsultasQuery) => {
    const offset = q.page * q.limit;
    const { filas, total } = await repository.listarConsultas(q, offset);
    const data = filas.map(toConsultaListaDto);

    return { data: data, page: q.page, limit: q.limit, total: total };
};
