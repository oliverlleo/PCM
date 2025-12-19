import Papa from 'papaparse';
import { supabase } from '../lib/supabase';

export const ImportService = {
  parseAssetsCSV: (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => resolve(results.data),
        error: (error) => reject(error)
      });
    });
  },

  validateAssetHeaders: (data: any[]) => {
    if (data.length === 0) return false;
    const headers = Object.keys(data[0]);
    const required = ['TAG_SISTEMA', 'NOME_ATIVO', 'DATA_INSTALACAO', 'AREA_OPERACIONAL'];
    return required.every(h => headers.includes(h));
  },

  importAssets: async (data: any[]) => {
    // Transform data if needed (e.g. dates)
    const formatted = data.map(row => ({
      tag_sistema: row.TAG_SISTEMA,
      nome_ativo: row.NOME_ATIVO,
      data_instalacao: row.DATA_INSTALACAO, // Assuming YYYY-MM-DD
      area_operacional: row.AREA_OPERACIONAL,
      custo_hora_parada: parseFloat(row.CUSTO_HORA_PARADA || '0'),
      horas_operacao_dia: parseInt(row.HORAS_OPERACAO_DIA || '24')
    }));

    const { data: result, error } = await supabase.from('tb_ativos').insert(formatted).select();
    if (error) throw error;
    return result;
  }
};
