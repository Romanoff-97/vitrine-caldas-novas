import type { Request, Response } from 'express';
import { LojaV1Service } from '../services/loja-v1.service';
import type { TipoMetricaLoja } from '../models/loja';

const TIPOS_METRICA_VALIDOS: readonly TipoMetricaLoja[] = [
  'visualizacao',
  'whatsapp',
  'instagram',
  'maps'
];

export class LojaV1Controller {
  private lojaService: LojaV1Service;

  constructor() {
    this.lojaService = new LojaV1Service();
  }

  public listarPorFeira = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { feiraId } = req.params as unknown as { feiraId: string };
      const lojas = await this.lojaService.listarLojasPorFeira(feiraId);
      return res.status(200).json(lojas);
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  public buscar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const termo = req.query.q as string;
      if (!termo) return res.status(400).json({ erro: 'Termo de busca obrigatório' });
      const lojas = await this.lojaService.buscarLojas(termo);
      return res.status(200).json(lojas);
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  private extrairDadosLoja(req: Request): Record<string, unknown> {
    const imagemUrl = req.file ? req.file.path : req.body?.imagemUrl;

    let diasFuncionamento = req.body?.diasFuncionamento;
    if (typeof diasFuncionamento === 'string') {
      try {
        diasFuncionamento = JSON.parse(diasFuncionamento);
      } catch {
        diasFuncionamento = diasFuncionamento
          .split(',')
          .map((d: string) => Number(d.trim()))
          .filter((n: number) => !isNaN(n));
      }
    }

    let itinerario = req.body?.itinerario;
    if (typeof itinerario === 'string') {
      try {
        itinerario = JSON.parse(itinerario);
      } catch {
        itinerario = [];
      }
    }

    let galeria = req.body?.galeria;
    if (typeof galeria === 'string') {
      try {
        galeria = JSON.parse(galeria);
      } catch {
        galeria = undefined;
      }
    }

    const exibirDelivery = req.body?.exibirDelivery !== undefined
      ? (req.body.exibirDelivery === true || req.body.exibirDelivery === 'true')
      : undefined;

    const delivery = req.body?.delivery !== undefined
      ? (req.body.delivery === true || req.body.delivery === 'true')
      : undefined;

    const slug = typeof req.body?.slug === 'string'
      ? req.body.slug.trim()
      : undefined;

    return {
      ...req.body,
      ...(imagemUrl ? { imagemUrl } : {}),
      ...(diasFuncionamento !== undefined ? { diasFuncionamento } : {}),
      ...(itinerario !== undefined ? { itinerario } : {}),
      ...(galeria !== undefined ? { galeria } : {}),
      ...(slug !== undefined ? { slug } : {}),
      ...(exibirDelivery !== undefined ? { exibirDelivery } : {}),
      ...(delivery !== undefined ? { delivery } : {})
    };
  }

  public criar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const dados = this.extrairDadosLoja(req);
      const novaLoja = await this.lojaService.criarLoja(dados);
      return res.status(201).json(novaLoja);
    } catch (error: any) {
      return res.status(400).json({ erro: error.message });
    }
  };

  public obterPorId = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      const loja = await this.lojaService.buscarPorId(id);
      if (!loja) {
        return res.status(404).json({ erro: 'Loja não encontrada' });
      }
      return res.status(200).json(loja);
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  public obterPorFeiraESlug = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { feiraId, lojaId } = req.params as unknown as { feiraId: string; lojaId: string };
      const loja = await this.lojaService.buscarPorFeiraESlug(feiraId, lojaId);
      if (!loja) {
        return res.status(404).json({ erro: 'Loja não encontrada' });
      }
      return res.status(200).json(loja);
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  public atualizar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      const dados = this.extrairDadosLoja(req);
      const lojaAtualizada = await this.lojaService.atualizarLoja(id, dados);
      if (!lojaAtualizada) {
        return res.status(404).json({ erro: 'Loja não encontrada' });
      }
      return res.status(200).json(lojaAtualizada);
    } catch (error: any) {
      return res.status(400).json({ erro: error.message });
    }
  };

  public excluir = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      const excluida = await this.lojaService.excluirLoja(id);
      if (!excluida) {
        return res.status(404).json({ erro: 'Loja não encontrada' });
      }
      return res.status(200).json({ mensagem: 'Loja excluída com sucesso.' });
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  public adicionarFotosGaleria = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      const files = req.files as Express.Multer.File[] | undefined;

      if (!files || !Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ erro: 'Nenhum arquivo de imagem foi enviado para a galeria.' });
      }

      const fotos = files.map((file) => ({
        path: file.path,
        filename: file.filename
      }));

      const lojaAtualizada = await this.lojaService.adicionarFotosGaleria(id, fotos);
      if (!lojaAtualizada) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }

      return res.status(200).json(lojaAtualizada);
    } catch (error: any) {
      return res.status(400).json({ erro: error.message });
    }
  };

  public removerFotoGaleria = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      let publicIdRaw = req.params.publicId || (req.params as any)[0] || req.query.publicId || req.body?.publicId;

      if (Array.isArray(publicIdRaw)) {
        publicIdRaw = publicIdRaw.join('/');
      }

      const publicId = typeof publicIdRaw === 'string' ? decodeURIComponent(publicIdRaw).trim() : undefined;

      if (!publicId) {
        return res.status(400).json({ erro: 'Identificador (publicId) da foto é obrigatório.' });
      }

      const lojaAtualizada = await this.lojaService.removerFotoGaleria(id, publicId);
      if (!lojaAtualizada) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }

      return res.status(200).json(lojaAtualizada);
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };

  public registrarMetrica = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = req.params as unknown as { id: string };
      const tipo = req.body?.tipo as TipoMetricaLoja | undefined;

      if (!tipo || !TIPOS_METRICA_VALIDOS.includes(tipo)) {
        return res.status(400).json({ erro: 'Tipo de métrica inválido.' });
      }

      const registrada = await this.lojaService.registrarMetrica(id, tipo);
      if (!registrada) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }

      return res.status(204).send();
    } catch (error: any) {
      return res.status(500).json({ erro: error.message });
    }
  };
}
