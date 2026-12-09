import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { validateRequest } from '../../core/middlewares/validateRequest.ts';
import {
    crearConsultaComercialSchema, crearConsultaTecnicaSchema, listarConsultasSchema, consultaIdSchema,
    asignarEmpleadoSchema, cambiarEstadoSchema, cambiarPrioridadSchema, cerrarConsultaSchema, calificarConsultaSchema,
    marcarFrecuenteSchema,
} from './consulta.schema.ts';
import {
    crearComercial, crearTecnica, listar, detalle, listarSoluciones, asignarEmpleado, cambiarEstado, cambiarPrioridad,
    solicitarTecnico, reabrir, cerrar, calificar, derivarAVentas, listarReasignaciones, marcarFrecuente,
} from './consulta.controller.ts';
import { crearSolucionSchema } from '../soluciones/solucion.schema.ts';
import { crear as crearSolucion } from '../soluciones/solucion.controller.ts';
import { metricasSchema, resueltasSchema, calificacionesSchema } from '../reportes/reporte.schema.ts';
import { metricas, resueltas, calificaciones } from '../reportes/reporte.controller.ts';
import { requierePermiso, soloCliente, soloEmpleado } from '../../core/middlewares/identidad.ts';
import { puedeEntrarAConsultas, accesoAConsulta, puedeAsignar, calificacionesPropiasOPermiso, invitadoOCliente, ponerClienteDeLaSesion, ponerEmpleadoDeLaSesion, calificaSoloElCliente, soloElAsignado, asignadoOQuienReasigna } from './consulta.acceso.ts';

const router = Router();

// orden en cada ruta: primero el rol (no toca la base), despues validar los datos,
// y al final el dueño, que busca en la base con un id ya validado

router.post('/tecnicas', soloCliente, ponerClienteDeLaSesion, validateRequest(crearConsultaTecnicaSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Crea una consulta técnica y guarda el clima del lugar como foto del sistema'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                cliente_id: { type: 'string', example: 'id de un cliente de users' },
                topico_id: { type: 'integer', example: 1 },
                prioridad_id: { type: 'integer', example: 3 },
                descripcion: { type: 'string', example: 'La central de incendio marca falla de lazo' },
                sistema_externo_id: { type: 'string', example: 'CENTRAL-0042' },
                ubicacion: { type: 'object', properties: {
                    latitud: { type: 'number', example: -32.95 },
                    longitud: { type: 'number', example: -60.64 } } }
            }
        } } }
    } */
    // #swagger.responses[201] = { description: 'Consulta creada' }
    // #swagger.responses[400] = { description: 'Datos inválidos o tópico/prioridad inexistente' }
    return crearTecnica(req, res);
}));

// la usa un invitado sin sesion, o un cliente desde "nueva consulta"
router.post('/comerciales', invitadoOCliente, validateRequest(crearConsultaComercialSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Crea una consulta comercial, de invitado o de cliente'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                topico_id: { type: 'integer', example: 4 },
                descripcion: { type: 'string', example: 'Quisiera cotizar 10 camaras' },
                guest_nombre: { type: 'string', example: 'Juan Invitado' },
                guest_email: { type: 'string', example: 'juan@mail.com' },
                guest_telefono: { type: 'string', example: '299123456' }
            }
        } } }
    } */
    // #swagger.responses[201] = { description: 'Consulta creada' }
    // #swagger.responses[400] = { description: 'Datos invalidos o topico que no es comercial' }
    return crearComercial(req, res);
}));

router.get('/', puedeEntrarAConsultas, validateRequest(listarConsultasSchema), asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Lista consultas paginadas con filtros (cada uno ve las que le corresponden)'
    // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
    // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
    // #swagger.parameters['estado'] = { in: 'query', type: 'string', description: 'Uno o varios separados por coma: abierta,en_progreso,cerrada' }
    // #swagger.parameters['tipo'] = { in: 'query', type: 'string', enum: ['tecnica', 'comercial'] }
    // #swagger.parameters['prioridad_id'] = { in: 'query', type: 'integer' }
    // #swagger.parameters['topico_id'] = { in: 'query', type: 'integer' }
    // #swagger.parameters['cliente_id'] = { in: 'query', type: 'string', description: 'UUID' }
    // #swagger.parameters['empleado_id'] = { in: 'query', type: 'string', description: 'UUID, o null para las sin asignar' }
    // #swagger.parameters['search'] = { in: 'query', type: 'string', description: 'Texto en la descripción' }
    // #swagger.parameters['orden'] = { in: 'query', type: 'string', enum: ['-fecha_creacion', 'fecha_creacion', '-prioridad_id', '-fecha_cierre'] }
    // #swagger.responses[200] = { description: 'Lista paginada de consultas' }
    // #swagger.responses[400] = { description: 'Filtro inválido (estado, orden, uuid)' }
    return listar(req, res);
}));

