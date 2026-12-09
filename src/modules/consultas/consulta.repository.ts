import { db } from '../../config/database.ts';
import { type CrearConsultaTecnicaDto, type CrearConsultaComercialDto, type ListarConsultasQuery } from './consulta.schema.ts';

export interface ConsultaRow {
    id: number;
    cliente_id: string | null;
    empleado_id: string | null;
    topico_id: number;
    prioridad_id: number;
    estado: string;
    descripcion: string;
    fecha_creacion: Date;
}

export interface ConsultaTecnicaRow {
    sistema_externo_id: string;
    datos_sistema_cache: unknown;
}

// dos inserts en una transaccion: si falla el segundo, el primero se deshace
export const crearConsultaTecnica = (dto: CrearConsultaTecnicaDto, datosSistema: object) =>
    db.tx(async (t) => {
        const consulta = await t.one<ConsultaRow>(
            `INSERT INTO consultas (cliente_id, topico_id, prioridad_id, descripcion)
             VALUES ($1, $2, $3, $4)
             RETURNING id, cliente_id, empleado_id, topico_id, prioridad_id, estado, descripcion, fecha_creacion`,
            [dto.cliente_id, dto.topico_id, dto.prioridad_id, dto.descripcion]
        );

        // el :json hace que pg-promise mande el objeto como json a la columna jsonb
        const tecnica = await t.one<ConsultaTecnicaRow>(
            `INSERT INTO consultas_tecnicas (consulta_id, sistema_externo_id, datos_sistema_cache)
             VALUES ($1, $2, $3:json)
             RETURNING sistema_externo_id, datos_sistema_cache`,
            [consulta.id, dto.sistema_externo_id, datosSistema]
        );

        return { consulta, tecnica };
    });

