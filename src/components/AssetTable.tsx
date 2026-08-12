import React, { useState } from 'react';
import { AssetPosition, AssetType } from '../types';
import { formatBRL, formatPercent } from '../utils/portfolio';
import {
  TrendingUp,
  TrendingDown,
  LineChart,
  Plus,
  Search,
  Building2,
  PieChart,
  ArrowUpDown,
  Filter,
  Sparkles,
  Info
} from 'lucide-react';

interface AssetTableProps {
  positions: AssetPosition[];
  onOpenAddModalForTicker: (ticker: string, assetType: AssetType) => void;
  onSelectChartAsset: (position: AssetPosition) => void;
  isRefreshing: boolean;
}

type SortField = 'ticker' | 'currentValue' | 'unrealizedProfitLoss' | 'unrealizedProfitLossPct' | 'dayChangePercent' | 'portfolioShare';

export const AssetTable: React.FC<AssetTableProps> = ({
  positions,
  onOpenAddModalForTicker,
  onSelectChartAsset,
  isRefreshing,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | 'STOCK' | 'FII'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('currentValue');
  const [sortAsc, setSortAsc] = useState(false);

  const filteredPositions = positions.filter(pos => {
    const matchesType =
      filterType === 'ALL'
        ? true
        : filterType === 'STOCK'
        ? pos.assetType === 'STOCK'
        : pos.assetType === 'FII';

    const matchesSearch =
      pos.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pos.name.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesType && matchesSearch;
  });

  const sortedPositions = [...filteredPositions].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    if (typeof aVal === 'string') {
      return sortAsc
        ? (aVal as string).localeCompare(bVal as string)
        : (bVal as string).localeCompare(aVal as string);
    }
    return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const stocksCount = positions.filter(p => p.assetType === 'STOCK').length;
  const fiisCount = positions.filter(p => p.assetType === 'FII').length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg overflow-hidden mb-8">
      
      {/* Table Toolbar & Filters */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Category Tabs */}
        <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'ALL'
                ? 'bg-slate-800 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Todos ({positions.length})
          </button>
          <button
            onClick={() => setFilterType('STOCK')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'STOCK'
                ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Ações ({stocksCount})
          </button>
          <button
            onClick={() => setFilterType('FII')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'FII'
                ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            FIIs ({fiisCount})
          </button>
        </div>

        {/* Search Field */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar por ticker ou nome..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
          />
        </div>

      </div>

      {/* Main Table Content */}
      <div className="overflow-x-auto">
        {positions.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto mb-4 text-emerald-400 shadow-inner">
              <PieChart className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-200">
              Nenhum ativo cadastrado na carteira
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto mt-2 mb-6">
              Sua carteira está pronta. Faça o lançamento de suas Ações ou FIIs para começar a acompanhar seu preço médio e rentabilidade em tempo real com o Yahoo Finance!
            </p>
            <div className="inline-flex items-center space-x-2 bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-xl text-xs font-medium border border-emerald-500/20">
              <Info className="w-4 h-4" />
              <span>Apenas os ativos que você lançar serão exibidos aqui.</span>
            </div>
          </div>
        ) : sortedPositions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Nenhum ativo encontrado para o filtro "{searchQuery}".
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th
                  onClick={() => handleSort('ticker')}
                  className="py-3 px-4 cursor-pointer hover:text-slate-200"
                >
                  <div className="flex items-center space-x-1">
                    <span>Ativo</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3 text-right">Qtd</th>
                <th className="py-3 px-3 text-right">Preço Médio</th>
                <th className="py-3 px-3 text-right">Preço Atual (Yahoo)</th>
                <th
                  onClick={() => handleSort('currentValue')}
                  className="py-3 px-3 text-right cursor-pointer hover:text-slate-200"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Valor Atual</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('unrealizedProfitLoss')}
                  className="py-3 px-3 text-right cursor-pointer hover:text-slate-200"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Lucro / Prejuízo</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('dayChangePercent')}
                  className="py-3 px-3 text-right cursor-pointer hover:text-slate-200"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Var. Dia</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('portfolioShare')}
                  className="py-3 px-3 text-right cursor-pointer hover:text-slate-200"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>% Carteira</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {sortedPositions.map(pos => {
                const isProfit = pos.unrealizedProfitLoss >= 0;
                const isDayPositive = pos.dayChangePercent >= 0;

                return (
                  <tr
                    key={pos.ticker}
                    className="hover:bg-slate-800/40 transition group"
                  >
                    {/* Ativo */}
                    <td className="py-3.5 px-4 font-medium">
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                            pos.assetType === 'STOCK'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                          }`}
                        >
                          {pos.assetType === 'STOCK' ? 'AÇÃO' : 'FII'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-100 font-mono text-sm tracking-wide">
                            {pos.ticker}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                            {pos.name}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="py-3.5 px-3 text-right font-mono text-slate-200">
                      {pos.quantity.toLocaleString('pt-BR')}
                    </td>

                    {/* Preço Médio */}
                    <td className="py-3.5 px-3 text-right font-mono text-slate-300">
                      {formatBRL(pos.averagePrice)}
                    </td>

                    {/* Preço Atual Yahoo */}
                    <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-100">
                      {formatBRL(pos.currentPrice)}
                    </td>

                    {/* Valor Atual Total */}
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-100">
                      {formatBRL(pos.currentValue)}
                    </td>

                    {/* Lucro / Prejuízo */}
                    <td className="py-3.5 px-3 text-right">
                      <div
                        className={`font-mono font-bold ${
                          isProfit ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatBRL(pos.unrealizedProfitLoss)}
                      </div>
                      <div
                        className={`text-[10px] font-semibold ${
                          isProfit ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {formatPercent(pos.unrealizedProfitLossPct)}
                      </div>
                    </td>

                    {/* Var Dia */}
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                          isDayPositive
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {isDayPositive ? (
                          <TrendingUp className="w-3 h-3 mr-0.5" />
                        ) : (
                          <TrendingDown className="w-3 h-3 mr-0.5" />
                        )}
                        {formatPercent(pos.dayChangePercent)}
                      </span>
                    </td>

                    {/* % Carteira */}
                    <td className="py-3.5 px-3 text-right">
                      <div className="font-mono text-slate-300 text-xs font-semibold">
                        {pos.portfolioShare.toFixed(1)}%
                      </div>
                      <div className="w-16 bg-slate-950 rounded-full h-1.5 ml-auto mt-1 overflow-hidden border border-slate-800">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, pos.portfolioShare)}%` }}
                        />
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => onSelectChartAsset(pos)}
                          title="Ver Gráfico Histórico"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                        >
                          <LineChart className="w-3.5 h-3.5 text-teal-400" />
                        </button>
                        <button
                          onClick={() =>
                            onOpenAddModalForTicker(pos.ticker, pos.assetType)
                          }
                          title="Lançar nova operação para este ativo"
                          className="p-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-400 border border-emerald-800/80 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
};
