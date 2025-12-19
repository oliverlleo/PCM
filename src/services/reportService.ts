import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '../lib/supabase';

export const ReportService = {
  generateBadActorsPDF: async () => {
    const doc = new jsPDF();
    
    // Fetch Data
    const { data } = await supabase
      .from('tb_eventos')
      .select(`
        downtime_horas,
        tb_fmea_master (
          tb_componentes (
            nome_componente,
            tb_ativos (
              tag_sistema,
              nome_ativo
            )
          )
        )
      `)
      .not('downtime_horas', 'is', null);

    // Aggregate
    const stats: Record<string, number> = {};
    data?.forEach((e: any) => {
      const tag = e.tb_fmea_master?.tb_componentes?.tb_ativos?.tag_sistema || 'Unknown';
      stats[tag] = (stats[tag] || 0) + (e.downtime_horas || 0);
    });

    const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);

    // Draw
    doc.text('Relatório de Bad Actors (Top Ofensores)', 14, 20);
    
    autoTable(doc, {
      startY: 30,
      head: [['Ativo', 'Downtime Total (h)']],
      body: sorted.map(([tag, hours]) => [tag, hours.toFixed(2)])
    });

    doc.save('bad_actors.pdf');
  },

  generateFinancialPDF: async () => {
    const doc = new jsPDF();
    
    const { data } = await supabase
      .from('tb_eventos')
      .select('custo_pecas, custo_mo, data_inicio');

    const totalPecas = data?.reduce((sum, e) => sum + (e.custo_pecas || 0), 0) || 0;
    const totalMO = data?.reduce((sum, e) => sum + (e.custo_mo || 0), 0) || 0;

    doc.text('Relatório Financeiro de Manutenção', 14, 20);
    
    autoTable(doc, {
      startY: 30,
      head: [['Categoria', 'Custo Total (R$)']],
      body: [
        ['Peças', totalPecas.toFixed(2)],
        ['Mão de Obra', totalMO.toFixed(2)],
        ['TOTAL', (totalPecas + totalMO).toFixed(2)]
      ]
    });

    doc.save('financial_report.pdf');
  }
};
