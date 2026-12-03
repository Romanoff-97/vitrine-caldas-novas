import Feira, { type IFeira } from '../models/feira';
import Loja from '../models/loja';
import { Types } from 'mongoose';
import { CloudinaryService } from './cloudinary.service';
import { gerarSlug } from '../utils/slug.util';

export interface IFiltroListarFeiras {
  todas?: string;
  status?: string;
}

export class FeiraV1Service {
  public async listarFeiras(filtros?: IFiltroListarFeiras): Promise<IFeira[]> {
    if (filtros?.todas === 'true' || filtros?.status === 'todas') {
      return await Feira.find();
    }

    if (filtros?.status === 'inativas') {
      return await Feira.find({ ativo: false });
    }

    return await Feira.find({ ativo: true });
  }

  public async criarFeira(dados: Partial<IFeira>): Promise<IFeira> {
    const baseSlug = dados.slug?.trim() || dados.nome || 'feira';
    dados.slug = await this.gerarSlugUnico(baseSlug);

    const feira = new Feira(dados);
    return await feira.save();
  }

  public async buscarPorId(idOuSlug: string): Promise<IFeira | null> {
    if (Types.ObjectId.isValid(idOuSlug)) {
      return await Feira.findById(idOuSlug);
    }
    return await Feira.findOne({ slug: idOuSlug.toLowerCase().trim() });
  }

  public async atualizarFeira(id: string, dados: Partial<IFeira>): Promise<IFeira | null> {
    const feiraExistente = await Feira.findById(id);
    if (!feiraExistente) {
      return null;
    }

    if ((dados as any).imagemUrl && (feiraExistente as any).imagemUrl && (dados as any).imagemUrl !== (feiraExistente as any).imagemUrl) {
      await CloudinaryService.excluirImagem((feiraExistente as any).imagemUrl);
    }

    if (dados.slug !== undefined) {
      const baseSlug = dados.slug.trim() || dados.nome || feiraExistente.nome;
      dados.slug = await this.gerarSlugUnico(baseSlug, id);
    } else if (!feiraExistente.slug) {
      dados.slug = await this.gerarSlugUnico(dados.nome || feiraExistente.nome, id);
    }

    return await Feira.findByIdAndUpdate(id, dados, { new: true });
  }

  private async gerarSlugUnico(baseTexto: string, ignorarFeiraId?: string): Promise<string> {
    const slugBase = gerarSlug(baseTexto) || 'feira';
    let candidato = slugBase;
    let contador = 2;

    while (true) {
      const filtro: Record<string, unknown> = { slug: candidato };
      if (ignorarFeiraId && Types.ObjectId.isValid(ignorarFeiraId)) {
        filtro['_id'] = { $ne: new Types.ObjectId(ignorarFeiraId) };
      }

      const existente = await Feira.exists(filtro);
      if (!existente) {
        return candidato;
      }

      candidato = `${slugBase}-${contador}`;
      contador += 1;
    }
  }

  public async excluirFeira(id: string): Promise<boolean> {
    const feiraExistente = await Feira.findById(id);
    if (!feiraExistente) {
      return false;
    }

    // Higienização no Cloudinary das lojas vinculadas que possuem imagem antes da exclusão em cascata
    const lojasVinculadas = await Loja.find({ feira: id });
    for (const loja of lojasVinculadas) {
      if (loja.imagemUrl) {
        await CloudinaryService.excluirImagem(loja.imagemUrl);
      }
      if (loja.galeria && loja.galeria.length > 0) {
        for (const foto of loja.galeria) {
          if (foto.publicId) {
            await CloudinaryService.excluirImagem(foto.publicId);
          }
        }
      }
    }

    // Higienização no Cloudinary caso a própria feira possua imagem
    if ((feiraExistente as any).imagemUrl) {
      await CloudinaryService.excluirImagem((feiraExistente as any).imagemUrl);
    }

    // Exclusão em cascata: remove todas as lojas vinculadas à feira
    await Loja.deleteMany({ feira: id });

    // Remove a feira
    await Feira.findByIdAndDelete(id);
    return true;
  }
}
