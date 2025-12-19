import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Ativo } from '../types/reliability';
import { Link } from 'react-router-dom';
import { Plus, Factory, Upload, Search, Filter, Calendar, DollarSign, Clock } from 'lucide-react';
import { ImportService } from '../services/importService';

export const AssetsPage: React.FC = () => {
  const [ativos, setAtivos] = useState<Ativo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newAtivo, setNewAtivo] = useState<Partial<Ativo>>({
    tag_sistema: '',
    nome_ativo: '',
    data_instalacao: '',
    area_operacional: '',
    custo_hora_parada: 0,
    horas_operacao_dia: 24,
    status_ativo: 'OPERACIONAL'
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchAtivos();
  }, []);

  const fetchAtivos = async () => {
    const { data, error } = await supabase.from('tb_ativos').select('*').order('tag_sistema');
    if (error) console.error('Error fetching ativos:', error);
    else setAtivos(data || []);
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    if (newAtivo.data_instalacao! > today) {
      alert('Data de instalação não pode ser futura!');
      return;
    }

    const { data, error } = await supabase.from('tb_ativos').insert([newAtivo]).select();
    if (error) {
      alert('Erro ao criar ativo: ' + error.message);
    } else {
      setAtivos([...ativos, data[0]]);
      setShowForm(false);
      setNewAtivo({
        tag_sistema: '',
        nome_ativo: '',
        data_instalacao: '',
        area_operacional: '',
        custo_hora_parada: 0,
        horas_operacao_dia: 24,
        status_ativo: 'OPERACIONAL'
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await ImportService.parseAssetsCSV(file);
      if (!ImportService.validateAssetHeaders(data)) {
        alert('CSV Inválido! Headers obrigatórios: tag_sistema, nome_ativo, data_instalacao, area_operacional');
        return;
      }
      await ImportService.importAssets(data);
      alert('Importação concluída com sucesso!');
      fetchAtivos();
    } catch (error: any) {
      alert('Erro na importação: ' + error.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Factory className="w-6 h-6 text-indigo-600" />
            Gestão de Ativos
          </h2>
          <p className="text-slate-600 mt-1">Gerencie seus ativos, custos e parâmetros operacionais</p>
        </div>
        <div className="flex gap-3">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".csv"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary flex items-center gap-2"
          >
            <Upload className="w-4 h-4" /> Importar CSV
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Novo Ativo
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card animate-fade-in">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Novo Ativo</h3>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tag Sistema</label>
                <input
                  type="text" required
                  className="input-field"
                  value={newAtivo.tag_sistema}
                  onChange={e => setNewAtivo({ ...newAtivo, tag_sistema: e.target.value })}
                  placeholder="Ex: TR-001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome Ativo</label>
                <input
                  type="text" required
                  className="input-field"
                  value={newAtivo.nome_ativo}
                  onChange={e => setNewAtivo({ ...newAtivo, nome_ativo: e.target.value })}
                  placeholder="Ex: Transportador"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data Instalação</label>
                <input
                  type="date" required
                  max={new Date().toISOString().split('T')[0]}
                  className="input-field"
                  value={newAtivo.data_instalacao}
                  onChange={e => setNewAtivo({ ...newAtivo, data_instalacao: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Área Operacional</label>
                <input
                  type="text"
                  className="input-field"
                  value={newAtivo.area_operacional}
                  onChange={e => setNewAtivo({ ...newAtivo, area_operacional: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Custo Hora Parada (R$)</label>
                <input
                  type="number" step="0.01"
                  className="input-field"
                  value={newAtivo.custo_hora_parada}
                  onChange={e => setNewAtivo({ ...newAtivo, custo_hora_parada: parseFloat(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Horas Operação/Dia</label>
                <input
                  type="number" min="1" max="24"
                  className="input-field"
                  value={newAtivo.horas_operacao_dia}
                  onChange={e => setNewAtivo({ ...newAtivo, horas_operacao_dia: parseInt(e.target.value) })}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Salvar Ativo
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ativos.map(ativo => (
            <Link key={ativo.id_ativo} to={`/assets/${ativo.id_ativo}`} className="group">
              <div className="card h-full hover:border-indigo-200 hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-mono mb-2 ${
                      ativo.status_ativo === 'OPERACIONAL' 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}>
                      {ativo.tag_sistema}
                    </span>
                    <h3 className="font-semibold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {ativo.nome_ativo}
                    </h3>
                    <p className="text-sm text-slate-500">{ativo.area_operacional}</p>
                  </div>
                </div>
                
                <div className="border-t border-slate-100 pt-4 mt-auto space-y-2">
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>Instalado</span>
                    </div>
                    <span className="font-medium text-slate-700">{new Date(ativo.data_instalacao).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                      <span>Custo/h</span>
                    </div>
                    <span className="font-medium text-slate-700">R$ {ativo.custo_hora_parada}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
