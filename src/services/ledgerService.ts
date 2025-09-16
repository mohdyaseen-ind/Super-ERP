import { supabase } from '../lib/supabase';
import { Ledger } from '../types';

export const ledgerService = {
  async getLedgers(): Promise<Ledger[]> {
    const { data, error } = await supabase
      .from('ledgers')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data || [];
  },

  async createLedger(ledger: Omit<Ledger, 'id' | 'user_id' | 'current_balance' | 'created_at' | 'updated_at'>): Promise<Ledger> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('ledgers')
      .insert({
        ...ledger,
        user_id: user.id,
        current_balance: ledger.opening_balance,
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateLedger(id: string, updates: Partial<Ledger>): Promise<Ledger> {
    const { data, error } = await supabase
      .from('ledgers')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteLedger(id: string): Promise<void> {
    const { error } = await supabase
      .from('ledgers')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async searchLedgers(query: string): Promise<Ledger[]> {
    const { data, error } = await supabase
      .from('ledgers')
      .select('*')
      .ilike('name', `%${query}%`)
      .order('name')
      .limit(10);
    
    if (error) throw error;
    return data || [];
  },
};