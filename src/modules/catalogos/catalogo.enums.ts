// valores fijos del sistema: son los mismos enums que define la base (inelco_tickets_db.sql).
// un solo lugar para que el catalogo y las validaciones usen exactamente la misma lista

export const ESTADOS_CONSULTA = ['abierta', 'en_progreso', 'cerrada'] as const;

export const ORIGENES_SOLUCION = ['ia', 'tecnico', 'base_conocimiento'] as const;

export const ESTADOS_SOLUCION = ['propuesta', 'aplicada', 'verificada', 'fallida'] as const;

export const TIPOS_SOLUCION = ['temporal', 'definitiva', 'parche'] as const;
