import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to normalize Brazilian ticker symbols for Yahoo Finance
function normalizeSymbol(symbol: string): string {
  let clean = symbol.trim().toUpperCase();
  if (!clean) return clean;
  // If no dot and matches Brazilian stock/FII pattern (4 letters + digits, e.g. PETR4, MXRF11, VALE3, ITUB4)
  if (!clean.includes('.') && /^[A-Z]{4}[0-9]{1,2}[F]?$/.test(clean)) {
    return `${clean}.SA`;
  }
  return clean;
}

// Fetch headers to mimic a browser for Yahoo Finance
const yahooHeaders = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
};

// API Route: Batch or single quote search from Yahoo Finance
app.get('/api/quote', async (req, res) => {
  try {
    const rawSymbols = (req.query.symbols as string) || '';
    if (!rawSymbols) {
      return res.json({ success: true, quotes: {} });
    }

    const symbolList = rawSymbols
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const normalizedList = symbolList.map(s => normalizeSymbol(s));
    const quotesMap: Record<string, any> = {};

    // Use Yahoo Finance quote API
    const formattedSymbolsQuery = normalizedList.join(',');
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(formattedSymbolsQuery)}`;

    const response = await fetch(url, { headers: yahooHeaders });

    if (response.ok) {
      const data = await response.json();
      const result = data?.quoteResponse?.result || [];

      result.forEach((q: any) => {
        const symbolKey = q.symbol.toUpperCase();
        // Match back to original requested symbol if needed
        quotesMap[symbolKey] = {
          symbol: q.symbol,
          shortName: q.shortName || q.longName || q.symbol,
          price: q.regularMarketPrice ?? q.postMarketPrice ?? q.preMarketPrice ?? 0,
          currency: q.currency || 'BRL',
          change: q.regularMarketChange || 0,
          changePercent: q.regularMarketChangePercent || 0,
          previousClose: q.regularMarketPreviousClose || q.regularMarketPrice || 0,
          dayHigh: q.regularMarketDayHigh || 0,
          dayLow: q.regularMarketDayLow || 0,
          fiftyTwoWeekHigh: q.fiftyTwoWeekHigh || 0,
          fiftyTwoWeekLow: q.fiftyTwoWeekLow || 0,
          marketState: q.marketState || 'CLOSED',
          quoteType: q.quoteType || 'EQUITY',
          updatedAt: new Date().toISOString()
        };
      });
    }

    // Fallback strategy: for any symbol that didn't return data, try chart v8 API individually
    for (let i = 0; i < normalizedList.length; i++) {
      const sym = normalizedList[i];
      if (!quotesMap[sym]) {
        try {
          const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=1d`;
          const chartRes = await fetch(chartUrl, { headers: yahooHeaders });
          if (chartRes.ok) {
            const chartData = await chartRes.json();
            const meta = chartData?.chart?.result?.[0]?.meta;
            if (meta && meta.regularMarketPrice !== undefined) {
              quotesMap[sym] = {
                symbol: sym,
                shortName: meta.shortName || meta.symbol || sym,
                price: meta.regularMarketPrice || meta.chartPreviousClose || 0,
                currency: meta.currency || 'BRL',
                change: (meta.regularMarketPrice || 0) - (meta.chartPreviousClose || meta.previousClose || meta.regularMarketPrice || 0),
                changePercent: meta.chartPreviousClose ? (((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100) : 0,
                previousClose: meta.chartPreviousClose || meta.previousClose || meta.regularMarketPrice || 0,
                dayHigh: meta.dayHigh || meta.regularMarketPrice || 0,
                dayLow: meta.dayLow || meta.regularMarketPrice || 0,
                fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh || meta.regularMarketPrice || 0,
                fiftyTwoWeekLow: meta.fiftyTwoWeekLow || meta.regularMarketPrice || 0,
                marketState: 'REGULAR',
                quoteType: sym.endsWith('.SA') ? 'EQUITY' : 'EQUITY',
                updatedAt: new Date().toISOString()
              };
            }
          }
        } catch (e) {
          console.error(`Error fetching fallback chart quote for ${sym}:`, e);
        }
      }
    }

    // Create mapping for original requested symbols so frontend can locate them
    const finalResponse: Record<string, any> = {};
    symbolList.forEach((orig, idx) => {
      const norm = normalizedList[idx];
      const foundData = quotesMap[norm] || quotesMap[orig.toUpperCase()];
      if (foundData) {
        finalResponse[orig.toUpperCase()] = foundData;
        finalResponse[norm] = foundData;
      }
    });

    return res.json({ success: true, quotes: finalResponse });
  } catch (error: any) {
    console.error('Yahoo Finance API Error:', error);
    return res.status(500).json({ success: false, error: error?.message || 'Failed to fetch stock prices' });
  }
});

// API Route: Ticker Auto-Complete search from Yahoo Finance
app.get('/api/search', async (req, res) => {
  try {
    const query = (req.query.q as string) || '';
    if (!query || query.trim().length < 1) {
      return res.json({ results: [] });
    }

    const cleanQuery = query.trim();
    const searchUrl = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(cleanQuery)}&quotesCount=8&newsCount=0`;
    const response = await fetch(searchUrl, { headers: yahooHeaders });

    if (!response.ok) {
      return res.json({ results: [] });
    }

    const data = await response.json();
    const quotes = data?.quotes || [];

    const results = quotes.map((q: any) => ({
      symbol: q.symbol,
      shortname: q.shortname || q.longname || q.symbol,
      type: q.quoteType,
      exchange: q.exchDisp || q.exchange,
    }));

    return res.json({ results });
  } catch (error) {
    console.error('Yahoo Finance Search error:', error);
    return res.json({ results: [] });
  }
});

// API Route: Historical Price Chart Data
app.get('/api/history/:symbol', async (req, res) => {
  try {
    const rawSymbol = req.params.symbol;
    const range = (req.query.range as string) || '1y'; // 1m, 3m, 6m, 1y, 5y
    const interval = range === '1m' ? '1d' : range === '3m' || range === '6m' ? '1d' : '1wk';
    
    const symbol = normalizeSymbol(rawSymbol);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`;

    const response = await fetch(url, { headers: yahooHeaders });
    if (!response.ok) {
      return res.status(400).json({ success: false, error: 'Failed to fetch historical data' });
    }

    const data = await response.json();
    const result = data?.chart?.result?.[0];

    if (!result) {
      return res.status(404).json({ success: false, error: 'Symbol not found' });
    }

    const timestamps = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0] || {};
    const closes = quotes.close || [];

    const historyPoints = timestamps.map((ts: number, idx: number) => {
      const date = new Date(ts * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const closeVal = closes[idx];
      return {
        timestamp: ts,
        date: dateStr,
        formattedDate: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        close: closeVal ? Number(closeVal.toFixed(2)) : null
      };
    }).filter((item: any) => item.close !== null);

    return res.json({
      success: true,
      symbol,
      currency: result.meta?.currency || 'BRL',
      data: historyPoints
    });
  } catch (error: any) {
    console.error('History API error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

async function startServer() {
  // Vite middleware for dev or static files for prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
