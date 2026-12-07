import * as repository from './catalogo.repository.ts';
import { AppError } from '../../core/errors/AppError.ts';


export const listarTopicos = async () =>{
    const topicos = await repository.listarTopicos();
    return topicos;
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
