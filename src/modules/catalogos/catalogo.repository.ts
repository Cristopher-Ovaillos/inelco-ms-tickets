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