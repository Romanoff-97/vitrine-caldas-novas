import { Component, OnInit, inject } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { SeoService } from '../../services/seo.service';
import { Feira } from '../../models/feira.interface';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './home.component.html',
  host: {
    class: 'flex flex-col flex-1 min-h-0'
  }
})
export class HomeComponent implements OnInit {
  feiras: Feira[] = [];
  private apiService = inject(ApiService);
  private seoService = inject(SeoService);
  public loading: boolean = true;

  ngOnInit() {
    this.seoService.atualizar({
      titulo: 'Vitrine Caldas Novas — Feiras Livres e Comércio Local',
      descricao: 'Descubra feiras livres, artesãos, comidas típicas e comércios locais em Caldas Novas - GO.'
    });
    this.apiService.getFeiras().subscribe({
      next: (dados) => {
        this.feiras = dados.filter(x => x.ativo);
      },
      error: (err) => {
        console.error('Erro ao buscar feiras', err);
        this.loading = false;
      },
      complete: () => this.loading = false
    })
  }

  formatarDias(dias?: number[]): string {
    if (!dias || dias.length === 0) return 'Consulte horários';
    if (dias.length === 7) return 'Todos os dias';
    const nomes = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return dias.map(d => nomes[d] ?? '').filter(Boolean).join(', ');
  }
}
