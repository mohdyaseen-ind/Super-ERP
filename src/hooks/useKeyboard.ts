import { useEffect, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import { voucherService } from '../services/voucherService';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  action: () => void;
  context?: string | null;
  description: string;
}

export function useKeyboard() {
  const { state, dispatch } = useAppContext();

  const recordAction = useCallback((type: string, payload?: any) => {
    if (state.isRecording) {
      dispatch({
        type: 'RECORD_ACTION',
        payload: {
          type,
          payload,
          timestamp: Date.now(),
          context: state.activeContext || 'global',
        },
      });
    }
  }, [state.isRecording, state.activeContext, dispatch]);

  const handleStartVoucher = useCallback(async () => {
    try {
      const voucherNumber = await voucherService.generateVoucherNumber();
      dispatch({
        type: 'START_VOUCHER',
        payload: {
          voucher_number: voucherNumber,
          date: new Date().toISOString().split('T')[0],
          reference: '',
          status: 'draft',
          total: 0,
          lines: [],
        },
      });
      recordAction('START_VOUCHER');
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to start voucher',
      });
    }
  }, [dispatch, recordAction]);

  const shortcuts: KeyboardShortcut[] = [
    // Global shortcuts
    {
      key: 'F9',
      action: () => {
        if (state.isRecording) {
          dispatch({ type: 'STOP_RECORDING' });
          dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'saveWorkflow', open: true } });
        } else {
          dispatch({ type: 'START_RECORDING' });
          recordAction('START_RECORDING');
        }
      },
      description: 'Start/Stop Workflow Recording',
    },
    {
      key: 'F10',
      action: () => {
        dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'loadWorkflow', open: true } });
      },
      description: 'Load Workflow',
    },
    // Context-aware shortcuts
    {
      key: 'c',
      altKey: true,
      action: () => {
        if (state.activeContext === 'voucher') {
          dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'createLedger', open: true } });
          recordAction('OPEN_CREATE_LEDGER_MODAL');
        } else {
          handleStartVoucher();
        }
      },
      context: null,
      description: 'Create (Context Aware)',
    },
    {
      key: 'n',
      ctrlKey: true,
      action: handleStartVoucher,
      description: 'New Voucher',
    },
    {
      key: 's',
      ctrlKey: true,
      action: () => {
        if (state.currentVoucher && state.activeContext === 'voucher') {
          // This would trigger save, but the actual save logic is in VoucherEntry component
          console.log('Save triggered via keyboard shortcut');
        }
      },
      context: 'voucher',
      description: 'Save Voucher',
    },
    {
      key: 'Escape',
      action: () => {
        // Close any open modals
        dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'createLedger', open: false } });
        dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'saveWorkflow', open: false } });
        dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'loadWorkflow', open: false } });
        dispatch({ type: 'SET_ERROR', payload: null });
      },
      description: 'Close Modal/Cancel',
    },
  ];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const matchingShortcut = shortcuts.find(shortcut => {
        const keyMatch = shortcut.key.toLowerCase() === event.key.toLowerCase();
        const ctrlMatch = !!shortcut.ctrlKey === event.ctrlKey;
        const altMatch = !!shortcut.altKey === event.altKey;
        const shiftMatch = !!shortcut.shiftKey === event.shiftKey;
        const contextMatch = !shortcut.context || shortcut.context === state.activeContext;

        return keyMatch && ctrlMatch && altMatch && shiftMatch && contextMatch;
      });

      if (matchingShortcut) {
        event.preventDefault();
        matchingShortcut.action();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts, state.activeContext]);

  return { shortcuts, recordAction };
}