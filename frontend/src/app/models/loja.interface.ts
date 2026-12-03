import { Feira } from './feira.interface';

export interface IProdutoFoto {
  url: string;
  publicId: string;
}

export interface IItinerarioParada {
  dias: number[];
  local: string;
  horario: string;
  mapsUrl?: string;
}

export interface IMetricasLoja {
  visualizacoes: number;
  cliquesWhatsapp: number;
  cliquesInstagram: number;
  cliquesMaps: number;
}

export type TipoMetricaLoja = 'visualizacao' | 'whatsapp' | 'instagram' | 'maps';

export interface Loja {
  _id: string;
  nome: string;
  slug?: string;
  categoria: string;
  descricao: string;
  whatsapp: string;
  imagemUrl?: string;
  horarioFuncionamento?: string;
  instagram?: string;
  exibirDelivery?: boolean;
  delivery?: boolean;
  itinerario?: IItinerarioParada[];
  galeria?: IProdutoFoto[];
  diasFuncionamento?: number[];
  metricas?: IMetricasLoja;
  feira: Feira;
}

export type ILoja = Loja;
