export interface ModoFalha {
  id_modo_padrao: string;
  descricao_modo: string;
  categoria_tecnica: 'MECANICA' | 'ELETRICA' | 'HIDRAULICA' | 'PNEUMATICA' | 'INSTRUMENTACAO' | 'CIVIL' | 'SOFTWARE' | 'OPERACIONAL';
  data_criacao?: string;
  criado_por?: string;
}

export interface Ativo {
  id_ativo: string;
  tag_sistema: string;
  nome_ativo: string;
  data_instalacao: string;
  centro_custo?: string;
  area_operacional?: string;
  custo_hora_parada: number;
  status_ativo: 'OPERACIONAL' | 'EM_FALHA' | 'MANUTENCAO_PROGRAMADA' | 'DESATIVADO';
  horas_operacao_dia: number;
  created_at?: string;
  updated_at?: string;
}

export interface Componente {
  id_componente: string;
  id_ativo: string;
  nome_componente: string;
  is_critical: boolean;
  is_active: boolean;
  // Joins
  tb_ativos?: Ativo;
}

export interface FMEA {
  id_fmea: string;
  id_componente: string;
  id_modo_padrao: string;
  severidade_s: number;
  ocorrencia_o: number;
  deteccao_d: number;
  npr_calculado: number;
  data_revisao?: string;
  revisado_por?: string;
  // Joins
  tb_componentes?: Componente;
  tb_biblioteca_modos?: ModoFalha;
}

export interface Evento {
  id_evento: string;
  id_fmea_vinculado: string;
  data_inicio: string;
  data_fim?: string;
  downtime_horas?: number;
  custo_pecas: number;
  custo_mo: number;
  hh_total: number;
  tipo_evento: 'FALHA_FUNCIONAL' | 'FALHA_POTENCIAL' | 'PREVENTIVA' | 'MELHORIA';
  is_outlier: boolean;
  observacoes?: string;
  // Joins
  tb_fmea_master?: FMEA;
}

export interface RCA {
  id_rca: string;
  id_evento: string;
  metodologia: string;
  dados_analise: any; // JSONB
  causa_raiz_texto: string;
  validado_por?: string;
  // Joins
  tb_eventos?: Evento;
}

export interface PlanoAcao {
  id_acao: string;
  id_origem: string;
  tipo_origem: 'RCA' | 'FMEA';
  descricao_acao: string;
  responsavel?: string;
  prazo_limite?: string;
  status_acao: string;
  data_conclusao?: string;
  npr_inicial?: number;
  npr_final?: number;
  eficacia_percentual?: number;
}
