import React, { useState, useEffect } from 'react';
import { AssetPosition } from '../types';
import { formatBRL, formatPercent } from '../utils/portfolio';
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Legend
} from 'recharts';
import { PieChart, BarChart2, LineChart as LineChartIcon, Loader2, Calendar } from 'lucide-react';

interface PortfolioChartsProps {
  positions: AssetPosition[];
  selectedChartAsset: AssetPosition | null;
  onSelectChartAsset: (asset: AssetPosition | null) => void;
}

const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#6366f1'];

export const PortfolioCharts: React.FC<PortfolioChartsProps> = ({
  positions,
  selectedChartAsset,
  onSelectChartAsset,
}) => {
  const [activeTab, setActiveTab] = useState<'DISTRIBUTION' | 'PROFIT' | 'COMPARE' | 'HISTORY'>('DISTRIBUTION');
  const [historyTimeframe, setHistoryTimeframe] = useState<'1m' | '3m' | '6m' | '1y'>('1y');
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Auto switch to History tab if an asset is selected from table
  useEffect(() => {
    if (selectedChartAsset) {
      setActiveTab('HISTORY');
    } else if (positions.length > 0 && !selectedChartAsset) {
      onSelectChartAsset(positions[0]);
    }
  }, [selectedChartAsset, positions]);

  // Fetch Yahoo Finance history for selected asset
  useEffect(() => {
    if (selectedChartAsset && activeTab === 'HISTORY') {
      fetchAssetHistory(selectedChartAsset.ticker, historyTimeframe);
    }
  }, [selectedChartAsset, historyTimeframe, activeTab]);

  const fetchAssetHistory = async (symbol: string, range: string) => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const res = await fetch(`/api/history/${encodeURIComponent(symbol)}?range=${range}`);
      const data = await res.json();
      if (data.success && data.data) {
        setHistoryData(data.data);
      } else {
        setHistoryError('Histórico indisponível no Yahoo Finance para este código.');
      }
    } catch (e) {
      console.error('Fetch history error:', e);
      setHistoryError('Erro ao carregar dados do gráfico.');
    } finally {
      setIsLoadingHistory(false);
    }
  };

  if (positions.length === 0) return null;

  // Prepare Distribution Data
  const distributionData = positions.map(p => ({
    name: p.ticker,
    value: p.currentValue,
    type: p.assetType,
  }));

  // Category Distribution (Ações vs FIIs)
  const categoryMap: Record<string, number> = {};
  positions.forEach(p => {
    const label = p.assetType === 'STOCK' ? 'Ações' : p.assetType === 'FII' ? 'FIIs' : 'Outros';
    categoryMap[label] = (categoryMap[label] || 0) + p.currentValue;
  });
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

  // Profit/Loss per asset
  const profitLossData = positions.map(p => ({
    ticker: p.ticker,
    profit: Number(p.unrealizedProfitLoss.toFixed(2)),
    pct: Number(p.unrealizedProfitLossPct.toFixed(2)),
  }));

  // Compare Invested vs Current
  const compareData = positions.map(p => ({
    ticker: p.ticker,
    Investido: Number(p.totalInvested.toFixed(2)),
    Atual: Number(p.currentValue.toFixed(2)),
  }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg p-6 mb-8">
      
      {/* Chart Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-6 border-b border-slate-800">
        
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
            <BarChart2 className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-slate-100">
            Gráficos & Análises da Carteira
          </h3>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('DISTRIBUTION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'DISTRIBUTION'
                ? 'bg-slate-800 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PieChart className="w-3.5 h-3.5 text-teal-400" />
            <span>Alocação</span>
          </button>

          <button
            onClick={() => setActiveTab('PROFIT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'PROFIT'
                ? 'bg-slate-800 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Lucro / Prejuízo</span>
          </button>

          <button
            onClick={() => setActiveTab('COMPARE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'COMPARE'
                ? 'bg-slate-800 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Investido vs Atual</span>
          </button>

          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'HISTORY'
                ? 'bg-slate-800 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LineChartIcon className="w-3.5 h-3.5 text-purple-400" />
            <span>Cotação Yahoo</span>
          </button>
        </div>

      </div>

      {/* CHART CONTENT VIEWS */}
      <div className="h-80 w-full">
        
        {/* 1. DISTRIBUTION CHART */}
        {activeTab === 'DISTRIBUTION' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full items-center">
            
            {/* Asset Pie */}
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                Alocação por Ativo
              </span>
              <ResponsiveContainer width="100%" height={240}>
                <RePieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [formatBRL(val), 'Valor Atual']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }}
                  />
                </RePieChart>
              </ResponsiveContainer>
            </div>

            {/* Category Pie (Ações vs FIIs) */}
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                Alocação por Categoria (Ações vs FIIs)
              </span>
              <ResponsiveContainer width="100%" height={240}>
                <RePieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill="#8b5cf6" />
                    <Cell fill="#f59e0b" />
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [formatBRL(val), 'Valor Total']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
                </RePieChart>
              </ResponsiveContainer>
            </div>

          </div>
        )}

        {/* 2. PROFIT / LOSS CHART */}
        {activeTab === 'PROFIT' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={profitLossData} margin={{ top: 10, right: 30, left: 20, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="ticker" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                tickFormatter={val => `R$ ${val}`}
              />
              <Tooltip
                formatter={(val: number) => [formatBRL(val), 'Lucro / Prejuízo']}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }}
              />
              <Bar dataKey="profit" radius={[6, 6, 0, 0]}>
                {profitLossData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.profit >= 0 ? '#10b981' : '#f43f5e'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* 3. COMPARE INVESTED VS CURRENT */}
        {activeTab === 'COMPARE' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compareData} margin={{ top: 10, right: 30, left: 20, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="ticker" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                tickFormatter={val => `R$ ${val}`}
              />
              <Tooltip
                formatter={(val: number) => [formatBRL(val), '']}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }}
              />
              <Legend verticalAlign="top" wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
              <Bar dataKey="Investido" fill="#64748b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Atual" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* 4. HISTORICAL QUOTE LINE CHART */}
        {activeTab === 'HISTORY' && (
          <div className="flex flex-col h-full">
            
            {/* Controls Bar for History */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-400 font-medium">Ativo:</span>
                <select
                  value={selectedChartAsset?.ticker || ''}
                  onChange={e => {
                    const found = positions.find(p => p.ticker === e.target.value);
                    if (found) onSelectChartAsset(found);
                  }}
                  className="bg-slate-950 border border-slate-800 text-emerald-400 font-mono font-bold text-xs rounded-lg px-2.5 py-1 focus:outline-none"
                >
                  {positions.map(p => (
                    <option key={p.ticker} value={p.ticker}>
                      {p.ticker} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Range selector: 1M, 3M, 6M, 1Y */}
              <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                {(['1m', '3m', '6m', '1y'] as const).map(range => (
                  <button
                    key={range}
                    onClick={() => setHistoryTimeframe(range)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase transition ${
                      historyTimeframe === range
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 relative">
              {isLoadingHistory ? (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                  <span className="ml-2 text-xs text-slate-400">
                    Buscando cotações históricas no Yahoo Finance...
                  </span>
                </div>
              ) : historyError ? (
                <div className="flex items-center justify-center h-full text-xs text-slate-400">
                  {historyError}
                </div>
              ) : historyData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-xs text-slate-400">
                  Selecione um ativo para visualizar o histórico de preço.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData} margin={{ top: 5, right: 20, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="formattedDate"
                      stroke="#64748b"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <YAxis
                      stroke="#64748b"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      domain={['auto', 'auto']}
                      tickFormatter={val => `R$ ${val}`}
                    />
                    <Tooltip
                      formatter={(val: number) => [formatBRL(val), 'Preço Fechamento']}
                      labelFormatter={(label, items) => `Data: ${items?.[0]?.payload?.date || label}`}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="close"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 6, fill: '#10b981', stroke: '#022c22' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

          </div>
        )}

      </div>

    </div>
  );
};
