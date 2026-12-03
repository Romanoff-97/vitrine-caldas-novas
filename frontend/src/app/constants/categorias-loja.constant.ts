/**
 * Representa uma categoria padronizada de loja ou feirante na Vitrine.
 */
export interface CategoriaLojaOption {
  valor: string;
  label: string;
  icone: string;
}

/**
 * Catálogo oficial e padronizado de categorias para cadastro e filtragem de lojas.
 */
export const CATEGORIAS_LOJA: readonly CategoriaLojaOption[] = [
  { valor: 'Alimentação & Bebidas', label: 'Alimentação & Bebidas', icone: '🍽️' },
  { valor: 'Confeitaria & Doces', label: 'Confeitaria & Doces', icone: '🧁' },
  { valor: 'Hortifrúti & Orgânicos', label: 'Hortifrúti & Orgânicos', icone: '🥬' },
  { valor: 'Produtos Naturais & Empório', label: 'Produtos Naturais & Empório', icone: '🌿' },
  { valor: 'Artesanato & Lembranças', label: 'Artesanato & Lembranças', icone: '🧶' },
  { valor: 'Moda, Calçados & Acessórios', label: 'Moda, Calçados & Acessórios', icone: '👕' },
  { valor: 'Eletrônicos & Celulares', label: 'Eletrônicos & Celulares', icone: '📱' },
  { valor: 'Casa, Decoração & Utilidades', label: 'Casa, Decoração & Utilidades', icone: '🏠' },
  { valor: 'Saúde, Beleza & Perfumaria', label: 'Saúde, Beleza & Perfumaria', icone: '💄' },
  { valor: 'Serviços', label: 'Serviços', icone: '🛠️' },
  { valor: 'Outros', label: 'Outros', icone: '📦' },
];

/**
 * Retorna o ícone correspondente a uma categoria (com fallback para categorias legadas).
 */
export function obterIconeCategoria(categoria: string): string {
  const normalizada = normalizarTextoBusca(categoria);
  const encontrada = CATEGORIAS_LOJA.find(
    (item) => normalizarTextoBusca(item.valor) === normalizada
  );
  return encontrada ? encontrada.icone : '🏷️';
}

/**
 * Normaliza uma string removendo acentos e convertendo para minúsculas para buscas e comparações.
 */
export function normalizarTextoBusca(texto: string): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
