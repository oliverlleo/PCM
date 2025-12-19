import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ReliabilityService } from '../services/reliabilityService';
import { Baby, Shield, Hourglass, HelpCircle, BarChart2, Activity, Grid, TrendingUp, AlertTriangle } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [paretoData, setParetoData] = useState<any[]>([]);
  const [weibullData, setWeibullData] = useState<any[]>([]);
  const [availability, setAvailability] = useState<Record<string, number>>({});
  const [heatmapData, setHeatmapData] = useState<number[][]>(Array(10).fill(0).map(() => Array(10).fill(0)));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    try {
      // Pareto
      const pData = await ReliabilityService.getParetoData();
      setParetoData(pData.slice(0, 10));

      // Weibull & Availability
      const { data: assets } = await supabase.from('tb_ativos').select('id_ativo, tag_sistema, nome_ativo');
      
      if (assets) {
        const wData = await Promise.all(assets.map(async (asset) => {
          const w = await ReliabilityService.getAssetWeibull(asset.id_ativo);
          const avail = await ReliabilityService.calculateAvailability(asset.id_ativo);
          setAvailability(prev => ({ ...prev, [asset.id_ativo]: avail }));
          return { ...asset, ...w };
        }));
        setWeibullData(wData);
      }

      // Heatmap (FMEA Distribution)
      const { data: fmeas } = await supabase.from('tb_fmea_master').select('severidade_s, ocorrencia_o');
      if (fmeas) {
        const matrix = Array(10).fill(0).map(() => Array(10).fill(0));
        fmeas.forEach(f => {
          // S (1-10) -> Index (0-9) (Y Axis - Severity)
          // O (1-10) -> Index (0-9) (X Axis - Occurrence)
          if (f.severidade_s > 0 && f.ocorrencia_o > 0) {
            matrix[10 - f.severidade_s][f.ocorrencia_o - 1]++;
          }
        });
        setHeatmapData(matrix);
      }

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const renderIcon = (iconName: string, className: string) => {
    switch (iconName) {
      case 'baby': return <Baby className={className} />;
      case 'shield': return <Shield className={className} />;
      case 'hourglass': return <Hourglass className={className} />;
      default: return <HelpCircle className={className} />;
    }
  };

  const getHeatmapColor = (s: number, o: number, count: number) => {
    const risk = s * o;
    let bg = 'bg-slate-50';
    let text = 'text-slate-300';
    
    if (risk >= 50) { bg = 'bg-red-100'; text = 'text-red-700'; }
    else if (risk >= 20) { bg = 'bg-amber-100'; text = 'text-amber-700'; }
    else { bg = 'bg-emerald-100'; text = 'text-emerald-700'; }

    if (count > 0) {
      if (risk >= 50) return `bg-red-600 text-white shadow-sm font-bold`;
      if (risk >= 20) return `bg-amber-500 text-white shadow-sm font-bold`;
      return `bg-emerald-500 text-white shadow-sm font-bold`;
    }
    return `${bg} ${text}`;
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard de Confiabilidade</h2>
          <p className="text-slate-600 mt-1">Visão geral dos indicadores de performance e risco</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary flex items-center gap-2">
            <Grid className="w-4 h-4" />
            Exportar Dados
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pareto Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 rounded-lg border border-indigo-100">
                <BarChart2 className="w-5 h-5 text-indigo-700" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Pareto de Falhas</h3>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full border border-slate-200">Top 10 Componentes</span>
          </div>
          
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paretoData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="componente" tick={{fontSize: 12, fill: '#475569'}} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" orientation="left" stroke="#475569" fontSize={12} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" fontSize={12} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Bar yAxisId="left" dataKey="horas_paradas" name="Horas Paradas" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={32} />
                <Bar yAxisId="right" dataKey="ocorrencias" name="Ocorrências" fill="#94a3b8" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-50 rounded-lg border border-rose-100">
                <Activity className="w-5 h-5 text-rose-700" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Matriz de Risco (Heatmap)</h3>
            </div>
            <div className="flex gap-2 text-xs font-medium">
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>Baixo</span>
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100"><div className="w-2 h-2 rounded-full bg-amber-500"></div>Médio</span>
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-50 text-red-700 border border-red-100"><div className="w-2 h-2 rounded-full bg-red-600"></div>Alto</span>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex">
              <div className="flex flex-col justify-center mr-4">
                <span className="text-xs font-semibold text-slate-500 -rotate-90 whitespace-nowrap uppercase tracking-wider">Severidade (S)</span>
              </div>
              <div className="grid grid-cols-10 gap-1.5">
                {heatmapData.map((row, i) => (
                  row.map((count, j) => {
                    const s = 10 - i;
                    const o = j + 1;
                    return (
                      <div
                        key={`${i}-${j}`}
                        className={`w-9 h-9 flex items-center justify-center text-xs rounded-lg transition-transform hover:scale-110 cursor-default border border-transparent hover:border-slate-200 ${getHeatmapColor(s, o, count)}`}
                        title={`S:${s}, O:${o} - ${count} Modos`}
                      >
                        {count > 0 ? count : ''}
                      </div>
                    );
                  })
                ))}
              </div>
            </div>
            <div className="mt-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ocorrência (O)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Asset Status Cards */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-100">
            <TrendingUp className="w-5 h-5 text-emerald-700" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Status do Ciclo de Vida & Disponibilidade</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-4 px-4 text-xs font-bold text-slate-600 uppercase tracking-wider">Ativo</th>
                <th className="py-4 px-4 text-xs font-bold text-slate-600 uppercase tracking-wider">Beta (Weibull)</th>
                <th className="py-4 px-4 text-xs font-bold text-slate-600 uppercase tracking-wider">Fase da Vida</th>
                <th className="py-4 px-4 text-xs font-bold text-slate-600 uppercase tracking-wider">Disponibilidade</th>
                <th className="py-4 px-4 text-xs font-bold text-slate-600 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {weibullData.map((item) => (
                <tr key={item.id_ativo} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">{item.tag_sistema}</div>
                    <div className="text-xs text-slate-500">{item.nome_ativo}</div>
                  </td>
                  <td className="py-4 px-4 font-mono text-sm text-slate-700 font-medium">{item.beta?.toFixed(2) || '-'}</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      {renderIcon(item.statusIcon, 'w-4 h-4 text-slate-500')}
                      <span className="text-sm text-slate-700">{item.statusText}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            (availability[item.id_ativo] || 0) > 95 ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${availability[item.id_ativo] || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-700">
                        {(availability[item.id_ativo] || 0).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      (availability[item.id_ativo] || 0) > 95 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      {(availability[item.id_ativo] || 0) > 95 ? 'Normal' : 'Atenção'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
