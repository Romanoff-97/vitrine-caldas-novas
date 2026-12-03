import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { SeoService } from '../../services/seo.service';
import { Loja } from '../../models/loja.interface';
import { Feira } from '../../models/feira.interface';
import {
  CATEGORIAS_LOJA,
  CategoriaLojaOption,
  normalizarTextoBusca,
  obterIconeCategoria
} from '../../constants/categorias-loja.constant';

export type TipoOrdenacaoLojas = 'padrao' | 'nome_asc' | 'nome_desc' | 'populares';

export interface OpcaoOrdenacaoLojas {
  valor: TipoOrdenacaoLojas;
  label: string;
  icone: string;
}

@Component({
  selector: 'app-lojas',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './lojas.component.html',
  host: {
    class: 'flex flex-col flex-1 min-h-0',
    '(document:click)': 'fecharMenuOrdenacao()',
    '(document:keydown.escape)': 'fecharMenuOrdenacao()'
  }
})
export class LojasComponent implements OnInit {
  feira: Feira | null = null;
  lojas: Loja[] = [];
  lojasFiltradas: Loja[] = [];
  categoriasDisponiveis: CategoriaLojaOption[] = [];
  termoBusca: string = '';
  categoriaSelecionada: string = '';
  ordenacaoSelecionada: TipoOrdenacaoLojas = 'padrao';
  menuOrdenacaoAberto: boolean = false;
  public loading: boolean = true;

  readonly opcoesOrdenacao: readonly OpcaoOrdenacaoLojas[] = [
    { valor: 'padrao', label: 'Padrão', icone: '✨' },
    { valor: 'nome_asc', label: 'Nome (A → Z)', icone: '🔤' },
    { valor: 'nome_desc', label: 'Nome (Z → A)', icone: '🔡' },
    { valor: 'populares', label: 'Mais populares', icone: '🔥' }
  ];

