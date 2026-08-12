import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AssetPosition, AssetType, QuoteData, Transaction } from './types';
import { calculatePositions, formatBRL } from './utils/portfolio';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { AssetTable } from './components/AssetTable';
import { PortfolioCharts } from './components/PortfolioCharts';
import { TransactionFormModal } from './components/TransactionFormModal';
import { TransactionHistoryModal } from './components/TransactionHistoryModal';
import { ExcelExportModal } from './components/ExcelExportModal';
import {
  TrendingUp,
  PlusCircle,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Info
} from 'lucide-react';

const STORAGE_KEY = 'carteira_investimentos_transacoes_v1';

export default function App() {
  // Load initial transactions from LocalStorage
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading transactions from localStorage:', e);
    }
    return [];
  });

  const [quotes, setQuotes] = useState<Record<string, QuoteData>>({});
  const [isRefreshingQuotes, setIsRefreshingQuotes] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalTicker, setAddModalTicker] = useState('');
  const [addModalAssetType, setAddModalAssetType] = useState<AssetType>('STOCK');

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const [selectedChartAsset, setSelectedChartAsset] = useState<AssetPosition | null>(null);

  // Save transactions to LocalStorage whenever modified
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      console.error('Error saving transactions to localStorage:', e);
    }
  }, [transactions]);

  // Calculate current positions and realized sales from transactions + live quotes
  const { positions, realizedSales } = useMemo(() => {
    return calculatePositions(transactions, quotes);
  }, [transactions, quotes]);

  // Fetch Yahoo Finance Live Quotes
  const refreshQuotes = useCallback(async () => {
    // Get unique active tickers
    const uniqueTickers = Array.from(new Set(transactions.map(t => t.ticker.toUpperCase())));
    if (uniqueTickers.length === 0) return;

    setIsRefreshingQuotes(true);
    try {
      const symbolsQuery = uniqueTickers.join(',');
      const res = await fetch(`/api/quote?symbols=${encodeURIComponent(symbolsQuery)}`);
      const data = await res.json();

      if (data.success && data.quotes) {
        setQuotes(prev => ({
          ...prev,
          ...data.quotes
        }));
        const nowStr = new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setLastUpdated(nowStr);
      }
    } catch (e) {
      console.error('Error fetching live quotes:', e);
    } finally {
      setIsRefreshingQuotes(false);
    }
  }, [transactions]);

  // Automatically fetch live quotes when transactions change or ticker list changes
  useEffect(() => {
    if (transactions.length > 0) {
      refreshQuotes();
    }
  }, [transactions.length, refreshQuotes]);

  // Auto-refresh quotes every 60 seconds
  useEffect(() => {
    if (transactions.length === 0) return;
    const interval = setInterval(() => {
      refreshQuotes();
    }, 60000);
    return () => clearInterval(interval);
  }, [transactions.length, refreshQuotes]);

  // Add a new transaction
  const handleAddTransaction = (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...txData,
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setTransactions(prev => [...prev, newTx]);
  };

  // Delete a transaction
  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  // Clear all transactions
  const handleClearAllTransactions = () => {
    setTransactions([]);
    setQuotes({});
    setLastUpdated(null);
    setSelectedChartAsset(null);
  };

  // Quick launch modal for specific ticker
  const handleOpenAddForTicker = (ticker: string, assetType: AssetType) => {
    setAddModalTicker(ticker);
    setAddModalAssetType(assetType);
    setIsAddModalOpen(true);
  };

  // Load Demo Data Option (if user wants to quickly test)
  const handleLoadDemoData = () => {
    const today = new Date().toISOString().split('T')[0];
    const demoTxs: Transaction[] = [
      {
        id: 'demo_1',
        ticker: 'PETR4',
        assetType: 'STOCK',
        type: 'BUY',
        date: today,
        quantity: 100,
        price: 36.50,
        costs: 2.50,
        notes: 'Aporte de Exemplo PETR4',
        createdAt: new Date().toISOString()
      },
      {
        id: 'demo_2',
        ticker: 'VALE3',
        assetType: 'STOCK',
        type: 'BUY',
        date: today,
        quantity: 50,
        price: 58.20,
        costs: 2.50,
        notes: 'Aporte de Exemplo VALE3',
        createdAt: new Date().toISOString()
      },
      {
        id: 'demo_3',
        ticker: 'MXRF11',
        assetType: 'FII',
        type: 'BUY',
        date: today,
        quantity: 200,
        price: 9.80,
        costs: 1.00,
        notes: 'Aporte de Exemplo MXRF11',
        createdAt: new Date().toISOString()
      }
    ];
    setTransactions(demoTxs);
  };

  // Portfolio Summary Calculations
  const summary = useMemo(() => {
    let totalInvested = 0;
    let currentValue = 0;
    let totalDayChange = 0;

    let stocksInvested = 0;
    let stocksCurrentValue = 0;

    let fiisInvested = 0;
    let fiisCurrentValue = 0;

    positions.forEach(p => {
      totalInvested += p.totalInvested;
      currentValue += p.currentValue;
      totalDayChange += (p.dayChange * p.quantity);

      if (p.assetType === 'STOCK') {
        stocksInvested += p.totalInvested;
        stocksCurrentValue += p.currentValue;
      } else if (p.assetType === 'FII') {
        fiisInvested += p.totalInvested;
        fiisCurrentValue += p.currentValue;
      }
    });

    const totalProfitLoss = currentValue - totalInvested;
    const totalProfitLossPct = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;
    const totalDayChangePct = currentValue > 0 ? (totalDayChange / currentValue) * 100 : 0;

    const realizedProfitTotal = realizedSales.reduce((acc, s) => acc + s.profit, 0);

    return {
      totalInvested,
      currentValue,
      totalProfitLoss,
      totalProfitLossPct,
      totalDayChange,
      totalDayChangePct,
      stocksInvested,
      stocksCurrentValue,
      fiisInvested,
      fiisCurrentValue,
      realizedProfitTotal,
    };
  }, [positions, realizedSales]);

  const stocksCount = positions.filter(p => p.assetType === 'STOCK').length;
  const fiisCount = positions.filter(p => p.assetType === 'FII').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-slate-950">
      
      {/* App Header Bar */}
      <Header
        onOpenAddModal={() => {
          setAddModalTicker('');
          setAddModalAssetType('STOCK');
          setIsAddModalOpen(true);
        }}
        onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onRefreshQuotes={refreshQuotes}
        isRefreshing={isRefreshingQuotes}
        lastUpdated={lastUpdated}
        totalAssetsCount={positions.length}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Top Summary Metrics Cards */}
        <SummaryCards
          summary={summary}
          totalAssetsCount={positions.length}
          stocksCount={stocksCount}
          fiisCount={fiisCount}
        />

        {/* Empty state shortcut helper when portfolio is empty */}
        {positions.length === 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-200 text-sm">
                  Comece a montar sua carteira
                </h3>
                <p className="text-xs text-slate-400">
                  Cadastre suas Ações ou FIIs para calcular o Preço Médio e acompanhar lucros/prejuízos em tempo real via Yahoo Finance.
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={handleLoadDemoData}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
              >
                Carregar Dados de Exemplo
              </button>
              <button
                onClick={() => {
                  setAddModalTicker('');
                  setIsAddModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md transition flex items-center space-x-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Novo Lançamento</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Active Position Assets Table */}
        <AssetTable
          positions={positions}
          onOpenAddModalForTicker={handleOpenAddForTicker}
          onSelectChartAsset={setSelectedChartAsset}
          isRefreshing={isRefreshingQuotes}
        />

        {/* Interactive Charts Section */}
        {positions.length > 0 && (
          <PortfolioCharts
            positions={positions}
            selectedChartAsset={selectedChartAsset}
            onSelectChartAsset={setSelectedChartAsset}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Dados financeiros integrados via API do Yahoo Finance</span>
          </div>
          <div>
            <span>Carteira de Investimentos &bull; Exportação em Planilha Excel (.xlsx)</span>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      <TransactionFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddTransaction={handleAddTransaction}
        initialTicker={addModalTicker}
        initialAssetType={addModalAssetType}
      />

      <TransactionHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        transactions={transactions}
        onDeleteTransaction={handleDeleteTransaction}
        onClearAllTransactions={handleClearAllTransactions}
      />

      <ExcelExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        transactions={transactions}
        positions={positions}
        realizedSales={realizedSales}
      />

    </div>
  );
}
