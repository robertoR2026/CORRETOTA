import * as XLSX from 'xlsx';
import { AssetPosition, AssetType, QuoteData, RealizedSale, Transaction } from '../types';

/**
 * Normalizes Brazilian ticker to standard ticker string
 * e.g., PETR4 -> PETR4.SA if it matches Brazilian pattern, or keeps as is
 */
export function normalizeTicker(ticker: string): string {
  const clean = ticker.trim().toUpperCase();
  if (!clean) return '';
  return clean;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number, showSign = true): string {
  const sign = showSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2).replace('.', ',')}%`;
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
}

export interface CalculationResult {
  positions: AssetPosition[];
  realizedSales: RealizedSale[];
}

/**
 * Calculates Average Price (Preço Médio), Quantity, and Realized Gains chronologically
 */
export function calculatePositions(
  transactions: Transaction[],
  quotes: Record<string, QuoteData> = {}
): CalculationResult {
  // Sort transactions chronologically
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const tracker: Record<
    string,
    {
      ticker: string;
      assetType: AssetType;
      quantity: number;
      avgPrice: number;
      totalInvestedCost: number;
    }
  > = {};

  const realizedSales: RealizedSale[] = [];

  for (const tx of sorted) {
    const symbol = normalizeTicker(tx.ticker);
    if (!tracker[symbol]) {
      tracker[symbol] = {
        ticker: symbol,
        assetType: tx.assetType,
        quantity: 0,
        avgPrice: 0,
        totalInvestedCost: 0,
      };
    }

    const item = tracker[symbol];
    // Keep track of latest asset type set for symbol
    item.assetType = tx.assetType;

    if (tx.type === 'BUY') {
      const prevQty = item.quantity;
      const prevAvg = item.avgPrice;
      const buyQty = Number(tx.quantity);
      const buyPrice = Number(tx.price);
      const buyCosts = Number(tx.costs || 0);

      const totalBuyValue = buyQty * buyPrice + buyCosts;
      const newQty = prevQty + buyQty;
      const newAvg = (prevQty * prevAvg + totalBuyValue) / newQty;

      item.quantity = newQty;
      item.avgPrice = newAvg;
      item.totalInvestedCost = newQty * newAvg;
    } else if (tx.type === 'SELL') {
      const sellQty = Number(tx.quantity);
      const sellPrice = Number(tx.price);
      const sellCosts = Number(tx.costs || 0);

      // Realized profit calculation
      const avgAtSale = item.avgPrice;
      const grossProfit = sellQty * (sellPrice - avgAtSale) - sellCosts;

      realizedSales.push({
        id: tx.id,
        ticker: symbol,
        assetType: item.assetType,
        date: tx.date,
        quantitySold: sellQty,
        sellPrice: sellPrice,
        averagePrice: avgAtSale,
        costs: sellCosts,
        profit: grossProfit,
      });

      const newQty = Math.max(0, item.quantity - sellQty);
      item.quantity = newQty;
      if (newQty === 0) {
        item.avgPrice = 0;
        item.totalInvestedCost = 0;
      } else {
        item.totalInvestedCost = newQty * item.avgPrice;
      }
    }
  }

  // Active positions (quantity > 0)
  const activePositions: AssetPosition[] = [];
  let totalPortfolioValue = 0;

  // First pass: compute current prices and total portfolio value
  const rawPositions = Object.values(tracker)
    .filter(item => item.quantity > 0)
    .map(item => {
      // Find quote in Yahoo Finance map
      // Check symbol with or without .SA
      const withSA = item.ticker.includes('.') ? item.ticker : `${item.ticker}.SA`;
      const quote = quotes[item.ticker] || quotes[withSA] || quotes[item.ticker.toUpperCase()];

      const currentPrice = quote?.price ?? item.avgPrice;
      const totalInvested = item.quantity * item.avgPrice;
      const currentValue = item.quantity * currentPrice;
      const unrealizedProfitLoss = currentValue - totalInvested;
      const unrealizedProfitLossPct =
        totalInvested > 0 ? (unrealizedProfitLoss / totalInvested) * 100 : 0;

      totalPortfolioValue += currentValue;

      return {
        ticker: item.ticker,
        assetType: item.assetType,
        name: quote?.shortName || item.ticker,
        quantity: item.quantity,
        averagePrice: item.avgPrice,
        totalInvested,
        currentPrice,
        currentValue,
        unrealizedProfitLoss,
        unrealizedProfitLossPct,
        dayChange: quote?.change || 0,
        dayChangePercent: quote?.changePercent || 0,
        portfolioShare: 0,
        lastQuoteUpdate: quote?.updatedAt,
      };
    });

  // Second pass: compute portfolio share percentage
  const finalPositions = rawPositions.map(pos => ({
    ...pos,
    portfolioShare: totalPortfolioValue > 0 ? (pos.currentValue / totalPortfolioValue) * 100 : 0,
  }));

  return {
    positions: finalPositions,
    realizedSales,
  };
}

/**
 * Generate and download Excel (.xlsx) detailed monthly report
 */
export function exportMonthlyExcelReport(
  monthYear: string, // YYYY-MM
  transactions: Transaction[],
  positions: AssetPosition[],
  realizedSales: RealizedSale[]
) {
  const [yearStr, monthStr] = monthYear.split('-');
  const selectedYear = parseInt(yearStr, 10);
  const selectedMonth = parseInt(monthStr, 10);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const monthName = monthNames[selectedMonth - 1] || 'Geral';

  const wb = XLSX.utils.book_new();

  // 1. RESUMO DA CARTEIRA ATUAL
  const resumoData = positions.map(p => ({
    'Código/Ticker': p.ticker,
    'Nome / Empresa': p.name,
    'Categoria': p.assetType === 'STOCK' ? 'Ação' : p.assetType === 'FII' ? 'FII' : 'Outro',
    'Quantidade': p.quantity,
    'Preço Médio (R$)': Number(p.averagePrice.toFixed(2)),
    'Preço Atual (R$)': Number(p.currentPrice.toFixed(2)),
    'Total Investido (R$)': Number(p.totalInvested.toFixed(2)),
    'Valor Atual (R$)': Number(p.currentValue.toFixed(2)),
    'Lucro / Prejuízo (R$)': Number(p.unrealizedProfitLoss.toFixed(2)),
    'Rentabilidade (%)': Number(p.unrealizedProfitLossPct.toFixed(2)),
    '% na Carteira': Number(p.portfolioShare.toFixed(2)),
  }));

  const wsResumo = XLSX.utils.json_to_sheet(resumoData.length > 0 ? resumoData : [
    { 'Mensagem': 'Nenhum ativo em custódia registrado.' }
  ]);
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo da Carteira');

  // 2. LANÇAMENTOS DO MÊS SELECIONADO
  const monthTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getUTCFullYear() === selectedYear && (d.getUTCMonth() + 1) === selectedMonth;
  });

  const lancamentosData = monthTransactions.map(t => ({
    'Data': formatDateBR(t.date),
    'Ticker': t.ticker,
    'Categoria': t.assetType === 'STOCK' ? 'Ação' : t.assetType === 'FII' ? 'FII' : 'Outro',
    'Tipo': t.type === 'BUY' ? 'COMPRA' : 'VENDA',
    'Quantidade': t.quantity,
    'Preço Unitário (R$)': Number(t.price.toFixed(2)),
    'Taxas / Corretagem (R$)': Number(t.costs.toFixed(2)),
    'Valor Total (R$)': Number((t.quantity * t.price + (t.type === 'BUY' ? t.costs : -t.costs)).toFixed(2)),
    'Notas / Observações': t.notes || ''
  }));

  const wsLancamentos = XLSX.utils.json_to_sheet(lancamentosData.length > 0 ? lancamentosData : [
    { 'Mensagem': `Nenhum lançamento efetuado em ${monthName}/${selectedYear}` }
  ]);
  XLSX.utils.book_append_sheet(wb, wsLancamentos, `Operações ${monthName}`);

  // 3. VENDAS E RESULTADOS REALIZADOS NO MÊS
  const monthSales = realizedSales.filter(s => {
    const d = new Date(s.date);
    return d.getUTCFullYear() === selectedYear && (d.getUTCMonth() + 1) === selectedMonth;
  });

  const vendasData = monthSales.map(s => ({
    'Data da Venda': formatDateBR(s.date),
    'Ticker': s.ticker,
    'Qtd Vendida': s.quantitySold,
    'Preço de Venda (R$)': Number(s.sellPrice.toFixed(2)),
    'Preço Médio de Custo (R$)': Number(s.averagePrice.toFixed(2)),
    'Taxas (R$)': Number(s.costs.toFixed(2)),
    'Lucro/Prejuízo Realizado (R$)': Number(s.profit.toFixed(2))
  }));

  const wsVendas = XLSX.utils.json_to_sheet(vendasData.length > 0 ? vendasData : [
    { 'Mensagem': `Nenhuma venda realizada em ${monthName}/${selectedYear}` }
  ]);
  XLSX.utils.book_append_sheet(wb, wsVendas, 'Resultado de Vendas');

  // 4. HISTÓRICO COMPLETO DE OPERAÇÕES
  const historicoData = transactions.map(t => ({
    'Data': formatDateBR(t.date),
    'Ticker': t.ticker,
    'Categoria': t.assetType === 'STOCK' ? 'Ação' : t.assetType === 'FII' ? 'FII' : 'Outro',
    'Tipo Operação': t.type === 'BUY' ? 'COMPRA' : 'VENDA',
    'Quantidade': t.quantity,
    'Preço Unitário (R$)': Number(t.price.toFixed(2)),
    'Taxas (R$)': Number(t.costs.toFixed(2)),
    'Total Operação (R$)': Number((t.quantity * t.price).toFixed(2)),
    'Observações': t.notes || ''
  }));

  const wsHistorico = XLSX.utils.json_to_sheet(historicoData.length > 0 ? historicoData : [
    { 'Mensagem': 'Nenhum lançamento no histórico.' }
  ]);
  XLSX.utils.book_append_sheet(wb, wsHistorico, 'Histórico Completo');

  // Generate File Name
  const fileName = `Relatorio_Investimentos_${monthName}_${selectedYear}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
