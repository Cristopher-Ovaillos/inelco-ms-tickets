import {db} from '../../config/database.ts';

// objetivo, crear dos endpoint para obtener los tipos y prioridades de tickets selecionables al crear una consulta

export interface TopicoRow{
    id: number;
    nombre: string;
    descripcion: string|null;
    activo: boolean;
}

export interface PrioridadRow{
    id: number;
    nombre: string;
}


export const listarTopicos = () =>{
    //any 0 o mas - no genera error si es vacio
    const consulta = 'SELECT id, nombre, descripcion, activo FROM topicos WHERE activo ORDER BY nombre';
    return db.any<TopicoRow>(consulta);
}

export const listarPrioridades = () =>{
    const consulta = 'SELECT id, nombre FROM prioridades ORDER BY id';
    return db.any<PrioridadRow>(consulta);
}

export const crearPrioridad = (nombre: string) => {
    // one: tiene que devolver exactamente una fila, la que se acaba de crear
    const consulta = 'INSERT INTO prioridades (nombre) VALUES ($1) RETURNING id, nombre';
    return db.one<PrioridadRow>(consulta, [nombre]);
}

export const actualizarPrioridad = (id: number, nombre: string) => {
    // oneOrNone: devuelve la fila, o null si no existe una prioridad con ese id
    const consulta = 'UPDATE prioridades SET nombre = $1 WHERE id = $2 RETURNING id, nombre';
    return db.oneOrNone<PrioridadRow>(consulta, [nombre, id]);
}