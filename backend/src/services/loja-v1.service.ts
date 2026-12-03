import Loja, { type ILoja, type IProdutoFoto, type TipoMetricaLoja } from '../models/loja';
import Feira from '../models/feira';
import { Types } from 'mongoose';
import { CloudinaryService } from './cloudinary.service';
import { gerarSlug } from '../utils/slug.util';

export class LojaV1Service {
  public async listarLojasPorFeira(feiraIdOuSlug: string): Promise<ILoja[]> {
    const feiraObjectId = await this.resolverFeiraObjectId(feiraIdOuSlug);
    if (!feiraObjectId) return [];
    return await Loja.find({ feira: feiraObjectId });
  }

  // requisito RF06 (Filtro de busca global)
  public async buscarLojas(termo: string): Promise<ILoja[]> {
    return await Loja.find({
      $or: [
        { nome: { $regex: termo, $options: 'i' } },
        { descricao: { $regex: termo, $options: 'i' } },
        { categoria: { $regex: termo, $options: 'i' } }
      ]
    }).populate('feira');
  }

  public async criarLoja(dados: Partial<ILoja>): Promise<ILoja> {
    if (!dados.feira) {
      throw new Error('A feira vinculada é obrigatória para cadastrar a loja.');
    }

    const feira = await Feira.findById(dados.feira);
    if (!feira) {
      throw new Error('Feira vinculada não encontrada.');
    }

    if (!dados.diasFuncionamento || dados.diasFuncionamento.length === 0) {
      dados.diasFuncionamento = [...feira.diasFuncionamento];
    } else {
      const diasInvalidos = dados.diasFuncionamento.filter(dia => !feira.diasFuncionamento.includes(dia));
      if (diasInvalidos.length > 0) {
        throw new Error(`A loja só pode operar nos dias em que a feira funciona. Dias inválidos informados: ${diasInvalidos.join(', ')}`);
      }
    }

    const baseSlug = dados.slug?.trim() || dados.nome || 'loja';
    dados.slug = await this.gerarSlugUnico(baseSlug, String(feira._id));

    const loja = new Loja(dados);
    return await loja.save();
  }

  public async atualizarLoja(id: string, dados: Partial<ILoja>): Promise<ILoja | null> {
    const lojaExistente = await Loja.findById(id);
    if (!lojaExistente) {
      return null;
    }

    const feiraId = dados.feira || lojaExistente.feira;
    const feira = await Feira.findById(feiraId);
    if (!feira) {
      throw new Error('Feira vinculada não encontrada.');
    }

    if (dados.diasFuncionamento) {
      if (dados.diasFuncionamento.length === 0) {
        dados.diasFuncionamento = [...feira.diasFuncionamento];
      } else {
        const diasInvalidos = dados.diasFuncionamento.filter(dia => !feira.diasFuncionamento.includes(dia));
        if (diasInvalidos.length > 0) {
          throw new Error(`A loja só pode operar nos dias em que a feira funciona. Dias inválidos informados: ${diasInvalidos.join(', ')}`);
        }
      }
    }

    // Higienização no Cloudinary: se uma nova imagem foi enviada e a loja já possuía imagem anterior, exclui a anterior
    if (dados.imagemUrl && lojaExistente.imagemUrl && dados.imagemUrl !== lojaExistente.imagemUrl) {
      await CloudinaryService.excluirImagem(lojaExistente.imagemUrl);
    }

    if (dados.slug !== undefined) {
      const baseSlug = dados.slug.trim() || dados.nome || lojaExistente.nome;
      dados.slug = await this.gerarSlugUnico(baseSlug, String(feira._id), id);
    } else if (!lojaExistente.slug) {
      dados.slug = await this.gerarSlugUnico(dados.nome || lojaExistente.nome, String(feira._id), id);
    }

    return await Loja.findByIdAndUpdate(id, dados, { new: true }).populate('feira');
  }

  public async buscarPorId(idOuSlug: string): Promise<ILoja | null> {
    if (Types.ObjectId.isValid(idOuSlug)) {
      return await Loja.findById(idOuSlug).populate('feira');
    }
    return await Loja.findOne({ slug: idOuSlug.toLowerCase().trim() }).populate('feira');
  }

