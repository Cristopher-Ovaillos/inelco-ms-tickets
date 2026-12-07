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
