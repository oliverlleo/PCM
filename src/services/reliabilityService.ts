import { supabase } from '../lib/supabase';
import { Evento, Ativo } from '../types/reliability';

// Weibull Math
export function calculateWeibullBeta(tbfs: number[]): number | null {
  if (tbfs.length < 3) return null;

  // Sort TBFs ascending
  const sortedTbfs = [...tbfs].sort((a, b) => a - b);
  const n = sortedTbfs.length;
  
  const x: number[] = [];
  const y: number[] = [];

  for (let i = 0; i < n; i++) {
    const t = sortedTbfs[i];
    if (t <= 0) continue; 

    // Median Rank approximation (Benard's)
    const rank = (i + 1 - 0.3) / (n + 0.4);
    
    // Weibull transformation: ln(ln(1/(1-F(t)))) = beta * ln(t) - beta * ln(eta)
    const valX = Math.log(t);
    const valY = Math.log(-Math.log(1 - rank));
    
    x.push(valX);
    y.push(valY);
  }

  if (x.length < 2) return null;

  // Linear Regression to find Slope (Beta)
  const xMean = x.reduce((a, b) => a + b, 0) / x.length;
  const yMean = y.reduce((a, b) => a + b, 0) / y.length;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < x.length; i++) {
    numerator += (x[i] - xMean) * (y[i] - yMean);
    denominator += (x[i] - xMean) ** 2;
  }

  if (denominator === 0) return null;
  
  return numerator / denominator;
}

export function getWeibullStatus(beta: number | null): { icon: string, label: string, color: string } {
  if (beta === null) return { icon: 'help', label: 'Dados Insuficientes', color: 'text-gray-400' };
  if (beta < 1.0) return { icon: 'baby', label: 'Mortalidade Infantil', color: 'text-red-500' };
  if (beta > 1.1) return { icon: 'hourglass', label: 'Desgaste', color: 'text-orange-500' };
  return { icon: 'shield', label: 'Vida Útil (Aleatório)', color: 'text-green-500' };
}

// Service Methods
export const ReliabilityService = {
  async getAssetWeibull(assetId: string) {
    // Fetch Functional Failures, Not Outliers
    const { data, error } = await supabase
      .from('tb_eventos')
      .select(`
        data_inicio,
        tb_fmea_master!inner (
          tb_componentes!inner (
            id_ativo
          )
        )
      `)
      .eq('tb_fmea_master.tb_componentes.id_ativo', assetId)
      .eq('tipo_evento', 'FALHA_FUNCIONAL')
      .eq('is_outlier', false)
      .order('data_inicio', { ascending: true });

    if (error) throw error;

    const dates = data.map(d => new Date(d.data_inicio).getTime());
    const tbfs: number[] = [];
    
    for (let i = 1; i < dates.length; i++) {
      const diffHours = (dates[i] - dates[i-1]) / (1000 * 60 * 60);
      if (diffHours > 0) tbfs.push(diffHours);
    }

    const beta = calculateWeibullBeta(tbfs);
    return { beta, status: getWeibullStatus(beta), tbfs };
  },

  async getParetoData() {
    // Fetch all events with downtime
    const { data, error } = await supabase
      .from('tb_eventos')
      .select(`
        downtime_horas,
        tb_fmea_master (
          tb_componentes (
            nome_componente
          )
        )
      `)
      .not('downtime_horas', 'is', null);

    if (error) throw error;

    const stats: Record<string, { name: string, hours: number, count: number }> = {};

    data.forEach((e: any) => {
      const name = e.tb_fmea_master?.tb_componentes?.nome_componente || 'Unknown';
      if (!stats[name]) stats[name] = { name, hours: 0, count: 0 };
      stats[name].hours += e.downtime_horas || 0;
      stats[name].count += 1;
    });

    return Object.values(stats).sort((a, b) => b.hours - a.hours);
  },

  async calculateAvailability(assetId: string) {
    // Simple availability calc: (Total Time - Downtime) / Total Time
    // For last 30 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const { data: asset } = await supabase.from('tb_ativos').select('horas_operacao_dia').eq('id_ativo', assetId).single();
    if (!asset) return 0;

    const totalHours = 30 * (asset.horas_operacao_dia || 24);

    const { data: events } = await supabase
      .from('tb_eventos')
      .select('downtime_horas, tb_fmea_master!inner(tb_componentes!inner(id_ativo))')
      .eq('tb_fmea_master.tb_componentes.id_ativo', assetId)
      .gte('data_inicio', startDate.toISOString());

    const totalDowntime = events?.reduce((sum, e) => sum + (e.downtime_horas || 0), 0) || 0;

    return ((totalHours - totalDowntime) / totalHours) * 100;
  }
};
