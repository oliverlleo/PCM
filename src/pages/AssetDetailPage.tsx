import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Ativo, Componente, FMEA, ModoFalha } from '../types/reliability';
import { Plus, AlertTriangle, Trash2, Search, RefreshCw } from 'lucide-react';

export const AssetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ativo, setAtivo] = useState<Ativo | null>(null);
  const [componentes, setComponentes] = useState<Componente[]>([]);
  const [selectedComponent, setSelectedComponent] = useState<Componente | null>(null);
  const [fmeas, setFmeas] = useState<FMEA[]>([]);
  const [modos, setModos] = useState<ModoFalha[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  
  // Forms state
  const [newCompName, setNewCompName] = useState('');
  const [newFmea, setNewFmea] = useState({
    id_modo_padrao: '',
    severidade_s: 1,
    ocorrencia_o: 1,
    deteccao_d: 1
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (id) fetchAssetData();
    fetchModos();
  }, [id, showArchived]);

  useEffect(() => {
    if (selectedComponent) fetchFmeas(selectedComponent.id_componente);
  }, [selectedComponent]);

  const fetchAssetData = async () => {
    if (!id) return;
    const { data: assetData } = await supabase.from('tb_ativos').select('*').eq('id_ativo', id).single();
    
    let query = supabase.from('tb_componentes').select('*').eq('id_ativo', id).order('nome_componente');
    if (!showArchived) {
      query = query.eq('is_active', true);
    }
    
    const { data: compData } = await query;
    
    setAtivo(assetData);
    setComponentes(compData || []);
    setLoading(false);
  };

  const fetchModos = async () => {
    const { data } = await supabase.from('tb_biblioteca_modos').select('*').order('descricao_modo');
    setModos(data || []);
  };

  const fetchFmeas = async (compId: string) => {
    const { data } = await supabase
      .from('tb_fmea_master')
      .select('*, tb_biblioteca_modos(*)')
      .eq('id_componente', compId)
      .order('npr_calculado', { ascending: false });
    setFmeas(data || []);
  };

  const handleAddComponent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    const { data, error } = await supabase.from('tb_componentes').insert([{ id_ativo: id, nome_componente: newCompName }]).select();
    if (!error && data) {
      setComponentes([...componentes, data[0]]);
      setNewCompName('');
      setSelectedComponent(data[0]);
    }
  };

  const handleAddFmea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComponent || !newFmea.id_modo_padrao) return;
    
    const { data, error } = await supabase.from('tb_fmea_master').insert([{
      ID_COMPONENTE: selectedComponent.ID_COMPONENTE,
      ...newFmea
    }]).select('*, tb_biblioteca_modos(*)');

    if (!error && data) {
      setFmeas([...fmeas, data[0]].sort((a, b) => b.NPR_CALCULADO - a.NPR_CALCULADO));
      setNewFmea({ ID_MODO_PADRAO: '', SEVERIDADE_S: 1, OCORRENCIA_O: 1, DETECCAO_D: 1 });
      setSearchTerm('');
    }
  };

  const handleDeleteComponent = async (compId: string) => {
    if (!confirm('Tem certeza? Isso arquivará o componente.')) return;
    const { error } = await supabase.from('tb_componentes').update({ IS_ACTIVE: false }).eq('ID_COMPONENTE', compId);
    if (!error) {
      if (!showArchived) {
        setComponentes(componentes.filter(c => c.ID_COMPONENTE !== compId));
        if (selectedComponent?.ID_COMPONENTE === compId) setSelectedComponent(null);
      } else {
        fetchAssetData(); // Refresh to show updated status
      }
    }
  };

  const handleRestoreComponent = async (compId: string) => {
    const { error } = await supabase.from('tb_componentes').update({ IS_ACTIVE: true }).eq('ID_COMPONENTE', compId);
    if (!error) fetchAssetData();
  };

  const npr = newFmea.SEVERIDADE_S * newFmea.OCORRENCIA_O * newFmea.DETECCAO_D;
  const filteredModos = modos.filter(m => m.DESCRICAO_MODO.toLowerCase().includes(searchTerm.toLowerCase()));

  if (loading) return <div className="p-6">Carregando...</div>;
  if (!ativo) return <div className="p-6">Ativo não encontrado</div>;

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-6 border-b pb-4">
        <h1 className="text-2xl font-bold">{ativo.NOME_ATIVO}</h1>
        <div className="flex gap-4 text-gray-600 mt-1">
          <span className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">{ativo.TAG_SISTEMA}</span>
          <span>{ativo.AREA_OPERACIONAL}</span>
          <span>Instalado: {new Date(ativo.DATA_INSTALACAO).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Component List */}
        <div className="w-1/3 bg-white rounded shadow border border-gray-200 flex flex-col">
          <div className="p-4 border-b bg-gray-50">
            <div className="flex justify-between items-center mb-2">
              <h2 className="font-semibold">Componentes</h2>
              <label className="flex items-center text-xs text-gray-500 gap-1 cursor-pointer">
                <input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} />
                Ver Arquivados
              </label>
            </div>
            <form onSubmit={handleAddComponent} className="flex gap-2">
              <input
                type="text"
                placeholder="Novo Componente..."
                className="flex-1 border rounded px-2 py-1 text-sm"
                value={newCompName}
                onChange={e => setNewCompName(e.target.value)}
                required
              />
              <button type="submit" className="bg-blue-600 text-white p-1 rounded hover:bg-blue-700">
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {componentes.map(comp => (
              <div
                key={comp.ID_COMPONENTE}
                onClick={() => setSelectedComponent(comp)}
                className={`p-3 rounded cursor-pointer mb-2 flex justify-between items-center group ${
                  selectedComponent?.ID_COMPONENTE === comp.ID_COMPONENTE ? 'bg-blue-50 border-blue-200 border' : 'hover:bg-gray-50 border border-transparent'
                } ${!comp.IS_ACTIVE ? 'opacity-50 bg-gray-100' : ''}`}
              >
                <span>{comp.NOME_COMPONENTE} {!comp.IS_ACTIVE && '(Arquivado)'}</span>
                <div className="flex gap-1">
                  {comp.IS_ACTIVE ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteComponent(comp.ID_COMPONENTE); }}
                      className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleRestoreComponent(comp.ID_COMPONENTE); }}
                      className="text-gray-400 hover:text-green-500"
                      title="Restaurar"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FMEA Grid */}
        <div className="flex-1 bg-white rounded shadow border border-gray-200 flex flex-col">
          {selectedComponent ? (
            <>
              <div className="p-4 border-b bg-gray-50">
                <h2 className="font-semibold">FMEA: {selectedComponent.NOME_COMPONENTE}</h2>
              </div>
              
              {/* Add FMEA Form */}
              <div className="p-4 border-b bg-gray-50/50">
                <div className="grid grid-cols-12 gap-4 items-end">
                  <div className="col-span-4 relative">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Modo de Falha (Biblioteca)</label>
                    <div className="relative">
                      <input
                        type="text"
                        className="w-full border rounded px-2 py-1 pl-8"
                        value={searchTerm}
                        onChange={e => { setSearchTerm(e.target.value); setNewFmea({...newFmea, ID_MODO_PADRAO: ''}); }}
                        placeholder="Buscar modo..."
                      />
                      <Search className="w-4 h-4 absolute left-2 top-1.5 text-gray-400" />
                    </div>
                    {searchTerm && !newFmea.ID_MODO_PADRAO && (
                      <div className="absolute z-10 w-full bg-white border rounded shadow-lg max-h-40 overflow-y-auto mt-1">
                        {filteredModos.map(m => (
                          <div
                            key={m.ID_MODO_PADRAO}
                            className="p-2 hover:bg-blue-50 cursor-pointer text-sm"
                            onClick={() => {
                              setNewFmea({ ...newFmea, ID_MODO_PADRAO: m.ID_MODO_PADRAO });
                              setSearchTerm(m.DESCRICAO_MODO);
                            }}
                          >
                            {m.DESCRICAO_MODO}
                          </div>
                        ))}
                        {filteredModos.length === 0 && (
                          <div className="p-2 text-gray-500 text-xs">Nenhum modo encontrado. Contate Admin.</div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Severidade ({newFmea.SEVERIDADE_S})</label>
                    <input
                      type="range" min="1" max="10"
                      className="w-full"
                      value={newFmea.SEVERIDADE_S}
                      onChange={e => setNewFmea({ ...newFmea, SEVERIDADE_S: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Ocorrência ({newFmea.OCORRENCIA_O})</label>
                    <input
                      type="range" min="1" max="10"
                      className="w-full"
                      value={newFmea.OCORRENCIA_O}
                      onChange={e => setNewFmea({ ...newFmea, OCORRENCIA_O: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Detecção ({newFmea.DETECCAO_D})</label>
                    <input
                      type="range" min="1" max="10"
                      className="w-full"
                      value={newFmea.DETECCAO_D}
                      onChange={e => setNewFmea({ ...newFmea, DETECCAO_D: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-2 flex flex-col items-center justify-center pb-1">
                    <span className="text-xs text-gray-500">NPR</span>
                    <div className={`font-bold text-lg px-2 rounded ${
                      npr >= 125 ? 'bg-red-100 text-red-600' : 
                      npr >= 80 ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'
                    }`}>
                      {npr}
                    </div>
                    <button 
                      onClick={handleAddFmea}
                      disabled={!newFmea.ID_MODO_PADRAO}
                      className="mt-1 w-full bg-green-600 text-white text-xs py-1 rounded hover:bg-green-700 disabled:opacity-50"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>
              </div>

              {/* FMEA List */}
              <div className="flex-1 overflow-y-auto p-0">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-500 font-medium border-b">
                    <tr>
                      <th className="p-3">Modo de Falha</th>
                      <th className="p-3 text-center">S</th>
                      <th className="p-3 text-center">O</th>
                      <th className="p-3 text-center">D</th>
                      <th className="p-3 text-center">NPR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {fmeas.map(fmea => (
                      <tr key={fmea.ID_FMEA} className={fmea.NPR_CALCULADO >= 125 ? 'bg-red-50' : ''}>
                        <td className="p-3 font-medium">
                          {fmea.tb_biblioteca_modos?.DESCRICAO_MODO}
                          {fmea.NPR_CALCULADO >= 125 && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                              <AlertTriangle className="w-3 h-3 mr-1" /> Crítico
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">{fmea.SEVERIDADE_S}</td>
                        <td className="p-3 text-center">{fmea.OCORRENCIA_O}</td>
                        <td className="p-3 text-center">{fmea.DETECCAO_D}</td>
                        <td className={`p-3 text-center font-bold ${
                          fmea.NPR_CALCULADO >= 125 ? 'text-red-600' : 
                          fmea.NPR_CALCULADO >= 80 ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {fmea.NPR_CALCULADO}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              Selecione um componente para configurar o FMEA
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
