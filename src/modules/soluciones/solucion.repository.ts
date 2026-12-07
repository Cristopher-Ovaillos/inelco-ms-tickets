import { db } from '../../config/database.ts';

export interface SolucionRow {
    id: number;
    consulta_id: number;
    empleado_id: string | null;
    descripcion: string;
    es_publica: boolean;
    origen: string;
    estado: string;
    tipo: string;
    fecha_creacion: Date;
    fecha_actualizacion: Date;
}

// las soluciones de una consulta, de la mas nueva a la mas vieja
export const listarPorConsulta = (consultaId: number) => {
    const sql =
        'SELECT id, consulta_id, empleado_id, descripcion, es_publica, origen, estado, tipo,' +
        ' fecha_creacion, fecha_actualizacion' +
        ' FROM soluciones WHERE consulta_id = $1 ORDER BY fecha_creacion DESC, id DESC';
    return db.any<SolucionRow>(sql, [consultaId]);
};

const COLUMNAS_SOLUCION =
    'id, consulta_id, empleado_id, descripcion, es_publica, origen, estado, tipo,' +
    ' fecha_creacion, fecha_actualizacion';

// oneOrNone: devuelve la solucion, o null si no existe una con ese id
export const buscarSolucion = (id: number) => {
    return db.oneOrNone<SolucionRow>('SELECT ' + COLUMNAS_SOLUCION + ' FROM soluciones WHERE id = $1', [id]);
};

export const crearSolucion = (
    consultaId: number,
    empleadoId: string | null,
    descripcion: string,
    origen: string,
    tipo: string,
) => {
    // el estado no se manda: la base lo deja en propuesta
    const sql =
        'INSERT INTO soluciones (consulta_id, empleado_id, descripcion, origen, tipo)' +
        ' VALUES ($1, $2, $3, $4, $5) RETURNING ' + COLUMNAS_SOLUCION;
    return db.one<SolucionRow>(sql, [consultaId, empleadoId, descripcion, origen, tipo]);
};

export interface FiltrosSoluciones {
    estado?: string;
    es_publica?: boolean;
}

export const listarSoluciones = async (filtros: FiltrosSoluciones, limit: number, offset: number) => {
    let where = ' WHERE 1 = 1';
    if (filtros.estado) {
        where += ' AND estado = $<estado>';
    }
    if (filtros.es_publica !== undefined) {
        where += ' AND es_publica = $<es_publica>';
    }

    const valores = {
        estado: filtros.estado,
        es_publica: filtros.es_publica,
        limit: limit,
        offset: offset,
    };

    const filas = await db.any<SolucionRow>(
        'SELECT ' + COLUMNAS_SOLUCION + ' FROM soluciones' + where +
        ' ORDER BY fecha_creacion DESC, id DESC LIMIT $<limit> OFFSET $<offset>',
        valores,
    );
    // postgres devuelve COUNT como texto, por eso se convierte a numero
    const resultado = await db.one<{ total: string }>('SELECT COUNT(*) AS total FROM soluciones' + where, valores);

    return { filas, total: Number(resultado.total) };
};

export const actualizarSolucion = (id: number, descripcion: string, tipo: string) => {
    const sql =
        'UPDATE soluciones SET descripcion = $1, tipo = $2, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $3 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [descripcion, tipo, id]);
};

export const actualizarEstadoSolucion = (id: number, estado: string) => {
    const sql =
        'UPDATE soluciones SET estado = $1::enum_estado_solucion, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $2 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [estado, id]);
};

export const actualizarEsPublica = (id: number, esPublica: boolean) => {
    const sql =
        'UPDATE soluciones SET es_publica = $1, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $2 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [esPublica, id]);
};
