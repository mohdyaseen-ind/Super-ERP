import { supabase } from '../lib/supabase';
import { Voucher, VoucherLine } from '../types';

export const voucherService = {
  async getVouchers(): Promise<Voucher[]> {
    const { data, error } = await supabase
      .from('vouchers')
      .select(`
        *,
        voucher_lines (
          *,
          ledgers (name)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return (data || []).map(voucher => ({
      ...voucher,
      lines: voucher.voucher_lines?.map((line: any) => ({
        ...line,
        ledger_name: line.ledgers?.name,
      })) || [],
    }));
  },

  async generateVoucherNumber(): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .rpc('generate_voucher_number', { user_uuid: user.id });
    
    if (error) throw error;
    return data;
  },

  async createVoucher(voucher: Omit<Voucher, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Voucher> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('vouchers')
      .insert({
        ...voucher,
        user_id: user.id,
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateVoucher(id: string, updates: Partial<Voucher>): Promise<Voucher> {
    const { data, error } = await supabase
      .from('vouchers')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteVoucher(id: string): Promise<void> {
    const { error } = await supabase
      .from('vouchers')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async addVoucherLine(line: Omit<VoucherLine, 'id' | 'created_at'>): Promise<VoucherLine> {
    const { data, error } = await supabase
      .from('voucher_lines')
      .insert(line)
      .select(`
        *,
        ledgers (name)
      `)
      .single();
    
    if (error) throw error;
    
    return {
      ...data,
      ledger_name: data.ledgers?.name,
    };
  },

  async removeVoucherLine(id: string): Promise<void> {
    const { error } = await supabase
      .from('voucher_lines')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async postVoucher(id: string): Promise<Voucher> {
    return this.updateVoucher(id, { status: 'posted' });
  },

  async getVoucherLines(voucherId: string): Promise<VoucherLine[]> {
    const { data, error } = await supabase
      .from('voucher_lines')
      .select(`
        *,
        ledgers (name)
      `)
      .eq('voucher_id', voucherId);
    
    if (error) throw error;
    
    return (data || []).map(line => ({
      ...line,
      ledger_name: line.ledgers?.name,
    }));
  },
};