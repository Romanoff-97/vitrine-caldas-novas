/**
 * Gera um slug amigável para URLs a partir de um texto (ex: nome da loja).
 * Remove acentos, caracteres especiais e substitui espaços por hífens.
 */
export function gerarSlug(texto: string): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
