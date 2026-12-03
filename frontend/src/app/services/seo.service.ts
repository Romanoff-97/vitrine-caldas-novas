import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';

export interface ConfiguracaoSeo {
  titulo: string;
  descricao: string;
  url?: string;
  imagem?: string;
}

const DESCRICAO_PADRAO =
  'Descubra feiras livres, artesãos, comidas típicas e comércios locais em Caldas Novas - GO. Veja horários, localização no mapa, fotos e fale direto no WhatsApp.';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  public atualizar(config: ConfiguracaoSeo): void {
    const titulo = config.titulo.trim();
    const descricao = (config.descricao || DESCRICAO_PADRAO).trim().slice(0, 160);
    const urlAtual = config.url || this.document.location?.href || 'https://vitrinecn.pedehub.com.br/';

    this.title.setTitle(titulo);

    this.meta.updateTag({ name: 'description', content: descricao });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descricao });
    this.meta.updateTag({ property: 'og:url', content: urlAtual });
    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: descricao });

    if (config.imagem && config.imagem.startsWith('http')) {
      this.meta.updateTag({ property: 'og:image', content: config.imagem });
    }

    this.atualizarCanonical(urlAtual);
  }

  private atualizarCanonical(url: string): void {
    let link = this.document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}
