/**
 * Mapeamento de MIME types de imagem comuns para extensão de arquivo.
 */
const EXTENSOES_IMAGEM: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif'
};

/**
 * Extrai arquivos de imagem válidos a partir de um evento de colagem (Ctrl+V).
 * Garante que cada imagem colada possua um objeto `File` com nome e extensão adequados.
 */
export function extrairImagensDoClipboard(event: ClipboardEvent): File[] {
  const clipboardData = event.clipboardData;
  if (!clipboardData) return [];

  const imagens: File[] = [];
  const timestamp = Date.now();

  if (clipboardData.items && clipboardData.items.length > 0) {
    Array.from(clipboardData.items).forEach((item: DataTransferItem, indice: number) => {
      if (item.kind !== 'file' || !item.type.startsWith('image/')) return;

      const arquivo = item.getAsFile();
      if (!arquivo) return;

      const extensao = EXTENSOES_IMAGEM[arquivo.type] ?? 'png';
      const nomeArquivo = arquivo.name && arquivo.name !== 'image.png'
        ? arquivo.name
        : `imagem-colada-${timestamp}-${indice + 1}.${extensao}`;

      imagens.push(new File([arquivo], nomeArquivo, { type: arquivo.type || 'image/png' }));
    });
  }

  if (imagens.length === 0 && clipboardData.files && clipboardData.files.length > 0) {
    return filtrarArquivosDeImagem(clipboardData.files);
  }

  return imagens;
}

/**
 * Extrai arquivos de imagem válidos a partir de um evento de arrastar e soltar (Drag & Drop).
 */
export function extrairImagensDoDragDrop(event: DragEvent): File[] {
  return filtrarArquivosDeImagem(event.dataTransfer?.files);
}

/**
 * Filtra uma `FileList` retornando apenas arquivos cujo MIME type seja de imagem.
 */
function filtrarArquivosDeImagem(fileList: FileList | null | undefined): File[] {
  if (!fileList || fileList.length === 0) return [];
  return Array.from(fileList).filter((arquivo: File) => arquivo.type.startsWith('image/'));
}