  public async buscarPorFeiraESlug(feiraIdOuSlug: string, lojaSlugOuId: string): Promise<ILoja | null> {
    const feiraObjectId = await this.resolverFeiraObjectId(feiraIdOuSlug);
    if (!feiraObjectId) return null;

    if (Types.ObjectId.isValid(lojaSlugOuId)) {
      return await Loja.findOne({ _id: new Types.ObjectId(lojaSlugOuId), feira: feiraObjectId }).populate('feira');
    }

    return await Loja.findOne({
      feira: feiraObjectId,
      slug: lojaSlugOuId.toLowerCase().trim()
    }).populate('feira');
  }

  private async resolverFeiraObjectId(feiraIdOuSlug: string): Promise<Types.ObjectId | null> {
    if (Types.ObjectId.isValid(feiraIdOuSlug)) {
      return new Types.ObjectId(feiraIdOuSlug);
    }
    const feira = await Feira.findOne({ slug: feiraIdOuSlug.toLowerCase().trim() }).select('_id').lean();
    return feira ? (feira._id as Types.ObjectId) : null;
  }

  public async registrarMetrica(idOuSlug: string, tipo: TipoMetricaLoja): Promise<boolean> {
    const mapaCampos: Readonly<Record<TipoMetricaLoja, string>> = {
      visualizacao: 'metricas.visualizacoes',
      whatsapp: 'metricas.cliquesWhatsapp',
      instagram: 'metricas.cliquesInstagram',
      maps: 'metricas.cliquesMaps'
    };

    const campo = mapaCampos[tipo];
    if (!campo) return false;

    const filtro = Types.ObjectId.isValid(idOuSlug)
      ? { _id: new Types.ObjectId(idOuSlug) }
      : { slug: idOuSlug.toLowerCase().trim() };

    const atualizada = await Loja.findOneAndUpdate(filtro, { $inc: { [campo]: 1 } });
    return Boolean(atualizada);
  }

  private async gerarSlugUnico(baseTexto: string, feiraId: string, ignorarLojaId?: string): Promise<string> {
    const slugBase = gerarSlug(baseTexto) || 'loja';
    let candidato = slugBase;
    let contador = 2;

    while (true) {
      const filtro: Record<string, unknown> = {
        feira: new Types.ObjectId(feiraId),
        slug: candidato
      };
      if (ignorarLojaId && Types.ObjectId.isValid(ignorarLojaId)) {
        filtro['_id'] = { $ne: new Types.ObjectId(ignorarLojaId) };
      }

      const existente = await Loja.exists(filtro);
      if (!existente) {
        return candidato;
      }

      candidato = `${slugBase}-${contador}`;
      contador += 1;
    }
  }

  public async adicionarFotosGaleria(
    lojaId: string,
    fotos: { path: string; filename?: string }[]
  ): Promise<ILoja | null> {
    const lojaExistente = await Loja.findById(lojaId);
    if (!lojaExistente) {
      return null;
    }

    const novasFotos: IProdutoFoto[] = fotos
      .map((foto) => {
        const publicId = foto.filename || CloudinaryService.extrairPublicId(foto.path) || '';
        return {
          url: foto.path,
          publicId
        };
      })
      .filter((foto) => foto.publicId !== '');

    if (novasFotos.length === 0) {
      return lojaExistente;
    }

    return await Loja.findByIdAndUpdate(
      lojaId,
      { $push: { galeria: { $each: novasFotos } } },
      { new: true }
    ).populate('feira');
  }

  public async removerFotoGaleria(lojaId: string, publicId: string): Promise<ILoja | null> {
    const lojaExistente = await Loja.findById(lojaId);
    if (!lojaExistente) {
      return null;
    }

    // Higienização no Cloudinary: exclui a foto na nuvem
    await CloudinaryService.excluirImagem(publicId);

    // Remove a foto do array da galeria da loja
    return await Loja.findByIdAndUpdate(
      lojaId,
      { $pull: { galeria: { publicId } } },
      { new: true }
    ).populate('feira');
  }

  public async excluirLoja(id: string): Promise<boolean> {
    const lojaExistente = await Loja.findById(id);
    if (!lojaExistente) {
      return false;
    }

    // Higienização no Cloudinary: exclui a imagem vinculada à loja antes de remover do banco
    if (lojaExistente.imagemUrl) {
      await CloudinaryService.excluirImagem(lojaExistente.imagemUrl);
    }

    // Higienização no Cloudinary: exclui todas as fotos da galeria de produtos da loja
    if (lojaExistente.galeria && lojaExistente.galeria.length > 0) {
      for (const foto of lojaExistente.galeria) {
        if (foto.publicId) {
          await CloudinaryService.excluirImagem(foto.publicId);
        }
      }
    }

    await Loja.findByIdAndDelete(id);
    return true;
  }
}
