import React, { useState } from 'react';
import { AssetPosition, RealizedSale, Transaction } from '../types';
import { exportMonthlyExcelReport } from '../utils/portfolio';
import { X, FileSpreadsheet, Download, Calendar, CheckCircle2 } from 'lucide-react';

interface ExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  positions: AssetPosition[];
  realizedSales: RealizedSale[];
}

export const ExcelExportModal: React.FC<ExcelExportModalProps> = ({
  isOpen,
  onClose,
  transactions,
  positions,
  realizedSales,
}) => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1; // 1-12

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);

  if (!isOpen) return null;

  const months = [
    { value: 1, label: '01 - Janeiro' },
    { value: 2, label: '02 - Fevereiro' },
    { value: 3, label: '03 - Março' },
    { value: 4, label: '04 - Abril' },
    { value: 5, label: '05 - Maio' },
    { value: 6, label: '06 - Junho' },
    { value: 7, label: '07 - Julho' },
    { value: 8, label: '08 - Agosto' },
    { value: 9, label: '09 - Setembro' },
    { value: 10, label: '10 - Outubro' },
    { value: 11, label: '11 - Novembro' },
    { value: 12, label: '12 - Dezembro' },
  ];

  // Calculate operations count in selected month
  const monthOps = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getUTCFullYear() === selectedYear && (d.getUTCMonth() + 1) === selectedMonth;
  });

  const monthSalesCount = realizedSales.filter(s => {
    const d = new Date(s.date);
    return d.getUTCFullYear() === selectedYear && (d.getUTCMonth() + 1) === selectedMonth;
  }).length;

  const handleExport = () => {
    const monthFormatted = selectedMonth < 10 ? `0${selectedMonth}` : `${selectedMonth}`;
    const monthYear = `${selectedYear}-${monthFormatted}`;
    exportMonthlyExcelReport(monthYear, transactions, positions, realizedSales);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Relatório em Excel</h2>
              <p className="text-xs text-slate-400">
                Exportação mensal em planilha Excel (.xlsx)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Selecione o Mês do Relatório
            </label>
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
            >
              {months.map(m => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Ano
            </label>
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
            >
              {[2026, 2025, 2024, 2023, 2022].map(y => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Month Stats Summary Preview */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-2 text-xs">
            <div className="font-semibold text-slate-300 flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>Resumo do Período Selecionado:</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Lançamentos no Mês:</span>
              <span className="font-bold text-slate-200">{monthOps.length} operações</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Vendas com Lucro Realizado:</span>
              <span className="font-bold text-slate-200">{monthSalesCount} vendas</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Custódia Atual da Carteira:</span>
              <span className="font-bold text-slate-200">{positions.length} ativos em custódia</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleExport}
              className="w-full py-3 px-4 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 transition flex items-center justify-center space-x-2"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Planilha Excel (.xlsx)</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
