import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ModoFalha } from '../types/reliability';
import { Book, Plus, Trash2 } from 'lucide-react';

export const LibraryPage: React.FC = () => {
  const [modos, setModos] = useState<ModoFalha[]>([]);
  const [loading, setLoading] = useState(true);
  const [newModo, setNewModo] = useState({
    descricao_modo: '',
    categoria_tecnica: 'MECANICA'
  });

  useEffect(() => {
    fetchModos();
  }, []);

  const fetchModos = async () => {
    const { data } = await supabase.from('tb_biblioteca_modos').select('*').order('descricao_modo');
    setModos(data || []);
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase.from('tb_biblioteca_modos').insert([{
      ...newModo,
      criado_por: 'USER' // Mocked user
    }]).select();

    if (error) {
      alert('Erro: ' + error.message);
    } else {
      setModos([...modos, data[0]].sort((a, b) => a.descricao_modo.localeCompare(b.descricao_modo)));
      setNewModo({ descricao_modo: '', categoria_tecnica: 'MECANICA' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza? Isso pode afetar FMEAs existentes.')) return;
    const { error } = await supabase.from('tb_biblioteca_modos').delete().eq('id_modo_padrao', id);
    if (error) alert('Erro ao deletar (provavelmente em uso): ' + error.message);
    else setModos(modos.filter(m => m.id_modo_padrao !== id));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Book className="w-6 h-6" /> Biblioteca Global de Modos de Falha
      </h1>

      <div className="bg-white p-4 rounded shadow mb-6 border border-gray-200">
        <h2 className="font-semibold mb-4">Adicionar Novo Modo Padrão</h2>
        <form onSubmit={handleCreate} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700">Descrição Única</label>
            <input
              type="text" required
              className="mt-1 block w-full border rounded p-2"
              value={newModo.descricao_modo}
              onChange={e => setNewModo({ ...newModo, descricao_modo: e.target.value })}
              placeholder="Ex: Desgaste Prematuro"
            />
          </div>
          <div className="w-48">
            <label className="block text-sm font-medium text-gray-700">Categoria</label>
            <select
              className="mt-1 block w-full border rounded p-2"
              value={newModo.categoria_tecnica}
              onChange={e => setNewModo({ ...newModo, categoria_tecnica: e.target.value as any })}
            >
              {['MECANICA', 'ELETRICA', 'HIDRAULICA', 'PNEUMATICA', 'INSTRUMENTACAO', 'CIVIL', 'SOFTWARE', 'OPERACIONAL'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </form>
      </div>

      <div className="bg-white rounded shadow border border-gray-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-500 font-medium border-b">
            <tr>
              <th className="p-4">Descrição</th>
              <th className="p-4">Categoria</th>
              <th className="p-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {modos.map(modo => (
              <tr key={modo.id_modo_padrao} className="hover:bg-gray-50">
                <td className="p-4 font-medium">{modo.descricao_modo}</td>
                <td className="p-4">
                  <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded">
                    {modo.categoria_tecnica}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button onClick={() => handleDelete(modo.id_modo_padrao)} className="text-gray-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
