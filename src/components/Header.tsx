import React from 'react';
import {
  TrendingUp,
  RefreshCw,
  FileSpreadsheet,
  PlusCircle,
  History,
  Building2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface HeaderProps {
  onOpenAddModal: () => void;
  onOpenHistoryModal: () => void;
  onOpenExportModal: () => void;
  onRefreshQuotes: () => void;
  isRefreshing: boolean;
  lastUpdated: string | null;
  totalAssetsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAddModal,
  onOpenHistoryModal,
  onOpenExportModal,
  onRefreshQuotes,
  isRefreshing,
  lastUpdated,
  totalAssetsCount,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand & Title */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-950/40">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-slate-100 tracking-tight leading-tight">
                Carteira de Ações & FIIs
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Yahoo Finance Live
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Preço Médio, Cotações em Tempo Real e Lucro/Prejuízo
            </p>
          </div>
        </div>

        {/* Live Quotes Status Indicator & Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          
          {/* Yahoo Finance Refresh Button */}
          <button
            onClick={onRefreshQuotes}
            disabled={isRefreshing || totalAssetsCount === 0}
            title={totalAssetsCount === 0 ? "Lançar ativos para atualizar cotações" : "Atualizar cotações do Yahoo Finance"}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
            <span className="hidden md:inline">
              {isRefreshing ? 'Atualizando...' : 'Atualizar Cotações'}
            </span>
          </button>

          {/* Last Updated Timestamp badge */}
          {lastUpdated && (
            <div className="hidden lg:flex items-center space-x-1 text-xs text-slate-400 bg-slate-950/60 px-2.5 py-1 rounded-md border border-slate-800/80">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Cotação: {lastUpdated}</span>
            </div>
          )}

          {/* History Button */}
          <button
            onClick={onOpenHistoryModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <History className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Lançamentos</span>
          </button>

          {/* Excel Export Button */}
          <button
            onClick={onOpenExportModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Exportar Excel</span>
          </button>

          {/* Add Transaction Button */}
          <button
            onClick={onOpenAddModal}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-900/30 transition transform active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Novo Lançamento</span>
          </button>

        </div>

      </div>
    </header>
  );
};
