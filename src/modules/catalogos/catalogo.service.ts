import * as repository from './catalogo.repository.ts';


export const listarTopicos = async () =>{
    const topicos = await repository.listarTopicos();
    return topicos;
}


export const listarPrioridades = async () =>{
    const prioridades = await repository.listarPrioridades();
    return prioridades;
}
