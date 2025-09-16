import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { AppState, AppAction, User } from '../types';
import { authService } from '../services/authService';
import { ledgerService } from '../services/ledgerService';
import { voucherService } from '../services/voucherService';
import { workflowService } from '../services/workflowService';

const initialState: AppState = {
  user: null,
  ledgers: [],
  vouchers: [],
  workflows: [],
  currentVoucher: null,
  isRecording: false,
  recordedActions: [],
  activeContext: null,
  modals: {
    createLedger: false,
    saveWorkflow: false,
    loadWorkflow: false,
  },
  loading: {
    ledgers: false,
    vouchers: false,
    workflows: false,
    auth: true,
  },
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload, loading: { ...state.loading, auth: false } };

    case 'SET_LOADING':
      return { 
        ...state, 
        loading: { ...state.loading, [action.payload.key]: action.payload.value } 
      };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'SET_CONTEXT':
      return { ...state, activeContext: action.payload };

    case 'SET_LEDGERS':
      return { ...state, ledgers: action.payload };

    case 'ADD_LEDGER':
      return {
        ...state,
        ledgers: [...state.ledgers, action.payload],
        modals: { ...state.modals, createLedger: false },
      };

    case 'SET_VOUCHERS':
      return { ...state, vouchers: action.payload };

    case 'ADD_VOUCHER':
      return {
        ...state,
        vouchers: [action.payload, ...state.vouchers],
        currentVoucher: null,
        activeContext: null,
      };

    case 'SET_WORKFLOWS':
      return { ...state, workflows: action.payload };

    case 'ADD_WORKFLOW':
      return {
        ...state,
        workflows: [action.payload, ...state.workflows],
        recordedActions: [],
        modals: { ...state.modals, saveWorkflow: false },
      };

    case 'START_VOUCHER':
      return {
        ...state,
        currentVoucher: action.payload || {
          voucher_number: '',
          date: new Date().toISOString().split('T')[0],
          reference: '',
          status: 'draft',
          total: 0,
          lines: [],
        },
        activeContext: 'voucher',
      };

    case 'UPDATE_VOUCHER':
      return {
        ...state,
        currentVoucher: state.currentVoucher
          ? { ...state.currentVoucher, ...action.payload }
          : action.payload,
      };

    case 'ADD_VOUCHER_LINE':
      if (!state.currentVoucher) return state;
      const updatedLines = [...(state.currentVoucher.lines || []), action.payload];
      const total = updatedLines.reduce((sum, line) => sum + Math.max(line.debit, line.credit), 0);
      return {
        ...state,
        currentVoucher: {
          ...state.currentVoucher,
          lines: updatedLines,
          total,
        },
      };

    case 'REMOVE_VOUCHER_LINE':
      if (!state.currentVoucher) return state;
      const filteredLines = (state.currentVoucher.lines || []).filter(line => line.id !== action.payload);
      const newTotal = filteredLines.reduce((sum, line) => sum + Math.max(line.debit, line.credit), 0);
      return {
        ...state,
        currentVoucher: {
          ...state.currentVoucher,
          lines: filteredLines,
          total: newTotal,
        },
      };

    case 'START_RECORDING':
      return {
        ...state,
        isRecording: true,
        recordedActions: [],
      };

    case 'STOP_RECORDING':
      return {
        ...state,
        isRecording: false,
      };

    case 'RECORD_ACTION':
      if (!state.isRecording) return state;
      return {
        ...state,
        recordedActions: [...state.recordedActions, action.payload],
      };

    case 'TOGGLE_MODAL':
      return {
        ...state,
        modals: { ...state.modals, [action.payload.modal]: action.payload.open },
      };

    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  loadData: () => Promise<void>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const loadData = async () => {
    if (!state.user) return;

    try {
      dispatch({ type: 'SET_LOADING', payload: { key: 'ledgers', value: true } });
      dispatch({ type: 'SET_LOADING', payload: { key: 'vouchers', value: true } });
      dispatch({ type: 'SET_LOADING', payload: { key: 'workflows', value: true } });

      const [ledgers, vouchers, workflows] = await Promise.all([
        ledgerService.getLedgers(),
        voucherService.getVouchers(),
        workflowService.getWorkflows(),
      ]);

      dispatch({ type: 'SET_LEDGERS', payload: ledgers });
      dispatch({ type: 'SET_VOUCHERS', payload: vouchers });
      dispatch({ type: 'SET_WORKFLOWS', payload: workflows });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error instanceof Error ? error.message : 'Failed to load data' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: { key: 'ledgers', value: false } });
      dispatch({ type: 'SET_LOADING', payload: { key: 'vouchers', value: false } });
      dispatch({ type: 'SET_LOADING', payload: { key: 'workflows', value: false } });
    }
  };

  useEffect(() => {
    // Initialize auth state
    authService.getCurrentUser().then(user => {
      dispatch({ type: 'SET_USER', payload: user });
    });

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange((user) => {
      dispatch({ type: 'SET_USER', payload: user });
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (state.user) {
      loadData();
    }
  }, [state.user]);

  return (
    <AppContext.Provider value={{ state, dispatch, loadData }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}