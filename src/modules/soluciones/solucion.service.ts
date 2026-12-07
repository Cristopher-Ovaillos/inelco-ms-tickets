import { AppError } from '../../core/errors/AppError.ts';
import * as consultaRepository from '../consultas/consulta.repository.ts';
import * as repository from './solucion.repository.ts';
import { toSolucionDto } from './solucion.mapper.ts';
import { type CrearSolucionBody, type ListarSolucionesQuery, type EditarSolucionBody } from './solucion.schema.ts';

// busca una solucion y la consulta a la que pertenece. si alguna no existe responde 404
const cargarSolucion = async (solucionId: number) => {
    const solucion = await repository.buscarSolucion(solucionId);
    if (!solucion) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    const consulta = await consultaRepository.buscarConsultaPorId(solucion.consulta_id);
    if (!consulta) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    return { solucion, consulta };
};

// despues de escribir se vuelve a leer la solucion para devolverla completa
const recargarSolucion = async (id: number) => {
    const solucion = await repository.buscarSolucion(id);
    if (!solucion) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    return toSolucionDto(solucion);
};

export const crearSolucion = async (consultaId: number, body: CrearSolucionBody) => {
    const consulta = await consultaRepository.buscarConsultaPorId(consultaId);
    if (!consulta) {
        throw new AppError('Consulta no encontrada', 404, true);
    }
    if (consulta.estado === 'cerrada') {
        throw new AppError('La consulta está cerrada', 409, true);
    }
    let empleadoId: string | null = null;
    if (body.empleado_id) {
        empleadoId = body.empleado_id;
    }
    const creada = await repository.crearSolucion(
        consultaId, empleadoId, body.descripcion, body.origen, body.tipo,
    );
    return toSolucionDto(creada);
};

export const listarSoluciones = async (q: ListarSolucionesQuery) => {
    const offset = q.page * q.limit;
    const { filas, total } = await repository.listarSoluciones(
        { estado: q.estado, es_publica: q.es_publica }, q.limit, offset,
    );
    return { data: filas.map(toSolucionDto), page: q.page, limit: q.limit, total: total };
};

export const editarSolucion = async (id: number, body: EditarSolucionBody) => {
    const { solucion } = await cargarSolucion(id);
    if (solucion.estado !== 'propuesta') {
        throw new AppError('La solución ya no está en propuesta', 409, true);
    }
    await repository.actualizarSolucion(id, body.descripcion, body.tipo);
    return recargarSolucion(id);
};

/*  transiciones permitidas:
      propuesta           -> aplicada
      propuesta, aplicada -> verificada
      propuesta, aplicada -> fallida
    cualquier otra responde 409 */
export const cambiarEstadoSolucion = async (id: number, estado: string) => {
    const { solucion } = await cargarSolucion(id);

    let transicionValida = false;
    if (estado === 'aplicada' && solucion.estado === 'propuesta') {
        transicionValida = true;
    }
    if (estado === 'verificada' && (solucion.estado === 'propuesta' || solucion.estado === 'aplicada')) {
        transicionValida = true;
    }
    if (estado === 'fallida' && (solucion.estado === 'propuesta' || solucion.estado === 'aplicada')) {
        transicionValida = true;
    }
    if (!transicionValida) {
        throw new AppError('No se puede pasar de ' + solucion.estado + ' a ' + estado, 409, true);
    }

    await repository.actualizarEstadoSolucion(id, estado);
    return recargarSolucion(id);
};

// solo una solucion verificada puede ser publica
export const hacerPublica = async (id: number, esPublica: boolean) => {
    const solucion = await repository.buscarSolucion(id);
    if (!solucion) {
        throw new AppError('Solución no encontrada', 404, true);
    }
    if (solucion.estado !== 'verificada') {
        throw new AppError('La solución no está verificada', 409, true);
    }
    await repository.actualizarEsPublica(id, esPublica);
    return recargarSolucion(id);
};
