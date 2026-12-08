import {Router} from 'express';
import { leerIdentidad } from './core/middlewares/identidad.ts';
import pingRoutes from './modules/ping/ping.routes.ts';
import consultaRoutes from './modules/consultas/consulta.routes.ts';
import { topicoRoutes, prioridadRoutes } from './modules/catalogos/catalogo.routes.ts';
import solucionRoutes from './modules/soluciones/solucion.routes.ts';
import enumRoutes from './modules/catalogos/enum.routes.ts';
const router = Router();

// deja la identidad de quien pide en req.identidad para los guardias y los services
router.use(leerIdentidad);

// registrar los modulos aca, swagger documenta lo que se monte en este archivo
router.use('/ping', pingRoutes);
router.use('/consultas', consultaRoutes);
router.use('/topicos', topicoRoutes);
router.use('/prioridades', prioridadRoutes);
router.use('/soluciones', solucionRoutes);
router.use('/', enumRoutes);
export default router;
