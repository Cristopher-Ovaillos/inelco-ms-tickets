import { type TopicoRow } from './catalogo.repository.ts';

// el tipo no es una columna: un topico sin especialidad es comercial, con especialidad es tecnico
export const toTopicoDto = (fila: TopicoRow) => {
    let tipo = 'tecnica';
    if (fila.especialidad_id === null) {
        tipo = 'comercial';
    }

    return {
        id: fila.id,
        nombre: fila.nombre,
        descripcion: fila.descripcion,
        activo: fila.activo,
        tipo: tipo,
        prioridad_id: fila.prioridad_id,
        prioridad_nombre: fila.prioridad_nombre,
        especialidad_id: fila.especialidad_id,
    };
};
