import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Database {
  public: {
    Tables: {
      ledgers: {
        Row: {
          id: string;
          name: string;
          type: 'asset' | 'liability' | 'income' | 'expense' | 'equity';
          opening_balance: number;
          current_balance: number;
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type: 'asset' | 'liability' | 'income' | 'expense' | 'equity';
          opening_balance?: number;
          current_balance?: number;
          user_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: 'asset' | 'liability' | 'income' | 'expense' | 'equity';
          opening_balance?: number;
          current_balance?: number;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      vouchers: {
        Row: {
          id: string;
          voucher_number: string;
          date: string;
          reference: string;
          total: number;
          status: 'draft' | 'posted' | 'cancelled';
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          voucher_number: string;
          date?: string;
          reference?: string;
          total?: number;
          status?: 'draft' | 'posted' | 'cancelled';
          user_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          voucher_number?: string;
          date?: string;
          reference?: string;
          total?: number;
          status?: 'draft' | 'posted' | 'cancelled';
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      voucher_lines: {
        Row: {
          id: string;
          voucher_id: string;
          ledger_id: string;
          debit: number;
          credit: number;
          narration: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          voucher_id: string;
          ledger_id: string;
          debit?: number;
          credit?: number;
          narration?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          voucher_id?: string;
          ledger_id?: string;
          debit?: number;
          credit?: number;
          narration?: string;
          created_at?: string;
        };
      };
      workflows: {
        Row: {
          id: string;
          name: string;
          description: string;
          actions: any;
          is_active: boolean;
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string;
          actions: any;
          is_active?: boolean;
          user_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          actions?: any;
          is_active?: boolean;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}