// igual que la tecnica: la consulta y su parte comercial en una transaccion
export const crearConsultaComercial = (dto: CrearConsultaComercialDto, prioridadId: number) =>
    db.tx(async (t) => {
        const consulta = await t.one<{ id: number }>(
            `INSERT INTO consultas (cliente_id, topico_id, prioridad_id, descripcion)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [dto.cliente_id, dto.topico_id, prioridadId, dto.descripcion]
        );
        await t.none(
            `INSERT INTO consultas_comerciales (consulta_id, guest_nombre, guest_email, guest_telefono)
             VALUES ($1, $2, $3, $4)`,
            [consulta.id, dto.guest_nombre || null, dto.guest_email || null, dto.guest_telefono || null]
        );
        return consulta.id;
    });

export interface ConsultaListaRow {
    id: number;
    tipo: 'tecnica' | 'comercial';
    cliente_id: string | null;
    empleado_id: string | null;
    topico_id: number;
    topico_nombre: string;
    especialidad_id: number | null;
    prioridad_id: number;
    prioridad_nombre: string;
    estado: string;
    descripcion: string;
    fue_autogestionada: boolean;
    intervencion_ia: boolean;
    veces_reabierta: number;
    es_frecuente: boolean;
    calificacion_atencion: number | null;
    comentario_calificacion: string | null;
    fecha_creacion: Date;
    fecha_actualizacion: Date;
    fecha_cierre: Date | null;
    sistema_externo_id: string | null;
    // solo la trae el detalle (buscarConsultaPorId); en el listado no viene
    datos_sistema_cache?: unknown;
    guest_nombre: string | null;
    guest_email: string | null;
    guest_telefono: string | null;
    derivada_a_ventas: boolean | null;
}

// lo que se lee de una consulta, igual en el listado y en el detalle.
// el tipo no es una columna: si existe la fila en consultas_tecnicas es tecnica, si no es comercial
const COLUMNAS_CONSULTA =
    'SELECT c.id,' +
    " CASE WHEN ct.consulta_id IS NOT NULL THEN 'tecnica' ELSE 'comercial' END AS tipo," +
    ' c.cliente_id, c.empleado_id,' +
    ' c.topico_id, t.nombre AS topico_nombre, t.especialidad_id,' +
    ' c.prioridad_id, p.nombre AS prioridad_nombre,' +
    ' c.estado, c.descripcion, c.fue_autogestionada, c.intervencion_ia, c.veces_reabierta,' +
    ' c.es_frecuente, c.calificacion_atencion, c.comentario_calificacion,' +
    ' c.fecha_creacion, c.fecha_actualizacion, c.fecha_cierre,' +
    ' ct.sistema_externo_id,' +
    ' cc.guest_nombre, cc.guest_email, cc.guest_telefono, cc.derivada_a_ventas';

const TABLAS_CONSULTA =
    ' FROM consultas c' +
    ' JOIN topicos t ON t.id = c.topico_id' +
    ' JOIN prioridades p ON p.id = c.prioridad_id' +
    ' LEFT JOIN consultas_tecnicas ct ON ct.consulta_id = c.id' +
    ' LEFT JOIN consultas_comerciales cc ON cc.consulta_id = c.id ';

// oneOrNone: devuelve la consulta, o null si no existe una con ese id
export const buscarConsultaPorId = (id: number) => {
    // el detalle agrega la foto del sistema, que el listado deja afuera
    const sql = COLUMNAS_CONSULTA + ', ct.datos_sistema_cache' + TABLAS_CONSULTA + 'WHERE c.id = $1';
    return db.oneOrNone<ConsultaListaRow>(sql, [id]);
};

// lo que un empleado sin vista global puede ver entre las consultas sin asignar
export interface Cola {
    comerciales: boolean;
    tecnicas: boolean;
    especialidades: number[];
}

export const listarConsultas = async (q: ListarConsultasQuery, offset: number, cola: Cola | null) => {
    /*  cada filtro que el cliente manda agrega una condicion al WHERE.
        los valores van como parametros ($<nombre>), nunca pegados en el texto del SQL.
        1 = 1 siempre es verdadero: sirve para que cada condicion de abajo empiece con AND
    */
    let where = 'WHERE 1 = 1';

    if (q.estado) {
        //el estado de la consulta tiene que estar en la lista que mando el cliente.
        // ::enum_estado_consulta[] convierte esa lista de textos al tipo de la columna
        where += ' AND c.estado = ANY($<estados>::enum_estado_consulta[])';
    }
    if (q.tipo === 'tecnica') {
        where += ' AND ct.consulta_id IS NOT NULL';
    }
    if (q.tipo === 'comercial') {
        where += ' AND cc.consulta_id IS NOT NULL';
    }
    if (q.prioridad_id) {
        where += ' AND c.prioridad_id = $<prioridadId>';
    }
    if (q.topico_id) {
        where += ' AND c.topico_id = $<topicoId>';
    }
    if (q.cliente_id) {
        where += ' AND c.cliente_id = $<clienteId>';
    }
    if (q.empleado_id === 'null') {
        where += ' AND c.empleado_id IS NULL';
    }
    if (q.empleado_id && q.empleado_id !== 'null') {
        where += ' AND c.empleado_id = $<empleadoId>';
    }
    if (q.search) {
        // || une textos y ILIKE ignora mayusculas: busca el texto en cualquier parte de la descripcion
        where += " AND c.descripcion ILIKE '%' || $<search> || '%'";
    }

    if (cola) {
        where += ' AND ((cc.consulta_id IS NOT NULL AND $<tomaComerciales>)' +
            ' OR (ct.consulta_id IS NOT NULL AND $<tomaTecnicas> AND t.especialidad_id = ANY($<especialidades>::int[])))';
    }

    // el orden no puede ir como parametro: se elige entre cuatro textos fijos escritos aca
    let orden = 'c.fecha_creacion DESC';
    if (q.orden === 'fecha_creacion') {
        orden = 'c.fecha_creacion ASC';
    }
    if (q.orden === '-prioridad_id') {
        orden = 'c.prioridad_id DESC, c.fecha_creacion DESC';
    }
    if (q.orden === '-fecha_cierre') {
        // las consultas sin fecha de cierre (todavia abiertas) van al final
        orden = 'c.fecha_cierre DESC NULLS LAST';
    }

    // 'abierta,cerrada' pasa a ['abierta', 'cerrada']
    let estados: string[] = [];
    if (q.estado) {
        estados = q.estado.split(',');
    }

    //las mismas tablas y el mismo filtro sirven para traer las filas y para contarlas
    const desde = TABLAS_CONSULTA + where;

    const sqlFilas =
        COLUMNAS_CONSULTA +
        desde +
        ' ORDER BY ' + orden +
        ' LIMIT $<limit> OFFSET $<offset>';

    const sqlTotal = 'SELECT COUNT(*) AS total' + desde;

    const valores = {
        estados: estados,
        prioridadId: q.prioridad_id,
        topicoId: q.topico_id,
        clienteId: q.cliente_id,
        empleadoId: q.empleado_id,
        search: q.search,
        limit: q.limit,
        offset: offset,
        // sin cola estos tres no aparecen en el WHERE
        tomaComerciales: cola !== null && cola.comerciales,
        tomaTecnicas: cola !== null && cola.tecnicas,
        especialidades: cola === null ? [] : cola.especialidades,
    };

    const filas = await db.any<ConsultaListaRow>(sqlFilas, valores);
    //postgres devuelve COUNT como texto, por eso se convierte a numero
    const resultadoTotal = await db.one<{ total: string }>(sqlTotal, valores);
    const total = Number(resultadoTotal.total);

    return { filas, total };
};

/*  acciones sobre una consulta que ya existe.
    cada UPDATE usa oneOrNone: devuelve la fila, o null si no hay una consulta con ese id */

export const actualizarPrioridad = (id: number, prioridadId: number) => {
    const sql =
        'UPDATE consultas SET prioridad_id = $1, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $2 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [prioridadId, id]);
};

export const actualizarEstado = (id: number, estado: string) => {
    const sql =
        'UPDATE consultas SET estado = $1::enum_estado_consulta, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $2 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [estado, id]);
};

// vuelve a abierta, suma una reapertura y borra la fecha de cierre
export const reabrirConsulta = (id: number) => {
    const sql =
        "UPDATE consultas SET estado = 'abierta', veces_reabierta = veces_reabierta + 1," +
        ' fecha_cierre = NULL, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $1 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [id]);
};

// calificacion y comentario pueden ser null: si no se mandan, no se toca lo que ya hubiera
export const cerrarConsulta = (
    id: number,
    fueAutogestionada: boolean,
    calificacion: number | null,
    comentario: string | null,
) => {
    const sql =
        "UPDATE consultas SET estado = 'cerrada', fecha_cierre = CURRENT_TIMESTAMP," +
        ' fecha_actualizacion = CURRENT_TIMESTAMP, fue_autogestionada = $1,' +
        ' calificacion_atencion = COALESCE($2, calificacion_atencion),' +
        ' comentario_calificacion = COALESCE($3, comentario_calificacion)' +
        ' WHERE id = $4 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [fueAutogestionada, calificacion, comentario, id]);
};

export const guardarCalificacion = (id: number, calificacion: number, comentario: string | null) => {
    const sql =
        'UPDATE consultas SET calificacion_atencion = $1, comentario_calificacion = $2,' +
        ' fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $3 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [calificacion, comentario, id]);
};

export const actualizarFrecuente = (id: number, esFrecuente: boolean) => {
    const sql =
        'UPDATE consultas SET es_frecuente = $1, fecha_actualizacion = CURRENT_TIMESTAMP' +
        ' WHERE id = $2 RETURNING id';
    return db.oneOrNone<{ id: number }>(sql, [esFrecuente, id]);
};

// asignar y dejar el historial tienen que pasar juntos o ninguno: por eso van en una transaccion.
// el WHERE comprueba que el empleado actual siga siendo el que se leyo antes: si otro tomo la
// consulta en el medio, no actualiza ninguna fila y devuelve null (el servicio responde 409)
export const asignarEmpleado = (
    id: number,
    origenId: string | null,
    destinoId: string,
    motivo: string | null,
    nuevoEstado: string,
) => {
    return db.tx(async (t) => {
        const actualizada = await t.oneOrNone<{ id: number }>(
            'UPDATE consultas SET empleado_id = $1, estado = $2::enum_estado_consulta,' +
            ' fecha_actualizacion = CURRENT_TIMESTAMP' +
            ' WHERE id = $3 AND empleado_id IS NOT DISTINCT FROM $4 RETURNING id',
            [destinoId, nuevoEstado, id, origenId],
        );
        if (!actualizada) {
            return null;
        }
        await t.none(
            'INSERT INTO reasignaciones_tecnico (consulta_id, tecnico_origen_id, tecnico_destino_id, motivo)' +
            ' VALUES ($1, $2, $3, $4)',
            [id, origenId, destinoId, motivo],
        );
        return actualizada;
    });
};

export interface ReasignacionRow {
    id: number;
    consulta_id: number;
    tecnico_origen_id: string | null;
    tecnico_destino_id: string;
    motivo: string | null;
    fecha_asignacion: Date;
}

// de la mas reciente a la mas antigua
export const listarReasignaciones = (consultaId: number) => {
    const sql =
        'SELECT id, consulta_id, tecnico_origen_id, tecnico_destino_id, motivo, fecha_asignacion' +
        ' FROM reasignaciones_tecnico WHERE consulta_id = $1 ORDER BY fecha_asignacion DESC, id DESC';
    return db.any<ReasignacionRow>(sql, [consultaId]);
};

export const marcarDerivada = (consultaId: number) => {
    return db.none('UPDATE consultas_comerciales SET derivada_a_ventas = TRUE WHERE consulta_id = $1', [consultaId]);
};
