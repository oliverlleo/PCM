import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Ativo, Componente, FMEA } from '../types/reliability';
import { Clock, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const OperationalPage: React.FC = () => {
  const navigate = useNavigate();
  const [ativos, setAtivos] = useState<Ativo[]>([]);
  const [componentes, setComponentes] = useState<Componente[]>([]);
  const [fmeas, setFmeas] = useState<FMEA[]>([]);
  
  const [selectedAtivoId, setSelectedAtivoId] = useState('');
  const [selectedCompId, setSelectedCompId] = useState('');
  const [selectedFmeaId, setSelectedFmeaId] = useState('');
  
  const [dataInicio, setDataInicio] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [horaFim, setHoraFim] = useState('');
  
  const [custoPecas, setCustoPecas] = useState(0);
  const [custoMO, setCustoMO] = useState(0);
  const [hhTotal, setHHTotal] = useState(0);
  const [tipoEvento, setTipoEvento] = useState('FALHA_FUNCIONAL');
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

  useEffect(() => {
    fetchAtivos();
  }, []);

  useEffect(() => {
    if (selectedAtivoId) {
      fetchComponentes(selectedAtivoId);
      setSelectedCompId('');
      setSelectedFmeaId('');
      setFmeas([]);
    }
  }, [selectedAtivoId]);

  useEffect(() => {
    if (selectedCompId) {
      fetchFmeas(selectedCompId);
      setSelectedFmeaId('');
    }
  }, [selectedCompId]);

  const fetchAtivos = async () => {
    const { data } = await supabase.from('tb_ativos').select('*').eq('status_ativo', 'OPERACIONAL').order('tag_sistema');
    setAtivos(data || []);
  };

  const fetchComponentes = async (ativoId: string) => {
    const { data } = await supabase.from('tb_componentes').select('*').eq('id_ativo', ativoId).eq('is_active', true).order('nome_componente');
    setComponentes(data || []);
  };

  const fetchFmeas = async (compId: string) => {
    const { data } = await supabase
      .from('tb_fmea_master')
      .select('*, tb_biblioteca_modos(*)')
      .eq('id_componente', compId)
      .order('npr_calculado', { ascending: false });
    setFmeas(data || []);
  };

  const handleNow = () => {
    const now = new Date();
    setDataInicio(now.toISOString().split('T')[0]);
    setHoraInicio(now.toTimeString().slice(0, 5));
    setDataFim('');
    setHoraFim('');
  };

  const handleSubmit = async (e: React.FormEvent, status: 'ABERTO' | 'CONCLUIDO') => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (!selectedFmeaId) {
      setMessage({ type: 'error', text: 'Selecione um Modo de Falha (FMEA)!' });
      setLoading(false);
      return;
    }

    if (status === 'CONCLUIDO') {
      if (custoPecas === 0 && custoMO === 0) {
        setMessage({ type: 'error', text: 'Para concluir, informe os custos (Peças ou M.O.)' });
        setLoading(false);
        return;
      }
      if (!dataFim || !horaFim) {
        setMessage({ type: 'error', text: 'Para concluir, informe a data/hora de fim.' });
        setLoading(false);
        return;
      }
    }

    const startDateTime = new Date(`${dataInicio}T${horaInicio}:00`).toISOString();
    const endDateTime = (dataFim && horaFim) ? new Date(`${dataFim}T${horaFim}:00`).toISOString() : null;

    const ativo = ativos.find(a => a.ID_ATIVO === selectedAtivoId);
    if (ativo && new Date(startDateTime) < new Date(ativo.DATA_INSTALACAO)) {
      setMessage({ type: 'error', text: `Data do evento anterior à instalação do ativo (${new Date(ativo.DATA_INSTALACAO).toLocaleDateString()})` });
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.from('tb_eventos').insert([{
      ID_FMEA_VINCULADO: selectedFmeaId,
      DATA_INICIO: startDateTime,
      DATA_FIM: endDateTime,
      CUSTO_PECAS: custoPecas,
      CUSTO_MO: custoMO,
      HH_TOTAL: hhTotal,
      TIPO_EVENTO: tipoEvento,
      STATUS_EVENTO: status
    }]).select().single();

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: `Parada registrada com sucesso! Status: ${status}` });
      
      const fmea = fmeas.find(f => f.ID_FMEA === selectedFmeaId);
      const npr = fmea?.NPR_CALCULADO || 0;
      const downtime = data.DOWNTIME_HORAS || 0;

      if (npr > 150 || downtime > 4) {
        alert(`ATENÇÃO: Falha Crítica Detectada!\nNPR: ${npr}\nDowntime: ${downtime}h\n\nVocê será redirecionado para a Análise de Causa Raiz (RCA).`);
        navigate(`/rca/${data.ID_EVENTO}`);
      } else {
        setSelectedFmeaId('');
        setDataInicio('');
        setHoraInicio('');
        setDataFim('');
        setHoraFim('');
        setCustoPecas(0);
        setCustoMO(0);
      }
    }
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <AlertCircle className="w-6 h-6 text-red-600" /> Registro de Paradas
      </h1>

      {message && (
        <div className={`p-4 rounded mb-6 ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <form className="bg-white p-6 rounded shadow border border-gray-200 space-y-6">
        
        {/* Cascading Selects */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ativo</label>
            <select
              className="w-full border rounded-md p-2"
              value={selectedAtivoId}
              onChange={e => setSelectedAtivoId(e.target.value)}
              required
            >
              <option value="">Selecione o Ativo...</option>
              {ativos.map(a => (
                <option key={a.ID_ATIVO} value={a.ID_ATIVO}>{a.TAG_SISTEMA} - {a.NOME_ATIVO}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Componente</label>
            <select
              className="w-full border rounded-md p-2"
              value={selectedCompId}
              onChange={e => setSelectedCompId(e.target.value)}
              required
              disabled={!selectedAtivoId}
            >
              <option value="">Selecione o Componente...</option>
              {componentes.map(c => (
                <option key={c.ID_COMPONENTE} value={c.ID_COMPONENTE}>{c.NOME_COMPONENTE}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modo de Falha (FMEA)</label>
            <select
              className="w-full border rounded-md p-2"
              value={selectedFmeaId}
              onChange={e => setSelectedFmeaId(e.target.value)}
              required
              disabled={!selectedCompId}
            >
              <option value="">Selecione o Modo de Falha...</option>
              {fmeas.map(f => (
                <option key={f.ID_FMEA} value={f.ID_FMEA}>
                  {f.tb_biblioteca_modos?.DESCRICAO_MODO} (NPR: {f.NPR_CALCULADO})
                </option>
              ))}
            </select>
          </div>
        </div>

        <hr />

        {/* Time Inputs */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Início</label>
            <div className="flex gap-2">
              <input
                type="date"
                className="w-full border rounded p-2"
                value={dataInicio}
                onChange={e => setDataInicio(e.target.value)}
                required
              />
              <input
                type="time"
                className="w-full border rounded p-2"
                value={horaInicio}
                onChange={e => setHoraInicio(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fim (Opcional)</label>
            <div className="flex gap-2">
              <input
                type="date"
                className="w-full border rounded p-2"
                value={dataFim}
                onChange={e => setDataFim(e.target.value)}
              />
              <input
                type="time"
                className="w-full border rounded p-2"
                value={horaFim}
                onChange={e => setHoraFim(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Costs */}
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Custo Peças (R$)</label>
            <input
              type="number" step="0.01" min="0"
              className="w-full border rounded p-2"
              value={custoPecas}
              onChange={e => setCustoPecas(parseFloat(e.target.value))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Custo M.O. (R$)</label>
            <input
              type="number" step="0.01" min="0"
              className="w-full border rounded p-2"
              value={custoMO}
              onChange={e => setCustoMO(parseFloat(e.target.value))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">HH Total</label>
            <input
              type="number" step="0.1" min="0"
              className="w-full border rounded p-2"
              value={hhTotal}
              onChange={e => setHHTotal(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Evento</label>
          <select
            className="w-full border rounded p-2"
            value={tipoEvento}
            onChange={e => setTipoEvento(e.target.value)}
          >
            <option value="FALHA_FUNCIONAL">Falha Funcional (Parada)</option>
            <option value="FALHA_POTENCIAL">Falha Potencial (Aviso)</option>
            <option value="PREVENTIVA">Preventiva</option>
            <option value="MELHORIA">Melhoria</option>
          </select>
        </div>

        <div className="flex justify-between items-center pt-4">
          <button
            type="button"
            onClick={handleNow}
            className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <Clock className="w-4 h-4" /> Registrar Agora
          </button>
          
          <div className="flex gap-2">
            <button
              onClick={(e) => handleSubmit(e, 'ABERTO')}
              disabled={loading}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> Salvar Aberto
            </button>
            <button
              onClick={(e) => handleSubmit(e, 'CONCLUIDO')}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-2 disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" /> Concluir Ordem
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
