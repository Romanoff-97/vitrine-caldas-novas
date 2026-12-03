import type { Request, Response } from 'express';
import Feira from '../models/feira';
import Loja from '../models/loja';

const SITE_URL_PADRAO = 'https://vitrinecn.pedehub.com.br';

/**
 * Controlador responsável por gerar dinamicamente o sitemap.xml para indexação no Google.
 */
export class SitemapV1Controller {
  public gerarSitemap = async (_req: Request, res: Response): Promise<Response> => {
    try {
      const baseUrl = (process.env.SITE_URL || SITE_URL_PADRAO).replace(/\/+$/, '');

      const [feiras, lojas] = await Promise.all([
        Feira.find({ ativa: { $ne: false } }).select('_id slug updatedAt').lean(),
        Loja.find().select('_id slug feira updatedAt').lean()
      ]);

      const mapaFeirasSlug = new Map<string, string>();
      const urls: string[] = [
        this.montarEntradaUrl(`${baseUrl}/`, new Date().toISOString(), 'daily', '1.0')
      ];

      for (const feira of feiras) {
        const feiraIdentificador = feira.slug || String(feira._id);
        mapaFeirasSlug.set(String(feira._id), feiraIdentificador);
        const ultimaModificacao = this.formatarDataIso((feira as { updatedAt?: Date }).updatedAt);
        urls.push(
          this.montarEntradaUrl(`${baseUrl}/feira/${feiraIdentificador}`, ultimaModificacao, 'daily', '0.8')
        );
      }

      for (const loja of lojas) {
        const lojaIdentificador = loja.slug || String(loja._id);
        const feiraIdentificador = mapaFeirasSlug.get(String(loja.feira)) || String(loja.feira);
        const ultimaModificacao = this.formatarDataIso((loja as { updatedAt?: Date }).updatedAt);
        urls.push(
          this.montarEntradaUrl(`${baseUrl}/feira/${feiraIdentificador}/${lojaIdentificador}`, ultimaModificacao, 'weekly', '0.9')
        );
      }

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>'
      ].join('\n');

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      return res.status(200).send(xml);
    } catch (error: unknown) {
      const mensagem = error instanceof Error ? error.message : 'Erro ao gerar sitemap.';
      return res.status(500).json({ erro: mensagem });
    }
  };

  private montarEntradaUrl(
    loc: string,
    lastmod: string,
    changefreq: 'daily' | 'weekly' | 'monthly',
    priority: string
  ): string {
    return [
      '  <url>',
      `    <loc>${this.escaparXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>'
    ].join('\n');
  }

  private formatarDataIso(data?: Date): string {
    return data ? new Date(data).toISOString() : new Date().toISOString();
  }

  private escaparXml(valor: string): string {
    return valor
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
