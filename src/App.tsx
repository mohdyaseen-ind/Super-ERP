import React from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { Auth } from './components/Auth';
import { VoucherEntry } from './components/VoucherEntry';
import { LedgerCreationModal } from './components/LedgerCreationModal';
import { WorkflowManager } from './components/WorkflowManager';
import { KeyboardShortcuts } from './components/KeyboardShortcuts';
import { ErrorMessage } from './components/ErrorMessage';
import { LoadingSpinner } from './components/LoadingSpinner';
import { useKeyboard } from './hooks/useKeyboard';
import { authService } from './services/authService';
import { Calculator, FileText, Settings, BarChart3, LogOut, User } from 'lucide-react';

function AppContent() {
  const { state, dispatch } = useAppContext();
  useKeyboard(); // Initialize keyboard shortcuts

  const handleSignOut = async () => {
    try {
      await authService.signOut();
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to sign out',
      });
    }
  };

  if (state.loading.auth) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-500 mt-4">Loading...</p>
        </div>
      </div>
    );
  }

  if (!state.user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Calculator className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Modern ERP</h1>
                <p className="text-xs text-gray-500">Keyboard-First Accounting</p>
              </div>
            </div>

            <nav className="flex items-center space-x-6">
              <button 
                className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium transition-colors ${
                  state.activeContext === 'voucher' 
                    ? 'text-blue-600 bg-blue-50 rounded-md' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
                onClick={() => dispatch({ type: 'SET_CONTEXT', payload: 'voucher' })}
              >
                <FileText className="h-4 w-4" />
                <span>Vouchers</span>
              </button>
              <button className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">
                <BarChart3 className="h-4 w-4" />
                <span>Reports</span>
              </button>
              <button className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </button>
              
              {/* User Menu */}
              <div className="flex items-center space-x-3 pl-3 border-l border-gray-200">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">{state.user.email}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Voucher Entry - Main Section */}
          <div className="lg:col-span-2">
            <VoucherEntry />
          </div>

          {/* Workflow Manager - Sidebar */}
          <div className="lg:col-span-1">
            <WorkflowManager />
          </div>
        </div>
      </main>

      {/* Modals */}
      <LedgerCreationModal />

      {/* Keyboard Shortcuts Helper */}
      <KeyboardShortcuts />

      {/* Quick Start Guide */}
      <div className="fixed bottom-4 left-4 max-w-xs">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-blue-800 mb-2">Quick Start</h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Ctrl+N: New voucher</li>
            <li>• Alt+C: Create ledger (when needed)</li>
            <li>• F9: Start/Stop workflow recording</li>
            <li>• F10: Load saved workflow</li>
            <li>• Tab/Enter: Navigate between fields</li>
          </ul>
        </div>
      </div>

      {/* Error Message */}
      {state.error && (
        <ErrorMessage
          message={state.error}
          onDismiss={() => dispatch({ type: 'SET_ERROR', payload: null })}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;