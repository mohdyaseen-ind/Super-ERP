import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { useKeyboard } from '../hooks/useKeyboard';
import { VoucherLine, Ledger } from '../types';
import { voucherService } from '../services/voucherService';
import { ledgerService } from '../services/ledgerService';
import { Calculator, Calendar, Hash, FileText, Plus, X, Save, Trash2 } from 'lucide-react';

export function VoucherEntry() {
  const { state, dispatch } = useAppContext();
  const { recordAction } = useKeyboard();
  const [currentLine, setCurrentLine] = useState<Partial<VoucherLine>>({
    debit: 0,
    credit: 0,
    narration: '',
  });
  const [selectedLedger, setSelectedLedger] = useState('');
  const [showLedgerSuggestions, setShowLedgerSuggestions] = useState(false);
  const [ledgerSearchTerm, setLedgerSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  const dateRef = useRef<HTMLInputElement>(null);
  const referenceRef = useRef<HTMLInputElement>(null);
  const ledgerRef = useRef<HTMLInputElement>(null);
  const debitRef = useRef<HTMLInputElement>(null);
  const creditRef = useRef<HTMLInputElement>(null);
  const narrationRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.currentVoucher && !state.currentVoucher.voucher_number) {
      generateVoucherNumber();
    }
  }, [state.currentVoucher]);

  const generateVoucherNumber = async () => {
    try {
      const voucherNumber = await voucherService.generateVoucherNumber();
      dispatch({
        type: 'UPDATE_VOUCHER',
        payload: { voucher_number: voucherNumber },
      });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to generate voucher number',
      });
    }
  };

  const filteredLedgers = state.ledgers.filter(ledger =>
    ledger.name.toLowerCase().includes(ledgerSearchTerm.toLowerCase())
  );

  const handleLedgerSearch = (value: string) => {
    setLedgerSearchTerm(value);
    setShowLedgerSuggestions(true);
  };

  const handleLedgerSelect = (ledger: Ledger) => {
    setSelectedLedger(ledger.id);
    setLedgerSearchTerm(ledger.name);
    setShowLedgerSuggestions(false);
    setCurrentLine({ ...currentLine, ledger_id: ledger.id, ledger_name: ledger.name });
    recordAction('SELECT_LEDGER', { ledgerId: ledger.id, ledgerName: ledger.name });
    
    if (debitRef.current) debitRef.current.focus();
  };

  const handleAddLine = async () => {
    if (!currentLine.ledger_id || (!currentLine.debit && !currentLine.credit) || !state.currentVoucher) return;

    const line: Omit<VoucherLine, 'id' | 'created_at'> = {
      voucher_id: state.currentVoucher.id || '',
      ledger_id: currentLine.ledger_id!,
      debit: currentLine.debit || 0,
      credit: currentLine.credit || 0,
      narration: currentLine.narration || '',
    };
    
    const newLine: VoucherLine = {
      ...line,
      id: `temp-${Date.now()}`,
      ledger_name: currentLine.ledger_name,
      created_at: new Date().toISOString(),
    };
    
    dispatch({ type: 'ADD_VOUCHER_LINE', payload: newLine });
    recordAction('ADD_VOUCHER_LINE', newLine);
    
    // Reset current line
    setCurrentLine({ debit: 0, credit: 0, narration: '' });
    setSelectedLedger('');
    setLedgerSearchTerm('');
    
    if (ledgerRef.current) ledgerRef.current.focus();
  };

  const handleRemoveLine = (lineId: string) => {
    dispatch({ type: 'REMOVE_VOUCHER_LINE', payload: lineId });
    recordAction('REMOVE_VOUCHER_LINE', { lineId });
  };

  const handleSaveVoucher = async () => {
    if (!state.currentVoucher || !isBalanced() || (state.currentVoucher.lines?.length || 0) < 2) {
      return;
    }

    setSaving(true);
    try {
      // Create voucher in database
      const voucher = await voucherService.createVoucher({
        voucher_number: state.currentVoucher.voucher_number!,
        date: state.currentVoucher.date!,
        reference: state.currentVoucher.reference || '',
        total: state.currentVoucher.total || 0,
        status: 'draft',
      });

      // Add voucher lines
      for (const line of state.currentVoucher.lines || []) {
        await voucherService.addVoucherLine({
          voucher_id: voucher.id,
          ledger_id: line.ledger_id,
          debit: line.debit,
          credit: line.credit,
          narration: line.narration,
        });
      }

      // Post the voucher (this will update ledger balances)
      const postedVoucher = await voucherService.postVoucher(voucher.id);
      
      dispatch({ type: 'ADD_VOUCHER', payload: postedVoucher });
      recordAction('SAVE_VOUCHER', postedVoucher);

      // Refresh data
      const updatedLedgers = await ledgerService.getLedgers();
      dispatch({ type: 'SET_LEDGERS', payload: updatedLedgers });

    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to save voucher',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, nextRef?: React.RefObject<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.currentTarget === creditRef.current || e.currentTarget === debitRef.current) {
        if (narrationRef.current) {
          narrationRef.current.focus();
        }
      } else if (e.currentTarget === narrationRef.current) {
        handleAddLine();
      } else if (nextRef?.current) {
        nextRef.current.focus();
      }
    }
    if (e.key === 'Tab' && nextRef?.current) {
      e.preventDefault();
      nextRef.current.focus();
    }
  };

  if (!state.currentVoucher) {
    return (
      <div className="text-center py-12">
        <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <p className="text-gray-500 mb-4">No voucher selected</p>
        <p className="text-sm text-gray-400">Press Ctrl+N to create a new voucher</p>
      </div>
    );
  }

  const isBalanced = () => {
    const totalDebit = (state.currentVoucher?.lines || []).reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = (state.currentVoucher?.lines || []).reduce((sum, line) => sum + line.credit, 0);
    return Math.abs(totalDebit - totalCredit) < 0.01;
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-sm border">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Voucher Entry</h2>
        
        {/* Voucher Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <label className="text-sm font-medium text-gray-700">Date</label>
            <input
              ref={dateRef}
              type="date"
              className="flex-1 px-2 py-1 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={state.currentVoucher.date || new Date().toISOString().split('T')[0]}
              onChange={(e) => dispatch({ type: 'UPDATE_VOUCHER', payload: { date: e.target.value } })}
              onKeyDown={(e) => handleKeyDown(e, referenceRef)}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Hash className="h-4 w-4 text-gray-500" />
            <label className="text-sm font-medium text-gray-700">Voucher No.</label>
            <input
              className="flex-1 px-2 py-1 border rounded bg-gray-100"
              value={state.currentVoucher.voucher_number || ''}
              readOnly
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <FileText className="h-4 w-4 text-gray-500" />
            <label className="text-sm font-medium text-gray-700">Reference</label>
            <input
              ref={referenceRef}
              type="text"
              className="flex-1 px-2 py-1 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Reference number"
              value={state.currentVoucher.reference || ''}
              onChange={(e) => dispatch({ type: 'UPDATE_VOUCHER', payload: { reference: e.target.value } })}
              onKeyDown={(e) => handleKeyDown(e, ledgerRef)}
            />
          </div>
        </div>

        {/* Voucher Lines */}
        <div className="mb-6">
          <div className="grid grid-cols-6 gap-2 mb-2 text-sm font-medium text-gray-700 border-b pb-2">
            <div className="col-span-2">Particulars</div>
            <div className="text-right">Debit</div>
            <div className="text-right">Credit</div>
            <div>Narration</div>
            <div></div>
          </div>

          {/* Existing Lines */}
          {state.currentVoucher.lines?.map((line) => (
            <div key={line.id} className="grid grid-cols-6 gap-2 py-2 border-b hover:bg-gray-50">
              <div className="col-span-2 font-medium text-gray-800">{line.ledger_name}</div>
              <div className="text-right text-gray-600">
                {line.debit > 0 ? line.debit.toLocaleString() : ''}
              </div>
              <div className="text-right text-gray-600">
                {line.credit > 0 ? line.credit.toLocaleString() : ''}
              </div>
              <div className="text-sm text-gray-500">{line.narration}</div>
              <div className="flex justify-end">
                <button
                  onClick={() => handleRemoveLine(line.id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {/* Current Line Entry */}
          <div className="grid grid-cols-6 gap-2 py-2 bg-blue-50 rounded">
            <div className="col-span-2 relative">
              <input
                ref={ledgerRef}
                type="text"
                className="w-full px-2 py-1 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Search ledger... (Alt+C to create)"
                value={ledgerSearchTerm}
                onChange={(e) => handleLedgerSearch(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, debitRef)}
                onFocus={() => setShowLedgerSuggestions(true)}
                onBlur={() => setTimeout(() => setShowLedgerSuggestions(false), 200)}
              />
              
              {/* Ledger Suggestions */}
              {showLedgerSuggestions && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {filteredLedgers.length > 0 ? (
                    filteredLedgers.map((ledger) => (
                      <button
                        key={ledger.id}
                        className="w-full text-left px-3 py-2 hover:bg-gray-100 focus:bg-gray-100"
                        onMouseDown={() => handleLedgerSelect(ledger)}
                      >
                        <div className="font-medium">{ledger.name}</div>
                        <div className="text-xs text-gray-500 capitalize">
                          {ledger.type} • Balance: ₹{ledger.current_balance.toLocaleString()}
                        </div>
                      </button>
                    ))
                  ) : ledgerSearchTerm ? (
                    <div className="px-3 py-2 text-gray-500">
                      <div>No ledger found</div>
                      <div className="text-xs">Press Alt+C to create "{ledgerSearchTerm}"</div>
                    </div>
                  ) : (
                    <div className="px-3 py-2 text-gray-500">Start typing to search ledgers</div>
                  )}
                </div>
              )}
            </div>
            
            <input
              ref={debitRef}
              type="number"
              step="0.01"
              className="px-2 py-1 border rounded text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
              value={currentLine.debit || ''}
              onChange={(e) => setCurrentLine({ ...currentLine, debit: parseFloat(e.target.value) || 0, credit: 0 })}
              onKeyDown={(e) => handleKeyDown(e, creditRef)}
            />
            
            <input
              ref={creditRef}
              type="number"
              step="0.01"
              className="px-2 py-1 border rounded text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
              value={currentLine.credit || ''}
              onChange={(e) => setCurrentLine({ ...currentLine, credit: parseFloat(e.target.value) || 0, debit: 0 })}
              onKeyDown={(e) => handleKeyDown(e, narrationRef)}
            />

            <input
              ref={narrationRef}
              type="text"
              className="px-2 py-1 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Narration (optional)"
              value={currentLine.narration || ''}
              onChange={(e) => setCurrentLine({ ...currentLine, narration: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e)}
            />
            
            <button
              onClick={handleAddLine}
              className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center justify-center"
              disabled={!currentLine.ledger_id || (!currentLine.debit && !currentLine.credit)}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Voucher Summary */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <Calculator className="h-5 w-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                Total: ₹{(state.currentVoucher.total || 0).toLocaleString()}
              </span>
            </div>
            <span className={`text-sm font-medium flex items-center space-x-1 ${
              isBalanced() ? 'text-green-600' : 'text-red-600'
            }`}>
              {isBalanced() ? (
                <>
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span>Balanced</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  <span>Not Balanced</span>
                </>
              )}
            </span>
          </div>
          
          <div className="flex space-x-2">
            <button
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center space-x-1"
              onClick={() => dispatch({ type: 'SET_CONTEXT', payload: null })}
            >
              <X className="h-4 w-4" />
              <span>Cancel</span>
            </button>
            <button
              onClick={handleSaveVoucher}
              disabled={!isBalanced() || (state.currentVoucher.lines?.length || 0) < 2 || saving}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:bg-gray-400 flex items-center space-x-1"
            >
              {saving ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? 'Saving...' : 'Post Voucher'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recording Indicator */}
      {state.isRecording && (
        <div className="fixed top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">Recording Workflow...</span>
          </div>
        </div>
      )}
    </div>
  );
}