router.get(
    '/metricas',
    requierePermiso('VER_METRICAS'),
    validateRequest(metricasSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Metricas de consultas entre dos fechas'
        // #swagger.parameters['fecha_inicio'] = { in: 'query', type: 'string', required: true, description: 'YYYY-MM-DD' }
        // #swagger.parameters['fecha_fin'] = { in: 'query', type: 'string', required: true, description: 'YYYY-MM-DD' }
        // #swagger.responses[200] = { description: 'Metricas del rango' }
        // #swagger.responses[400] = { description: 'Fechas inválidas o fecha_inicio posterior a fecha_fin' }
        return metricas(req, res);
    }),
);

router.get(
    '/resueltas',
    requierePermiso('VER_CONSULTAS'),
    validateRequest(resueltasSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Busca consultas cerradas con una solucion aplicada o verificada'
        // #swagger.parameters['q'] = { in: 'query', type: 'string', required: true, description: 'Texto a buscar, minimo 2 caracteres' }
        // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
        // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
        // #swagger.parameters['topico_id'] = { in: 'query', type: 'integer' }
        // #swagger.parameters['especialidad_id'] = { in: 'query', type: 'integer' }
        // #swagger.parameters['tipo_solucion'] = { in: 'query', type: 'string', enum: ['temporal', 'definitiva', 'parche'] }
        // #swagger.responses[200] = { description: 'Lista paginada, una fila por consulta' }
        // #swagger.responses[400] = { description: 'q falta o es muy corta' }
        return resueltas(req, res);
    }),
);

router.get(
    '/calificaciones',
    requierePermiso('VER_CONSULTAS', 'VER_METRICAS'),
    calificacionesPropiasOPermiso,
    validateRequest(calificacionesSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Reportes']
        // #swagger.summary = 'Calificaciones de las consultas cerradas de un empleado'
        // #swagger.parameters['empleado_id'] = { in: 'query', type: 'string', description: 'UUID del empleado', required: true }
        // #swagger.parameters['page'] = { in: 'query', type: 'integer', description: 'Página, desde 0' }
        // #swagger.parameters['limit'] = { in: 'query', type: 'integer', description: 'Por página, máximo 100' }
        // #swagger.responses[200] = { description: 'Promedio, totales y lista paginada de calificaciones' }
        return calificaciones(req, res);
    }),
);

// va despues de las rutas fijas (/tecnicas, /metricas, /resueltas, /calificaciones):
// si no, "metricas" se leeria como un consulta_id
router.get('/:consulta_id', puedeEntrarAConsultas, validateRequest(consultaIdSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Detalle de una consulta con su foto del sistema y sus soluciones'
    // #swagger.responses[200] = { description: 'Detalle de la consulta' }
    // #swagger.responses[404] = { description: 'No existe' }
    return detalle(req, res);
}));

router.get('/:consulta_id/soluciones', puedeEntrarAConsultas, validateRequest(consultaIdSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Soluciones']
    // #swagger.summary = 'Soluciones de una consulta, de la mas nueva a la mas vieja'
    // #swagger.responses[200] = { description: 'Lista de soluciones' }
    // #swagger.responses[404] = { description: 'No existe' }
    return listarSoluciones(req, res);
}));

router.post(
    '/:consulta_id/soluciones',
    requierePermiso('GESTIONAR_SOLUCIONES'),
    ponerEmpleadoDeLaSesion,
    validateRequest(crearSolucionSchema),
    accesoAConsulta,
    soloElAsignado,
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Soluciones']
        // #swagger.summary = 'Un empleado propone una solucion. Nace en estado propuesta'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: {
                    empleado_id: { type: 'string', example: 'UUID del empleado que la propone' },
                    descripcion: { type: 'string', example: 'Reemplazar el módulo de lazo' },
                    origen: { type: 'string', enum: ['tecnico', 'base_conocimiento'] },
                    tipo: { type: 'string', enum: ['temporal', 'definitiva', 'parche'] }
                }
            } } }
        } */
        // #swagger.responses[201] = { description: 'Solución creada' }
        // #swagger.responses[400] = { description: 'Datos inválidos (origen ia no se acepta)' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        // #swagger.responses[409] = { description: 'La consulta está cerrada' }
        return crearSolucion(req, res);
    }),
);

// el historial de tecnicos es interno: el cliente no entra
router.get('/:consulta_id/reasignaciones', requierePermiso('VER_CONSULTAS', 'VER_TODAS_CONSULTAS'), validateRequest(consultaIdSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Historial de asignaciones de la consulta, de la mas reciente a la mas antigua'
    // #swagger.responses[200] = { description: 'Lista de reasignaciones' }
    // #swagger.responses[404] = { description: 'No existe' }
    return listarReasignaciones(req, res);
}));

