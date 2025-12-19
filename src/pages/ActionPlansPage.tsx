import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PlanoAcao } from '../types/reliability';
import { CheckSquare, Plus, CheckCircle, BarChart, Search } from 'lucide-react';

export const ActionPlansPage: React.FC = () => {
  const [actions, setActions] = useState<PlanoAcao[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newAction, setNewAction] = useState<Partial<PlanoAcao>>({
    descricao_acao: '',
    responsavel: '',
    prazo_limite: '',
    tipo_origem: 'FMEA',
    id_origem: ''
  });

  // Origin Search
  const [showOriginSearch, setShowOriginSearch] = useState(false);
  const [originResults, setOriginResults] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // For Effectiveness Evaluation
  const [evalAction, setEvalAction] = useState<PlanoAcao | null>(null);
  const [nprFinal, setNprFinal] = useState(0);

  useEffect(() => {
    fetchActions();
  }, []);

  const fetchActions = async () => {
    const { data } = await supabase.from('tb_planos_acao').select('*').order('prazo_limite');
    setActions(data || []);
    setLoading(false);
  };

  const handleSearchOrigin = async () => {
    if (newAction.tipo_origem === 'FMEA') {
      const { data } = await supabase
        .from('tb_fmea_master')
        .select('id_fmea, tb_biblioteca_modos(descricao_modo), tb_componentes(nome_componente)')
        .ilike('tb_biblioteca_modos.descricao_modo', `%${searchTerm}%`)
        .limit(10);
      setOriginResults(data || []);
    } else {
      const { data } = await supabase
        .from('tb_rca_analysis')
        .select('id_rca, causa_raiz_texto')
        .ilike('causa_raiz_texto', `%${searchTerm}%`)
        .limit(10);
      setOriginResults(data || []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAction.id_origem) {
      alert('Selecione uma origem (ID RCA ou FMEA)');
      return;
    }

    const { data, error } = await supabase.from('tb_planos_acao').insert([{
      ...newAction,
      status_acao: 'PENDENTE'
    }]).select();

    if (error) alert(error.message);
    else {
      setActions([...actions, data[0]]);
      setShowForm(false);
    }
  };

  const handleComplete = async (id: string) => {
    const { error } = await supabase.from('tb_planos_acao').update({
      status_acao: 'CONCLUIDO',
      data_conclusao: new Date().toISOString()
    }).eq('id_acao', id);
    
    if (!error) fetchActions();
  };

  const handleEvaluate = async () => {
    if (!evalAction) return;
    
    const nprInitial = evalAction.NPR_INICIAL || 100;
    const efficacy = ((nprInitial - nprFinal) / nprInitial) * 100;

    const { error } = await supabase.from('tb_planos_acao').update({
      npr_final: nprFinal,
      eficacia_percentual: efficacy
    }).eq('id_acao', evalAction.id_acao);

    if (!error) {
      setEvalAction(null);
      fetchActions();
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CheckSquare className="w-6 h-6" /> Planos de Ação (PDCA)
        </h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Nova Ação
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-4 rounded shadow mb-6 border border-gray-200">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">Descrição da Ação</label>
              <textarea
                required
                className="mt-1 block w-full border rounded p-2"
                value={newAction.descricao_acao}
                onChange={e => setNewAction({ ...newAction, descricao_acao: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Responsável</label>
              <input
                type="text" required
                className="mt-1 block w-full border rounded p-2"
                value={newAction.responsavel}
                onChange={e => setNewAction({ ...newAction, responsavel: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Prazo</label>
              <input
                type="date" required
                className="mt-1 block w-full border rounded p-2"
                value={newAction.prazo_limite}
                onChange={e => setNewAction({ ...newAction, prazo_limite: e.target.value })}
              />
            </div>
            
            {/* Origin Selector */}
            <div className="col-span-2 border p-4 rounded bg-gray-50">
              <label className="block text-sm font-medium text-gray-700 mb-2">Vincular Origem</label>
              <div className="flex gap-2 mb-2">
                <select
                  className="border rounded p-2"
                  value={newAction.tipo_origem}
                  onChange={e => setNewAction({ ...newAction, tipo_origem: e.target.value as any })}
                >
                  <option value="FMEA">FMEA</option>
                  <option value="RCA">RCA</option>
                </select>
                <input
                  type="text"
                  className="flex-1 border rounded p-2"
                  placeholder="Buscar por descrição..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                <button type="button" onClick={handleSearchOrigin} className="bg-gray-200 px-4 rounded">
                  <Search className="w-4 h-4" />
                </button>
              </div>
              
              {originResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto bg-white border rounded">
                  {originResults.map((res: any) => (
                    <div
                      key={res.id_fmea || res.id_rca}
                      className="p-2 hover:bg-blue-50 cursor-pointer text-sm border-b"
                      onClick={() => {
                        setNewAction({ ...newAction, id_origem: res.id_fmea || res.id_rca });
                        setOriginResults([]);
                      }}
                    >
                      {newAction.tipo_origem === 'FMEA' 
                        ? `${res.tb_componentes?.nome_componente} - ${res.tb_biblioteca_modos?.descricao_modo}`
                        : res.causa_raiz_texto}
                    </div>
                  ))}
                </div>
              )}
              
              {newAction.id_origem && (
                <div className="text-green-600 text-sm mt-2 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> Origem Vinculada: {newAction.id_origem}
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
              Salvar
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded shadow border border-gray-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-500 font-medium border-b">
            <tr>
              <th className="p-4">Descrição</th>
              <th className="p-4">Responsável</th>
              <th className="p-4">Prazo</th>
              <th className="p-4">Status</th>
              <th className="p-4">Eficácia</th>
              <th className="p-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {actions.map(action => (
              <tr key={action.id_acao} className="hover:bg-gray-50">
                <td className="p-4 font-medium">{action.descricao_acao}</td>
                <td className="p-4">{action.responsavel}</td>
                <td className="p-4">{new Date(action.prazo_limite!).toLocaleDateString()}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs ${
                    action.status_acao === 'CONCLUIDO' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {action.status_acao}
                  </span>
                </td>
                <td className="p-4">
                  {action.eficacia_percentual !== undefined && action.eficacia_percentual !== null ? (
                    <span className={action.eficacia_percentual > 0 ? 'text-green-600' : 'text-red-600'}>
                      {action.eficacia_percentual.toFixed(1)}%
                    </span>
                  ) : '-'}
                </td>
                <td className="p-4 text-right flex justify-end gap-2">
                  {action.status_acao !== 'CONCLUIDO' && (
                    <button onClick={() => handleComplete(action.id_acao)} className="text-green-600 hover:bg-green-50 p-1 rounded" title="Concluir">
                      <CheckCircle className="w-5 h-5" />
                    </button>
                  )}
                  {action.status_acao === 'CONCLUIDO' && !action.eficacia_percentual && (
                    <button onClick={() => setEvalAction(action)} className="text-blue-600 hover:bg-blue-50 p-1 rounded" title="Avaliar Eficácia">
                      <BarChart className="w-5 h-5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Evaluation Modal */}
      {evalAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg w-96">
            <h3 className="font-bold mb-4">Avaliar Eficácia</h3>
            <p className="text-sm mb-4">Ação: {evalAction.descricao_acao}</p>
            <label className="block text-sm font-medium mb-1">Novo NPR (Pós-Ação)</label>
            <input
              type="number"
              className="w-full border rounded p-2 mb-4"
              value={nprFinal}
              onChange={e => setNprFinal(parseInt(e.target.value))}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEvalAction(null)} className="px-4 py-2 text-gray-600">Cancelar</button>
              <button onClick={handleEvaluate} className="bg-blue-600 text-white px-4 py-2 rounded">Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
