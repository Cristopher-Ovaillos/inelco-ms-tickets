import { z } from 'zod';

// en la URL un booleano llega como el texto 'true' o 'false'. z.coerce.boolean() daria true
// para cualquier texto no vacio (incluido 'false'), por eso se aceptan solo esos dos textos
export const booleanoQuery = z
    .enum(['true', 'false'], 'Debe ser true o false')
    .transform((texto) => texto === 'true');
