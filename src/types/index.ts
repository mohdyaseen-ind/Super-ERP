export interface Ledger {
  id: string;
  name: string;
  type: 'asset' | 'liability' | 'income' | 'expense' | 'equity';
  opening_balance: number;
  current_balance: number;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface VoucherLine {
  id: string;
  voucher_id: string;
  ledger_id: string;
  ledger_name?: string;
  debit: number;
  credit: number;
  narration: string;
  created_at: string;
}

export interface Voucher {
  id: string;
  voucher_number: string;
  date: string;
  reference: string;
  total: number;
  status: 'draft' | 'posted' | 'cancelled';
  user_id: string;
  created_at: string;
  updated_at: string;
  lines?: VoucherLine[];
}

export interface WorkflowAction {
  type: string;
  payload: any;
  timestamp: number;
  context: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  actions: WorkflowAction[];
  is_active: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface AppState {
  user: User | null;
  ledgers: Ledger[];
  vouchers: Voucher[];
  workflows: Workflow[];
  currentVoucher: Partial<Voucher> | null;
  isRecording: boolean;
  recordedActions: WorkflowAction[];
  activeContext: 'voucher' | 'ledger' | 'report' | null;
  modals: {
    createLedger: boolean;
    saveWorkflow: boolean;
    loadWorkflow: boolean;
  };
  loading: {
    ledgers: boolean;
    vouchers: boolean;
    workflows: boolean;
    auth: boolean;
  };
  error: string | null;
}

export type AppAction =
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_LOADING'; payload: { key: keyof AppState['loading']; value: boolean } }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_CONTEXT'; payload: AppState['activeContext'] }
  | { type: 'SET_LEDGERS'; payload: Ledger[] }
  | { type: 'ADD_LEDGER'; payload: Ledger }
  | { type: 'SET_VOUCHERS'; payload: Voucher[] }
  | { type: 'ADD_VOUCHER'; payload: Voucher }
  | { type: 'SET_WORKFLOWS'; payload: Workflow[] }
  | { type: 'ADD_WORKFLOW'; payload: Workflow }
  | { type: 'START_VOUCHER'; payload?: Partial<Voucher> }
  | { type: 'UPDATE_VOUCHER'; payload: Partial<Voucher> }
  | { type: 'ADD_VOUCHER_LINE'; payload: VoucherLine }
  | { type: 'REMOVE_VOUCHER_LINE'; payload: string }
  | { type: 'SAVE_VOUCHER'; payload: Voucher }
  | { type: 'START_RECORDING' }
  | { type: 'STOP_RECORDING' }
  | { type: 'RECORD_ACTION'; payload: WorkflowAction }
  | { type: 'SAVE_WORKFLOW'; payload: Workflow }
  | { type: 'REPLAY_WORKFLOW'; payload: string }
  | { type: 'TOGGLE_MODAL'; payload: { modal: keyof AppState['modals']; open: boolean } };