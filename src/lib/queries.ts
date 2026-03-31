import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/utils/supabase/client';
import { TradeFormData } from './validations';

export interface Trade {
  id: string;
  user_id: string;
  symbol: string;
  type: 'buy' | 'sell';
  entry_price: number;
  exit_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  quantity: number;
  fees: number;
  strategy: string | null;
  notes: string | null;
  image_url: string | null;
  pnl: number | null;
  created_at: string;
}

export interface Strategy {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export function useStrategies() {
  return useQuery({
    queryKey: ['strategies'],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from('strategies').select('*').order('name', { ascending: true });
      if (error) {
        console.warn("Strategies table error/missing", error.message);
        return [] as Strategy[];
      }
      return data as Strategy[];
    },
  });
}

export function useAddStrategy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (strat: Omit<Strategy, 'id' | 'user_id' | 'created_at'>) => {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('strategies')
        .insert([{ ...strat, user_id: userData.user.id }])
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['strategies'] }),
  });
}

export function useDeleteStrategy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from('strategies').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['strategies'] }),
  });
}

export function useFilteredAnalysisTrades({ startDate, endDate, symbol, strategy }: { startDate?: string, endDate?: string, symbol?: string, strategy?: string }) {
  return useQuery({
    queryKey: ['trades', 'filtered', startDate, endDate, symbol, strategy],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase.from('trades').select('*');

      if (startDate) query = query.gte('created_at', startDate);
      if (endDate) query = query.lte('created_at', endDate);
      if (symbol) query = query.ilike('symbol', `%${symbol}%`);
      if (strategy) query = query.ilike('strategy', `%${strategy}%`);

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      
      // Universally sanitize the database timestamps to enforce UTC
      return (data as Trade[]).map(t => ({
        ...t,
        created_at: (!t.created_at.includes('Z') && !t.created_at.includes('+')) ? t.created_at + 'Z' : t.created_at
      }));
    },
  });
}

export function useTrades() {
  return useQuery({
    queryKey: ['trades', 'all'],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }
      
      // Sanitize all legacy and local timestamps into concrete UTC strings universally
      return (data as Trade[]).map(t => ({
        ...t,
        created_at: (!t.created_at.includes('Z') && !t.created_at.includes('+')) ? t.created_at + 'Z' : t.created_at
      }));
    },
  });
}

export function usePaginatedTrades({ page = 1, limit = 10, search = '', sortCol = 'created_at', sortAsc = false }) {
  return useQuery({
    queryKey: ['trades', 'paginated', page, limit, search, sortCol, sortAsc],
    queryFn: async () => {
      const supabase = createClient();
      
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      let query = supabase
        .from('trades')
        .select('*', { count: 'exact' });

      if (search) {
        query = query.ilike('symbol', `%${search}%`);
      }

      const { data, count, error } = await query
        .order(sortCol, { ascending: sortAsc })
        .range(from, to);

      if (error) {
        throw new Error(error.message);
      }
      
      const sanitizedData = (data as Trade[]).map(t => ({
        ...t,
        created_at: (!t.created_at.includes('Z') && !t.created_at.includes('+')) ? t.created_at + 'Z' : t.created_at
      }));

      return { data: sanitizedData, count: count || 0 };
    },
  });
}

import { calculatePnL } from './calculations';

export function useAddTrade() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tradeData: TradeFormData) => {
      // Intercept and calculate PnL locally before inserting
      const pnl = calculatePnL(
        tradeData.entry_price,
        tradeData.exit_price,
        tradeData.quantity,
        tradeData.type,
        tradeData.fees
      );

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      const dbPayload = {
        ...tradeData,
        strategy: tradeData.strategy === "" ? null : tradeData.strategy,
        notes: tradeData.notes === "" ? null : tradeData.notes,
        pnl: Number.isNaN(Number(pnl)) ? null : pnl,
        user_id: user?.id
      };

      const { data, error } = await supabase
        .from('trades')
        .insert([dbPayload])
        .select()
        .single();

      if (error) {
        throw new Error(error.message);
      }
      
      const t = data as Trade;
      return {
        ...t,
        created_at: (!t.created_at.includes('Z') && !t.created_at.includes('+')) ? t.created_at + 'Z' : t.created_at
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
    },
  });
}

export function useDeleteTrade() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from('trades')
        .delete()
        .eq('id', id);

      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
    },
  });
}

export function useUpdateTrade() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<TradeFormData> }) => {
      let pnl = undefined;
      
      // If price points changed, dynamically recalculate PNL
      if (data.entry_price !== undefined || data.exit_price !== undefined) {
        pnl = calculatePnL(
          data.entry_price as number,
          data.exit_price,
          data.quantity as number,
          data.type as 'buy' | 'sell',
          data.fees || 0
        );
      }

      const supabase = createClient();
      
      const updatePayload = {
        ...data,
        strategy: data.strategy === "" ? null : data.strategy,
        notes: data.notes === "" ? null : data.notes,
        ...(pnl !== undefined && !Number.isNaN(Number(pnl)) && { pnl })
      };

      const { data: updatedTrade, error } = await supabase
        .from('trades')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(error.message);
      }
      
      const t = updatedTrade as Trade;
      return {
        ...t,
        created_at: (!t.created_at.includes('Z') && !t.created_at.includes('+')) ? t.created_at + 'Z' : t.created_at
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
    },
  });
}

export function useUploadScreenshot() {
  return useMutation({
    mutationFn: async (file: File) => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated user cannot upload files");

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Math.random()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('screenshots')
        .upload(fileName, file, { cacheControl: '3600', upsert: false });

      if (error) throw new Error(error.message);

      // Fetch public URL
      const { data: { publicUrl } } = supabase.storage
        .from('screenshots')
        .getPublicUrl(fileName);

      return publicUrl;
    }
  });
}
