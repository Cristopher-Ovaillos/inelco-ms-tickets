import {db} from '../../config/database.ts';

// objetivo, crear dos endpoint para obtener los tipos y prioridades de tickets selecionables al crear una consulta

export interface TopicoRow{
    id: number;
    nombre: string;
    descripcion: string|null;
    activo: boolean;
    prioridad_id: number;
    prioridad_nombre: string;
    especialidad_id: number|null;
}

export interface PrioridadRow{
    id: number;
    nombre: string;
}


// lo que se lee de un topico, igual al listar y al buscar uno solo.
// la prioridad se une para devolver tambien su nombre
const SELECT_TOPICO =
    'SELECT t.id, t.nombre, t.descripcion, t.activo, t.prioridad_id, p.nombre AS prioridad_nombre,' +
    ' t.especialidad_id' +
    ' FROM topicos t JOIN prioridades p ON p.id = t.prioridad_id';

export interface FiltrosTopicos {
    activo?: boolean;
    tipo?: 'tecnica' | 'comercial';
}

export const listarTopicos = (filtros: FiltrosTopicos) =>{
    // cada filtro que llega agrega una condicion; 1 = 1 siempre es verdadero y deja que todas empiecen con AND
    let where = ' WHERE 1 = 1';
    if (filtros.activo !== undefined) {
        where += ' AND t.activo = $<activo>';
    }
    // comercial = sin especialidad
    if (filtros.tipo === 'comercial') {
        where += ' AND t.especialidad_id IS NULL';
    }
    if (filtros.tipo === 'tecnica') {
        where += ' AND t.especialidad_id IS NOT NULL';
    }

    //any 0 o mas - no genera error si es vacio
    return db.any<TopicoRow>(SELECT_TOPICO + where + ' ORDER BY t.nombre', { activo: filtros.activo });
}

// oneOrNone: devuelve el topico, o null si no existe uno con ese id
export const buscarTopico = (id: number) =>{
    return db.oneOrNone<TopicoRow>(SELECT_TOPICO + ' WHERE t.id = $1', [id]);
}

export interface DatosTopico {
    nombre: string;
    descripcion: string | null;
    prioridad_id: number;
    especialidad_id: number | null;
}

export const crearTopico = (datos: DatosTopico) =>{
    const consulta =
        'INSERT INTO topicos (nombre, descripcion, prioridad_id, especialidad_id)' +
        ' VALUES ($<nombre>, $<descripcion>, $<prioridad_id>, $<especialidad_id>) RETURNING id';
    return db.one<{ id: number }>(consulta, datos);
}

export const actualizarTopico = (id: number, datos: DatosTopico, activo: boolean) =>{
    const consulta =
        'UPDATE topicos SET nombre = $<nombre>, descripcion = $<descripcion>,' +
        ' prioridad_id = $<prioridad_id>, especialidad_id = $<especialidad_id>, activo = $<activo>' +
        ' WHERE id = $<id> RETURNING id';
    return db.oneOrNone<{ id: number }>(consulta, {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        prioridad_id: datos.prioridad_id,
        especialidad_id: datos.especialidad_id,
        activo: activo,
        id: id,
    });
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