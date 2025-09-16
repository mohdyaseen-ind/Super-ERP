import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { useKeyboard } from '../hooks/useKeyboard';
import { ledgerService } from '../services/ledgerService';
import { Ledger } from '../types';
import { X, DollarSign, TrendingUp, TrendingDown, Building, Wallet } from 'lucide-react';

export function LedgerCreationModal() {
  const { state, dispatch } = useAppContext();
  const { recordAction } = useKeyboard();
  const [formData, setFormData] = useState({
    name: '',
    type: 'expense' as Ledger['type'],
    opening_balance: 0,
  });
  const [saving, setSaving] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.modals.createLedger && nameRef.current) {
      nameRef.current.focus();
    }
  }, [state.modals.createLedger]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) return;

    setSaving(true);
    try {
      const newLedger = await ledgerService.createLedger({
        name: formData.name.trim(),
        type: formData.type,
        opening_balance: formData.opening_balance,
      });

      dispatch({ type: 'ADD_LEDGER', payload: newLedger });
      recordAction('CREATE_LEDGER', newLedger);

      // Reset form
      setFormData({ name: '', type: 'expense', opening_balance: 0 });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to create ledger',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'createLedger', open: false } });
    setFormData({ name: '', type: 'expense', opening_balance: 0 });
  };

  const getTypeIcon = (type: Ledger['type']) => {
    switch (type) {
      case 'asset': return <Building className="h-4 w-4" />;
      case 'liability': return <TrendingDown className="h-4 w-4" />;
      case 'income': return <TrendingUp className="h-4 w-4" />;
      case 'expense': return <DollarSign className="h-4 w-4" />;
      case 'equity': return <Wallet className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  if (!state.modals.createLedger) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-800">Create New Ledger</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ledger Name *
            </label>
            <input
              ref={nameRef}
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter ledger name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ledger Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['asset', 'liability', 'income', 'expense', 'equity'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md border transition-colors ${
                    formData.type === type
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => setFormData({ ...formData, type })}
                >
                  {getTypeIcon(type)}
                  <span className="capitalize text-sm">{type}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Opening Balance
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
              value={formData.opening_balance}
              onChange={(e) => setFormData({ ...formData, opening_balance: parseFloat(e.target.value) || 0 })}
            />
            <p className="text-xs text-gray-500 mt-1">
              For {formData.type === 'asset' || formData.type === 'expense' ? 'assets and expenses' : 'liabilities, income, and equity'}, 
              positive values represent the normal balance
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center space-x-1"
              disabled={!formData.name.trim() || saving}
            >
              {saving && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              )}
              <span>{saving ? 'Creating...' : 'Create Ledger'}</span>
            </button>
          </div>
        </form>

        <div className="px-6 py-3 bg-gray-50 border-t text-xs text-gray-500">
          <p>💡 This ledger will be immediately available in your voucher entry</p>
        </div>
      </div>
    </div>
  );
}