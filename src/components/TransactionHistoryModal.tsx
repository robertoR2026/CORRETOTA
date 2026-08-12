import React, { useState } from 'react';
import { Transaction } from '../types';
import { formatDateBR, formatBRL } from '../utils/portfolio';
import { X, History, Trash2, Filter, Search, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface TransactionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
  onClearAllTransactions: () => void;
}

export const TransactionHistoryModal: React.FC<TransactionHistoryModalProps> = ({
  isOpen,
  onClose,
  transactions,
  onDeleteTransaction,
  onClearAllTransactions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicker, setSelectedTicker] = useState('ALL');

  if (!isOpen) return null;

  // Extract unique tickers
  const uniqueTickers = Array.from(new Set(transactions.map(t => t.ticker))).sort();

  const filtered = transactions.filter(t => {
    const matchesTicker = selectedTicker === 'ALL' || t.ticker === selectedTicker;
    const matchesSearch =
      t.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTicker && matchesSearch;
  });

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">
                Histórico de Lançamentos ({transactions.length})
              </h2>
              <p className="text-xs text-slate-400">
                Registro detalhado de compras e vendas efetuadas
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

        {/* Toolbar & Filters */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          
          <div className="flex items-center space-x-3">
            {/* Filter by Ticker */}
            <select
              value={selectedTicker}
              onChange={e => setSelectedTicker(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none"
            >
              <option value="ALL">Todos os Tickers</option>
              {uniqueTickers.map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar observação..."
                className="bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Clear All Button */}
          {transactions.length > 0 && (
            <button
              onClick={() => {
                if (
                  confirm(
                    'Atenção: deseja realmente apagar TODOS os lançamentos da carteira? Esta ação não pode ser desfeita.'
                  )
                ) {
                  onClearAllTransactions();
                }
              }}
              className="text-xs text-rose-400 hover:text-rose-300 font-medium px-3 py-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 transition flex items-center space-x-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar Histórico</span>
            </button>
          )}

        </div>

        {/* Modal Body Table */}
        <div className="p-6 overflow-y-auto flex-1">
          {sorted.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              Nenhum lançamento encontrado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Ativo</th>
                    <th className="py-2.5 px-3">Operação</th>
                    <th className="py-2.5 px-3 text-right">Qtd</th>
                    <th className="py-2.5 px-3 text-right">Preço Unit.</th>
                    <th className="py-2.5 px-3 text-right">Taxas</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3">Obs</th>
                    <th className="py-2.5 px-3 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {sorted.map(tx => {
                    const isBuy = tx.type === 'BUY';
                    const totalOp = tx.quantity * tx.price + (isBuy ? tx.costs : -tx.costs);

                    return (
                      <tr key={tx.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-3 px-3 text-slate-300 font-mono">
                          {formatDateBR(tx.date)}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-100 font-mono">
                          {tx.ticker}
                          <span className="ml-1 text-[10px] text-slate-400 uppercase">
                            ({tx.assetType === 'STOCK' ? 'Ação' : tx.assetType === 'FII' ? 'FII' : 'Outro'})
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                              isBuy
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            {isBuy ? (
                              <ArrowDownRight className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <ArrowUpRight className="w-3 h-3 text-rose-400" />
                            )}
                            <span>{isBuy ? 'COMPRA' : 'VENDA'}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-200">
                          {tx.quantity}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-300">
                          {formatBRL(tx.price)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-400">
                          {formatBRL(tx.costs)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-100">
                          {formatBRL(totalOp)}
                        </td>
                        <td className="py-3 px-3 text-slate-400 max-w-[150px] truncate">
                          {tx.notes || '-'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => onDeleteTransaction(tx.id)}
                            title="Excluir este lançamento"
                            className="p-1 text-slate-500 hover:text-rose-400 transition rounded hover:bg-slate-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