  private apiService = inject(ApiService);
  private seoService = inject(SeoService);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    const feiraId = this.route.snapshot.paramMap.get('id');
    if (feiraId) {
      // Carrega informações da feira
      this.apiService.getFeiraPorId(feiraId).subscribe({
        next: (dadosFeira: Feira) => {
          this.feira = dadosFeira;
          this.seoService.atualizar({
            titulo: `${dadosFeira.nome} | Vitrine Caldas Novas`,
            descricao: `${dadosFeira.nome} em Caldas Novas (${dadosFeira.localizacao}). Confira as lojas participantes, horários e contato no WhatsApp.`
          });
        },
        error: (err) => {
          console.error('Erro ao buscar dados da feira', err);
        }
      });

      // Carrega lojas da feira
      this.apiService.getLojasPorFeira(feiraId).subscribe({
        next: (dados) => {
          this.lojas = dados;
          this.atualizarCategoriasDisponiveis();
          this.aplicarFiltros();
        },
        error: (err) => {
          console.error('Erro ao buscar lojas', err);
          this.loading = false;
        },
        complete: () => this.loading = false
      });
    } else {
      this.loading = false;
    }
  }

  // Implementação do RF06 de forma ultrarrápida (pesquisa direto na memória da tela)
  filtrarLojas(evento: Event): void {
    this.termoBusca = (evento.target as HTMLInputElement).value;
    this.aplicarFiltros();
  }

  selecionarCategoria(valorCategoria: string): void {
    this.categoriaSelecionada = this.categoriaSelecionada === valorCategoria ? '' : valorCategoria;
    this.aplicarFiltros();
  }

  alternarMenuOrdenacao(evento: Event): void {
    evento.stopPropagation();
    this.menuOrdenacaoAberto = !this.menuOrdenacaoAberto;
  }

  fecharMenuOrdenacao(): void {
    this.menuOrdenacaoAberto = false;
  }

  selecionarOrdenacao(tipo: TipoOrdenacaoLojas): void {
    this.ordenacaoSelecionada = tipo;
    this.menuOrdenacaoAberto = false;
    this.aplicarFiltros();
  }

  limparFiltros(): void {
    this.termoBusca = '';
    this.categoriaSelecionada = '';
    this.ordenacaoSelecionada = 'padrao';
    this.aplicarFiltros();
  }

  private atualizarCategoriasDisponiveis(): void {
    const mapaCategorias = new Map<string, CategoriaLojaOption>();

    // Primeiro adiciona na ordem oficial do catálogo as categorias que existem nas lojas carregadas
    for (const catPadrao of CATEGORIAS_LOJA) {
      const chave = normalizarTextoBusca(catPadrao.valor);
      const existeNaFeira = this.lojas.some(
        (loja) => normalizarTextoBusca(loja.categoria) === chave
      );
      if (existeNaFeira) {
        mapaCategorias.set(chave, catPadrao);
      }
    }

    // Garante compatibilidade com eventuais categorias antigas fora do catálogo padrão
    for (const loja of this.lojas) {
      const valorBruto = loja.categoria?.trim();
      if (!valorBruto) continue;
      const chave = normalizarTextoBusca(valorBruto);
      if (!mapaCategorias.has(chave)) {
        mapaCategorias.set(chave, {
          valor: valorBruto,
          label: valorBruto,
          icone: obterIconeCategoria(valorBruto)
        });
      }
    }

    this.categoriasDisponiveis = Array.from(mapaCategorias.values());
  }

  private aplicarFiltros(): void {
    const termo = normalizarTextoBusca(this.termoBusca);
    const categoriaAtiva = normalizarTextoBusca(this.categoriaSelecionada);

    const filtradas = this.lojas.filter((loja) => {
      const correspondeCategoria = !categoriaAtiva ||
        normalizarTextoBusca(loja.categoria) === categoriaAtiva;

      if (!correspondeCategoria) return false;
      if (!termo) return true;

      return normalizarTextoBusca(loja.nome).includes(termo) ||
        normalizarTextoBusca(loja.categoria).includes(termo) ||
        normalizarTextoBusca(loja.descricao).includes(termo);
    });

    this.lojasFiltradas = this.ordenarLista(filtradas);
  }

  private ordenarLista(lista: Loja[]): Loja[] {
    if (this.ordenacaoSelecionada === 'padrao') {
      return lista;
    }

    const copia = [...lista];
    if (this.ordenacaoSelecionada === 'nome_asc') {
      return copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
    }
    if (this.ordenacaoSelecionada === 'nome_desc') {
      return copia.sort((a, b) => b.nome.localeCompare(a.nome, 'pt-BR', { sensitivity: 'base' }));
    }
    return copia.sort((a, b) => (b.metricas?.visualizacoes ?? 0) - (a.metricas?.visualizacoes ?? 0));
  }

  abrirWhatsApp(numero: string, nomeLoja: string, lojaId?: string) {
    if (lojaId) {
      this.apiService.registrarMetricaLoja(lojaId, 'whatsapp').subscribe({ error: () => {} });
    }
    const numLimpo = numero.replace(/\D/g, ''); // Tira traços e espaços do numero
    const texto = encodeURIComponent(`Olá! Vi a sua loja (${nomeLoja}) na Vitrine Caldas Novas.`);
    window.open(`https://wa.me/55${numLimpo}?text=${texto}`, '_blank');
  }

  registrarCliqueInstagram(lojaId: string): void {
    this.apiService.registrarMetricaLoja(lojaId, 'instagram').subscribe({ error: () => {} });
  }

  formatarUrlInstagram(instagram?: string): string {
    if (!instagram) return '';
    const limpo = instagram.trim();
    if (limpo.startsWith('http://') || limpo.startsWith('https://')) {
      return limpo;
    }
    const perfil = limpo.startsWith('@') ? limpo.substring(1) : limpo;
    return `https://instagram.com/${perfil}`;
  }

  isUrlImagem(valor?: string): boolean {
    if (!valor) return false;
    return valor.startsWith('http://') || valor.startsWith('https://') || valor.startsWith('/') || valor.startsWith('data:image');
  }

  formatarDias(dias?: number[]): string {
    if (!dias || dias.length === 0) return 'Consulte dias';
    if (dias.length === 7) return 'Todos os dias';
    const nomes = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return dias.map(d => nomes[d] ?? '').filter(Boolean).join(', ');
  }
}
