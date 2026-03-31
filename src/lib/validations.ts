import { z } from 'zod';

export const tradeSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  type: z.enum(['buy', 'sell']),
  entry_price: z.number().min(0.000001, 'Invalid price'),
  exit_price: z.number().optional().nullable(),
  quantity: z.number().min(0.000001, 'Quantity is required'),
  stop_loss: z.number().optional().nullable(),
  take_profit: z.number().optional().nullable(),
  fees: z.number().optional(),
  strategy: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  image_url: z.string().optional().nullable()
});

export type TradeFormData = z.infer<typeof tradeSchema>;