router.put('/:consulta_id/asignar-empleado', requierePermiso('VER_CONSULTAS', 'ATENDER_COMERCIAL', 'REASIGNAR_CONSULTAS'), validateRequest(asignarEmpleadoSchema), puedeAsignar, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Asigna la consulta a un empleado y deja el historial'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                empleado_id: { type: 'string', example: 'UUID del empleado' },
                motivo: { type: 'string', example: 'Se va de licencia' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta con el empleado asignado' }
    // #swagger.responses[409] = { description: 'Cerrada o ya la tiene ese empleado' }
    return asignarEmpleado(req, res);
}));

router.put('/:consulta_id/cambiar-estado', soloEmpleado, validateRequest(cambiarEstadoSchema), accesoAConsulta, asignadoOQuienReasigna, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Cambia el estado entre abierta y en_progreso'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: { estado: { type: 'string', enum: ['abierta', 'en_progreso'] } }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta actualizada' }
    // #swagger.responses[409] = { description: 'La consulta esta cerrada' }
    return cambiarEstado(req, res);
}));

router.put(
    '/:consulta_id/cambiar-prioridad',
    requierePermiso('REASIGNAR_CONSULTAS'),
    validateRequest(cambiarPrioridadSchema),
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Consultas']
        // #swagger.summary = 'Cambia la prioridad de la consulta'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { prioridad_id: { type: 'integer', example: 3 } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Consulta actualizada' }
        // #swagger.responses[400] = { description: 'La prioridad no existe' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        return cambiarPrioridad(req, res);
    }),
);

router.patch('/:consulta_id/derivar-a-ventas', requierePermiso('ATENDER_COMERCIAL'), validateRequest(consultaIdSchema), accesoAConsulta, asignadoOQuienReasigna, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Envia la consulta comercial a ventas (CRM) y la cierra. Sin CRM conectado solo la marca'
    // #swagger.responses[200] = { description: 'Consulta derivada' }
    // #swagger.responses[409] = { description: 'No es comercial, esta cerrada o ya fue derivada' }
    // #swagger.responses[502] = { description: 'El CRM no respondio y no se marco' }
    return derivarAVentas(req, res);
}));

router.post('/:consulta_id/solicitar-tecnico', soloCliente, validateRequest(consultaIdSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'El cliente pide un tecnico. Todavia no asigna: la consulta queda en espera'
    // #swagger.responses[200] = { description: 'Consulta (empleado_id sigue en null)' }
    // #swagger.responses[409] = { description: 'Cerrada o ya tiene empleado' }
    return solicitarTecnico(req, res);
}));

// reabrir es decir que el problema sigue: lo decide el cliente
router.post('/:consulta_id/reabrir', soloCliente, validateRequest(consultaIdSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Reabre una consulta cerrada (suma una reapertura)'
    // #swagger.responses[200] = { description: 'Consulta abierta de nuevo' }
    // #swagger.responses[409] = { description: 'La consulta no esta cerrada' }
    return reabrir(req, res);
}));

router.post('/:consulta_id/cerrar', puedeEntrarAConsultas, calificaSoloElCliente, validateRequest(cerrarConsultaSchema), accesoAConsulta, asignadoOQuienReasigna, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Cierra la consulta, con calificacion y comentario opcionales'
    /* #swagger.requestBody = {
        required: false,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                calificacion_atencion: { type: 'integer', example: 5 },
                comentario_calificacion: { type: 'string', example: 'Muy buena atención' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta cerrada' }
    // #swagger.responses[409] = { description: 'Ya esta cerrada' }
    return cerrar(req, res);
}));

router.post('/:consulta_id/calificar', soloCliente, validateRequest(calificarConsultaSchema), accesoAConsulta, asyncHandler(async (req, res) => {
    // #swagger.tags = ['Consultas']
    // #swagger.summary = 'Califica una consulta ya cerrada'
    /* #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: {
            type: 'object',
            properties: {
                calificacion_atencion: { type: 'integer', example: 5 },
                comentario_calificacion: { type: 'string', example: 'Muy buena atención' }
            }
        } } }
    } */
    // #swagger.responses[200] = { description: 'Consulta con su calificacion' }
    // #swagger.responses[409] = { description: 'No esta cerrada o ya tiene calificacion' }
    return calificar(req, res);
}));

router.patch(
    '/:consulta_id/marcar-frecuente',
    requierePermiso('GESTIONAR_SOLUCIONES'),
    validateRequest(marcarFrecuenteSchema),
    accesoAConsulta,
    asyncHandler(async (req, res) => {
        // #swagger.tags = ['Consultas']
        // #swagger.summary = 'Marca o desmarca una consulta como frecuente'
        /* #swagger.requestBody = {
            required: true,
            content: { 'application/json': { schema: {
                type: 'object',
                properties: { es_frecuente: { type: 'boolean', example: true } }
            } } }
        } */
        // #swagger.responses[200] = { description: 'Consulta actualizada' }
        // #swagger.responses[404] = { description: 'La consulta no existe' }
        return marcarFrecuente(req, res);
    }),
);

export default router;
