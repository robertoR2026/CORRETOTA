import React from 'react';
import { PortfolioSummary } from '../types';
import { formatBRL, formatPercent } from '../utils/portfolio';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart,
  CalendarCheck
} from 'lucide-react';

interface SummaryCardsProps {
  summary: PortfolioSummary;
  totalAssetsCount: number;
  stocksCount: number;
  fiisCount: number;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  totalAssetsCount,
  stocksCount,
  fiisCount,
}) => {
  const isPositiveProfit = summary.totalProfitLoss >= 0;
  const isPositiveDay = summary.totalDayChange >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      
      {/* 1. PATRIMÔNIO ATUAL */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Patrimônio Atual
          </span>
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center text-teal-400 border border-teal-500/20">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <div className="text-2xl font-bold text-slate-100 tracking-tight">
            {formatBRL(summary.currentValue)}
          </div>
          <div className="mt-1 flex items-center space-x-2 text-xs">
            <span className="text-slate-400">Investido:</span>
            <span className="font-medium text-slate-300">{formatBRL(summary.totalInvested)}</span>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>{totalAssetsCount} ativos ({stocksCount} Ações, {fiisCount} FIIs)</span>
        </div>
      </div>

      {/* 2. LUCRO / PREJUÍZO FLUTUANTE */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Lucro / Prejuízo
          </span>
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              isPositiveProfit
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            {isPositiveProfit ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
          </div>
        </div>
        <div className="mt-2">
          <div
            className={`text-2xl font-bold tracking-tight ${
              isPositiveProfit ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatBRL(summary.totalProfitLoss)}
          </div>
          <div className="mt-1 flex items-center space-x-1.5 text-xs">
            <span
              className={`font-semibold px-1.5 py-0.5 rounded ${
                isPositiveProfit
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}
            >
              {formatPercent(summary.totalProfitLossPct)}
            </span>
            <span className="text-slate-400">vs Preço Médio</span>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>Resultado não realizado</span>
        </div>
      </div>

      {/* 3. VARIAÇÃO DO DIA (LIVE YAHOO) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Variação Hoje (Yahoo)
          </span>
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              isPositiveDay
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            {isPositiveDay ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
          </div>
        </div>
        <div className="mt-2">
          <div
            className={`text-2xl font-bold tracking-tight ${
              isPositiveDay ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatBRL(summary.totalDayChange)}
          </div>
          <div className="mt-1 flex items-center space-x-1.5 text-xs">
            <span
              className={`font-semibold px-1.5 py-0.5 rounded ${
                isPositiveDay
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-rose-500/10 text-rose-400'
              }`}
            >
              {formatPercent(summary.totalDayChangePct)}
            </span>
            <span className="text-slate-400">no dia</span>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>Oscilação diária do mercado</span>
        </div>
      </div>

      {/* 4. LUCRO REALIZADO COM VENDAS */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Lucro Realizado (Vendas)
          </span>
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <div
            className={`text-2xl font-bold tracking-tight ${
              summary.realizedProfitTotal >= 0 ? 'text-indigo-300' : 'text-rose-400'
            }`}
          >
            {formatBRL(summary.realizedProfitTotal)}
          </div>
          <div className="mt-1 flex items-center space-x-1.5 text-xs text-slate-400">
            <span>Ganhos de capital acumulados</span>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>Vendas efetuadas</span>
        </div>
      </div>

    </div>
  );
};
