import React, { useState, useEffect, useRef } from 'react';
import { AssetType, Transaction, TransactionType } from '../types';
import { X, Search, Loader2, DollarSign, Calendar, Tag, FileText, Check } from 'lucide-react';

interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  initialTicker?: string;
  initialAssetType?: AssetType;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  onClose,
  onAddTransaction,
  initialTicker = '',
  initialAssetType = 'STOCK',
}) => {
  const [ticker, setTicker] = useState(initialTicker);
  const [assetType, setAssetType] = useState<AssetType>(initialAssetType);
  const [type, setType] = useState<TransactionType>('BUY');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [quantity, setQuantity] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [costs, setCosts] = useState<string>('0');
  const [notes, setNotes] = useState<string>('');

  // Auto-complete Yahoo search state
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isFetchingPrice, setIsFetchingPrice] = useState(false);
  const [priceNotice, setPriceNotice] = useState<string | null>(null);

  const searchTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (initialTicker) {
      setTicker(initialTicker.toUpperCase());
    }
  }, [initialTicker]);

  // Handle live ticker auto-complete search
  const handleTickerChange = (value: string) => {
    const uppercaseVal = value.toUpperCase();
    setTicker(uppercaseVal);
    setPriceNotice(null);

    // Auto classify FII if ends with 11
    if (uppercaseVal.length >= 5 && uppercaseVal.endsWith('11')) {
      setAssetType('FII');
    } else if (uppercaseVal.length >= 5 && !uppercaseVal.endsWith('11')) {
      setAssetType('STOCK');
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    if (uppercaseVal.trim().length >= 2) {
      setIsSearching(true);
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(uppercaseVal)}`);
          const data = await res.json();
          setSearchResults(data.results || []);
          setShowDropdown(true);
        } catch (e) {
          console.error('Search error:', e);
        } finally {
          setIsSearching(false);
        }
      }, 350);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (result: any) => {
    let cleanSym = result.symbol.toUpperCase();
    // If it ends with .SA, strip or keep for display
    cleanSym = cleanSym.replace('.SA', '');
    setTicker(cleanSym);

    if (cleanSym.endsWith('11')) {
      setAssetType('FII');
    } else {
      setAssetType('STOCK');
    }

    setShowDropdown(false);
    fetchLiveQuoteForTicker(cleanSym);
  };

  // Helper to fetch live quote from Yahoo Finance API to prefill unit price
  const fetchLiveQuoteForTicker = async (targetTicker: string) => {
    if (!targetTicker) return;
    setIsFetchingPrice(true);
    setPriceNotice(null);
    try {
      const res = await fetch(`/api/quote?symbols=${encodeURIComponent(targetTicker)}`);
      const data = await res.json();
      if (data.success && data.quotes) {
        const qData = data.quotes[targetTicker.toUpperCase()] || data.quotes[`${targetTicker.toUpperCase()}.SA`];
        if (qData && qData.price) {
          setPrice(qData.price.toFixed(2));
          setPriceNotice(`Cotação Yahoo preenchida: R$ ${qData.price.toFixed(2)}`);
        } else {
          setPriceNotice('Cotação em tempo real indisponível no momento.');
        }
      }
    } catch (e) {
      console.error('Fetch live price error:', e);
    } finally {
      setIsFetchingPrice(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker.trim()) return;

    const qtyNum = parseFloat(quantity.replace(',', '.'));
    const priceNum = parseFloat(price.replace(',', '.'));
    const costsNum = parseFloat(costs.replace(',', '.')) || 0;

    if (isNaN(qtyNum) || qtyNum <= 0) {
      alert('Por favor, informe uma quantidade válida maior que zero.');
      return;
    }

    if (isNaN(priceNum) || priceNum < 0) {
      alert('Por favor, informe um preço unitário válido.');
      return;
    }

    onAddTransaction({
      ticker: ticker.trim().toUpperCase(),
      assetType,
      type,
      date,
      quantity: qtyNum,
      price: priceNum,
      costs: costsNum,
      notes: notes.trim(),
    });

    // Reset form
    setQuantity('');
    setPrice('');
    setCosts('0');
    setNotes('');
    setPriceNotice(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-100">Lançar Operação</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          
          {/* Operation Type: COMPRA vs VENDA */}
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setType('BUY')}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center space-x-1.5 ${
                type === 'BUY'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Check className={`w-4 h-4 ${type === 'BUY' ? 'opacity-100' : 'opacity-0'}`} />
              <span>Compra (Entrada)</span>
            </button>
            <button
              type="button"
              onClick={() => setType('SELL')}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center space-x-1.5 ${
                type === 'SELL'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Check className={`w-4 h-4 ${type === 'SELL' ? 'opacity-100' : 'opacity-0'}`} />
              <span>Venda (Saída)</span>
            </button>
          </div>

          {/* Ticker & Yahoo Search */}
          <div className="relative">
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Código do Ativo / Ticker
            </label>
            <div className="relative">
              <input
                type="text"
                value={ticker}
                onChange={e => handleTickerChange(e.target.value)}
                placeholder="Ex: PETR4, VALE3, MXRF11, HGLG11, AAPL"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-100 font-mono uppercase text-sm focus:outline-none focus:border-emerald-500 transition"
              />
              {isSearching && (
                <div className="absolute right-3 top-3 text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                </div>
              )}
            </div>

            {/* Auto-complete Dropdown */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                {searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSearchResult(res)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-800 border-b border-slate-800/50 last:border-0 flex items-center justify-between text-xs text-slate-200"
                  >
                    <div>
                      <span className="font-bold text-emerald-400 font-mono">
                        {res.symbol.replace('.SA', '')}
                      </span>
                      <span className="ml-2 text-slate-400 truncate max-w-[200px] inline-block align-bottom">
                        {res.shortname}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 uppercase bg-slate-950 px-1.5 py-0.5 rounded">
                      {res.exchange}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Tipo de Ativo
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAssetType('STOCK')}
                className={`py-2 rounded-xl text-xs font-semibold border transition ${
                  assetType === 'STOCK'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                Ação
              </button>
              <button
                type="button"
                onClick={() => setAssetType('FII')}
                className={`py-2 rounded-xl text-xs font-semibold border transition ${
                  assetType === 'FII'
                    ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                FII (Fundo Imob.)
              </button>
              <button
                type="button"
                onClick={() => setAssetType('OTHER')}
                className={`py-2 rounded-xl text-xs font-semibold border transition ${
                  assetType === 'OTHER'
                    ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                Outro (BDR/ETF)
              </button>
            </div>
          </div>

          {/* Date & Quantity */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                Data da Operação
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                Quantidade
              </label>
              <input
                type="number"
                step="any"
                min="0.000001"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                placeholder="Ex: 100"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Unit Price & Live Fetch Action */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold uppercase text-slate-400">
                Preço Unitário (R$)
              </label>
              {ticker && (
                <button
                  type="button"
                  onClick={() => fetchLiveQuoteForTicker(ticker)}
                  disabled={isFetchingPrice}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
                >
                  {isFetchingPrice ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <DollarSign className="w-3 h-3" />
                  )}
                  <span>Buscar Preço Yahoo</span>
                </button>
              )}
            </div>
            <input
              type="number"
              step="any"
              min="0"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="Ex: 34.50"
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 transition"
            />
            {priceNotice && (
              <p className="mt-1 text-[11px] text-emerald-400 font-medium">
                {priceNotice}
              </p>
            )}
          </div>

          {/* Fees/Costs */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Taxas / Corretagem (R$)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={costs}
              onChange={e => setCosts(e.target.value)}
              placeholder="0.00"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Observações (Opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ex: Compra aportes do mês"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 transition transform active:scale-98"
            >
              Confirmar Lançamento
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
