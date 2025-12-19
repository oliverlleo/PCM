import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ShieldAlert } from 'lucide-react';

export const AuditPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    const { data } = await supabase
      .from('tb_audit_log')
      .select('*')
      .order('DATA_HORA', { ascending: false })
      .limit(100);
    setLogs(data || []);
    setLoading(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <ShieldAlert className="w-6 h-6" /> Logs de Auditoria
      </h1>

      <div className="bg-white rounded shadow overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Usuário</th>
              <th className="p-3">Tabela</th>
              <th className="p-3">Ação</th>
              <th className="p-3">Detalhes</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {logs.map(log => (
              <tr key={log.ID_LOG}>
                <td className="p-3">{new Date(log.DATA_HORA).toLocaleString()}</td>
                <td className="p-3">{log.USUARIO}</td>
                <td className="p-3">{log.TABELA_AFETADA}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${
                    log.CAMPO_ALTERADO === 'DELETED' ? 'bg-red-100 text-red-800' :
                    log.CAMPO_ALTERADO === 'INSERTED' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {log.CAMPO_ALTERADO}
                  </span>
                </td>
                <td className="p-3">
                  <details>
                    <summary className="cursor-pointer text-blue-600">Ver JSON</summary>
                    <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-x-auto max-w-md">
                      {log.VALOR_NOVO || log.VALOR_ANTIGO}
                    </pre>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
