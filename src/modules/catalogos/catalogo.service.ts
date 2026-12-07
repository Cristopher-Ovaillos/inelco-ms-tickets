import * as repository from './catalogo.repository.ts';
import { AppError } from '../../core/errors/AppError.ts';
import { toTopicoDto } from './catalogo.mapper.ts';
import { type ListarTopicosQuery, type CrearTopicoBody, type EditarTopicoBody } from './catalogo.schema.ts';


export const listarTopicos = async (filtros: ListarTopicosQuery) =>{
    const topicos = await repository.listarTopicos(filtros);
    return topicos.map(toTopicoDto);
}

// los errores de la base se traducen: 23505 = nombre repetido, 23503 = no existe la prioridad.
// especialidad_id no se comprueba porque las especialidades viven en la base de users
const traducirErrorTopico = (error: unknown): never => {
    const codigo = (error as { code?: string }).code;
    if (codigo === '23505') {
        throw new AppError('Ya existe un tópico con ese nombre', 409, true);
    }
    if (codigo === '23503') {
        throw new AppError('Error de validación', 400, true, { prioridad_id: ['No existe esa prioridad'] });
    }
    throw error;
}

export const crearTopico = async (body: CrearTopicoBody) =>{
    let descripcion: string | null = null;
    if (body.descripcion) {
        descripcion = body.descripcion;
    }
    try {
        const creado = await repository.crearTopico({
            nombre: body.nombre,
            descripcion: descripcion,
            prioridad_id: body.prioridad_id,
            especialidad_id: body.especialidad_id,
        });
        return obtenerTopico(creado.id);
    } catch (error) {
        return traducirErrorTopico(error);
    }
}

export const editarTopico = async (id: number, body: EditarTopicoBody) =>{
    let actualizado;
    try {
        actualizado = await repository.actualizarTopico(id, {
            nombre: body.nombre,
            descripcion: body.descripcion,
            prioridad_id: body.prioridad_id,
            especialidad_id: body.especialidad_id,
        }, body.activo);
    } catch (error) {
        return traducirErrorTopico(error);
    }
    if (!actualizado) {
        throw new AppError('Tópico no encontrado', 404, true);
    }
    return obtenerTopico(id);
}

// despues de escribir se vuelve a leer el topico para devolverlo con el nombre de su prioridad
const obtenerTopico = async (id: number) =>{
    const topico = await repository.buscarTopico(id);
    if (!topico) {
        throw new AppError('Tópico no encontrado', 404, true);
    }
    return toTopicoDto(topico);
}


export const listarPrioridades = async () =>{
    const prioridades = await repository.listarPrioridades();
    return prioridades;
}

// 23505 = clave unica repetida: ya existe una prioridad con ese nombre
const esNombreRepetido = (error: unknown): boolean => {
    return (error as { code?: string }).code === '23505';
}

export const crearPrioridad = async (nombre: string) => {
    try {
        const prioridad = await repository.crearPrioridad(nombre);
        return prioridad;
    } catch (error) {
        if (esNombreRepetido(error)) {
            throw new AppError('Ya existe una prioridad con ese nombre', 409, true);
        }
        throw error;
    }
}

export const editarPrioridad = async (id: number, nombre: string) => {
    try {
        const prioridad = await repository.actualizarPrioridad(id, nombre);
        if (!prioridad) {
            throw new AppError('Prioridad no encontrada', 404, true);
        }
        return prioridad;
    } catch (error) {
        if (esNombreRepetido(error)) {
            throw new AppError('Ya existe una prioridad con ese nombre', 409, true);
        }
        throw error;
    }
}
