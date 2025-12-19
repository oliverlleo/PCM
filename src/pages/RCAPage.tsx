import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Evento } from '../types/reliability';
import { Microscope, Save, ArrowRight, AlertTriangle } from 'lucide-react';

export const RCAPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [evento, setEvento] = useState<Evento | null>(null);
  const [pendingRCAs, setPendingRCAs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [whys, setWhys] = useState({ q1: '', q2: '', q3: '', q4: '', q5: '' });
  const [ishikawa, setIshikawa] = useState({
    maquina: '', mao_obra: '', metodo: '', material: '', meio_ambiente: '', medicao: ''
  });
  const [causaRaiz, setCausaRaiz] = useState('');

  useEffect(() => {
    fetchPendingRCAs();
    if (eventId) fetchEvent();
  }, [eventId]);

  const fetchPendingRCAs = async () => {
    // Fetch events with high NPR or Downtime that DON'T have an RCA yet
    const { data: events } = await supabase
      .from('tb_eventos')
      .select('id_evento, data_inicio, downtime_horas, tb_fmea_master(npr_calculado, tb_componentes(nome_componente))')
      .or('downtime_horas.gt.4,tb_fmea_master.npr_calculado.gt.150'); // This syntax might need adjustment for nested filter
    
    // Supabase nested filter is tricky. Better to fetch RCAs and filter out.
    // Or use a view. For now, let's fetch all critical events and check if RCA exists.
    
    // Simplified approach: Fetch critical events
    const { data: criticalEvents } = await supabase
      .from('tb_eventos')
      .select(`
        id_evento, data_inicio, downtime_horas,
        tb_fmea_master!inner (
          npr_calculado,
          tb_componentes (nome_componente)
        ),
        tb_rca_analysis(id_rca)
      `)
      .order('data_inicio', { ascending: false });

    if (criticalEvents) {
      const pending = criticalEvents.filter((e: any) => {
        const isCritical = (e.downtime_horas > 4) || (e.tb_fmea_master?.npr_calculado > 150);
        const hasRCA = e.tb_rca_analysis && e.tb_rca_analysis.length > 0;
        return isCritical && !hasRCA;
      });
      setPendingRCAs(pending);
    }
  };

  const fetchEvent = async () => {
    const { data } = await supabase
      .from('tb_eventos')
      .select('*, tb_fmea_master(*, tb_componentes(*, tb_ativos(*)), tb_biblioteca_modos(*))')
      .eq('id_evento', eventId)
      .single();
    
    if (data) setEvento(data);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!eventId) return;
    
    const { error } = await supabase.from('tb_rca_analysis').insert([{
      id_evento: eventId,
      metodologia: '5_PORQUES_ISHIKAWA',
      dados_analise: { whys, ishikawa },
      causa_raiz_texto: causaRaiz,
      validado_por: null
    }]);

    if (error) {
      alert('Erro ao salvar RCA: ' + error.message);
    } else {
      alert('Análise RCA salva com sucesso!');
      navigate('/action-plans');
    }
  };

  if (!eventId && pendingRCAs.length === 0) return <div className="p-6">Nenhuma análise pendente.</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Pending List */}
      {!eventId && (
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-4 flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-6 h-6" /> Análises Pendentes
          </h1>
          <div className="bg-white rounded shadow overflow-hidden">
            {pendingRCAs.map(p => (
              <Link key={p.id_evento} to={`/rca/${p.id_evento}`} className="block p-4 border-b hover:bg-gray-50 flex justify-between items-center">
                <div>
                  <div className="font-bold">{p.tb_fmea_master?.tb_componentes?.nome_componente}</div>
                  <div className="text-sm text-gray-500">{new Date(p.data_inicio).toLocaleString()}</div>
                </div>
                <div className="text-right text-sm">
                  {p.downtime_horas > 4 && <span className="text-red-600 font-bold block">Downtime: {p.downtime_horas}h</span>}
                  {p.tb_fmea_master?.npr_calculado > 150 && <span className="text-orange-600 font-bold block">NPR: {p.tb_fmea_master?.npr_calculado}</span>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {eventId && evento && (
        <>
          <div className="mb-6 border-b pb-4">
            <h1 className="text-2xl font-bold flex items-center gap-2 text-purple-700">
              <Microscope className="w-8 h-8" /> Análise de Causa Raiz (RCA)
            </h1>
            <p className="text-gray-600 mt-2">
              Investigação obrigatória para falha crítica em: 
              <span className="font-bold ml-1">{evento.tb_fmea_master?.tb_componentes?.tb_ativos?.nome_ativo}</span>
            </p>
          </div>

          {/* ... (Rest of the form same as before) ... */}
          {/* 5 Whys */}
          <div className="bg-white p-6 rounded shadow border border-gray-200 mb-6">
            <h2 className="text-lg font-bold mb-4">1. Metodologia dos 5 Porquês</h2>
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex gap-2 items-center">
                  <span className="font-bold text-gray-400 w-8">{i}º</span>
                  <input
                    type="text"
                    className="flex-1 border rounded p-2"
                    placeholder={`Por que...`}
                    value={(whys as any)[`q${i}`]}
                    onChange={e => setWhys({ ...whys, [`q${i}`]: e.target.value })}
                    disabled={i > 1 && !(whys as any)[`q${i-1}`]}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Ishikawa */}
          <div className="bg-white p-6 rounded shadow border border-gray-200 mb-6">
            <h2 className="text-lg font-bold mb-4">2. Diagrama de Ishikawa (Espinha de Peixe)</h2>
            <div className="grid grid-cols-2 gap-4">
              {Object.keys(ishikawa).map(key => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 capitalize mb-1">
                    {key.replace('_', ' ')}
                  </label>
                  <textarea
                    className="w-full border rounded p-2 text-sm"
                    rows={2}
                    value={(ishikawa as any)[key]}
                    onChange={e => setIshikawa({ ...ishikawa, [key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Conclusion */}
          <div className="bg-green-50 p-6 rounded shadow border border-green-200 mb-6">
            <h2 className="text-lg font-bold text-green-900 mb-2">3. Conclusão Final</h2>
            <label className="block text-sm font-medium text-green-800 mb-1">Causa Raiz Confirmada</label>
            <textarea
              className="w-full border border-green-300 rounded p-3"
              rows={3}
              value={causaRaiz}
              onChange={e => setCausaRaiz(e.target.value)}
              placeholder="Descreva a causa fundamental que, se eliminada, evitará a recorrência..."
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={!causaRaiz}
              className="bg-purple-600 text-white px-6 py-3 rounded hover:bg-purple-700 flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-5 h-5" /> Salvar Análise e Criar Plano de Ação <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
