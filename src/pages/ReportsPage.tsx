import React from 'react';
import { ReportService } from '../services/reportService';
import { FileText, Download } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <FileText className="w-6 h-6" /> Relatórios Gerenciais
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded shadow border border-gray-200">
          <h2 className="font-bold text-lg mb-2">Bad Actors (Top Ofensores)</h2>
          <p className="text-gray-600 mb-4">Lista de ativos ordenados por maior tempo de parada acumulado.</p>
          <button
            onClick={() => ReportService.generateBadActorsPDF()}
            className="bg-red-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-red-700"
          >
            <Download className="w-4 h-4" /> Baixar PDF
          </button>
        </div>

        <div className="bg-white p-6 rounded shadow border border-gray-200">
          <h2 className="font-bold text-lg mb-2">Relatório Financeiro</h2>
          <p className="text-gray-600 mb-4">Consolidado de custos de Peças e Mão de Obra.</p>
          <button
            onClick={() => ReportService.generateFinancialPDF()}
            className="bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-green-700"
          >
            <Download className="w-4 h-4" /> Baixar PDF
          </button>
        </div>
      </div>
    </div>
  );
};
