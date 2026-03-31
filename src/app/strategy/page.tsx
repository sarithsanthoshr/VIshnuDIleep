'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { useTrades, useStrategies, useAddStrategy, useDeleteStrategy } from '@/lib/queries';
import { calculateStats, formatINR } from '@/lib/calculations';
import { Target, Plus, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useForm } from 'react-hook-form';

interface StrategyForm {
  name: string;
  description: string;
}

export default function StrategyPage() {
  const { data: trades = [], isLoading: tradesLoading } = useTrades();
  const { data: strategies = [], isLoading: strategiesLoading } = useStrategies();
  
  const addStrategy = useAddStrategy();
  const deleteStrategy = useDeleteStrategy();

  const [modalOpen, setModalOpen] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<StrategyForm>();

  const onSubmit = (data: StrategyForm) => {
    addStrategy.mutate(data, {
      onSuccess: () => {
        setModalOpen(false);
        reset();
      }
    });
  };

  const strategyStats = useMemo(() => {
    // We map against the physical strategies table first
    return strategies.map(strat => {
      // Find all trades logically linked to this strategy by string
      const specificTrades = trades.filter(t => t.strategy?.trim() === strat.name.trim());
      const metrics = calculateStats(specificTrades);
      return {
        id: strat.id,
        name: strat.name,
        description: strat.description,
        metrics,
        tradeCount: specificTrades.length
      };
    }).sort((a, b) => b.tradeCount - a.tradeCount);
  }, [trades, strategies]);

  if (tradesLoading || strategiesLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse flex flex-col items-center justify-center h-[50vh]"><Loader2 className="w-8 h-8 animate-spin mb-4"/> Syncing Strategies...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Strategy Playbooks</h1>
        <Button onClick={() => setModalOpen(true)} className="bg-accent text-[#09090b] hover:bg-accent/80 font-semibold px-6 shadow-[0_0_15px_rgba(0,180,216,0.3)]">
          <Plus className="w-4 h-4 mr-2" /> Create Playbook
        </Button>
      </div>
      
      {strategyStats.length === 0 ? (
        <Card className="border-dashed bg-card/40 border-border/50">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center h-[50vh]">
             <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-6">
               <Target className="w-8 h-8 text-accent" />
             </div>
             <h3 className="font-bold text-xl mb-2">No Playbooks Found</h3>
             <p className="text-muted-foreground max-w-md mx-auto mb-6">Create dedicated strategy playbooks to track exactly which technical setups yield the highest Expectancy and Win Rates over time.</p>
             <Button onClick={() => setModalOpen(true)} className="bg-white/10 hover:bg-white/20">
               Build First Strategy
             </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {strategyStats.map((strat, i) => (
            <Card key={i} className="hover:shadow-[0_0_20px_rgba(0,180,216,0.05)] transition-all border-border/50 hover:border-accent/30 group relative overflow-hidden flex flex-col">
              <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-accent/0 via-accent/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-4 border-b border-white/5 relative bg-white/[0.02]">
                <button 
                  onClick={() => deleteStrategy.mutate(strat.id)} 
                  className="absolute top-4 right-4 p-1.5 text-muted-foreground/30 hover:text-danger hover:bg-danger/10 rounded-md transition-all opacity-0 group-hover:opacity-100"
                  title="Delete Strategy Playbook"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <CardTitle className="flex flex-col gap-1 pr-8">
                  <span className="truncate text-lg font-extrabold">{strat.name}</span>
                  {strat.description && <span className="text-xs font-normal text-muted-foreground line-clamp-2 leading-relaxed">{strat.description}</span>}
                </CardTitle>
                <div className="mt-4 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/40 border border-white/10 w-fit">
                  {strat.tradeCount} Execute{strat.tradeCount !== 1 && 's'}
                </div>
              </CardHeader>
              <CardContent className="pt-5 flex-1 flex flex-col justify-end">
                <div className="space-y-4 text-sm font-medium">
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Win Rate</span>
                      <span className="text-foreground tracking-tight font-extrabold">{strat.metrics.winRate.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden flex">
                       <div style={{ width: `${strat.metrics.winRate}%` }} className="bg-accent h-full shadow-[0_0_10px_rgba(0,180,216,0.5)] transition-all" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-muted-foreground text-xs uppercase tracking-wider font-bold">W/L Ratio</span>
                      <span className="text-foreground tracking-tight font-extrabold">{strat.metrics.winLossRatio.toFixed(2)}</span>
                    </div>
                    <div className="h-2 w-full bg-danger/20 rounded-full overflow-hidden flex">
                       <div style={{ flex: strat.metrics.winLossRatio }} className="bg-success h-full shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all" />
                       <div style={{ flex: 1 }} className="bg-transparent h-full" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Expectancy</span>
                    <span className="text-foreground tracking-tight font-extrabold">{formatINR(strat.metrics.expectancy)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-white/5 mt-1">
                    <span className="text-muted-foreground uppercase text-xs tracking-wider font-bold">Net Yield</span>
                    <span className={`font-extrabold text-lg tracking-tighter ${strat.metrics.totalPnL > 0 ? 'text-success' : strat.metrics.totalPnL < 0 ? 'text-danger' : 'text-foreground'}`}>
                      {formatINR(strat.metrics.totalPnL, strat.metrics.totalPnL > 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* CREATE STRATEGY MODAL */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Strategy Playbook">
        <form className="space-y-4 pt-4" onSubmit={handleSubmit(onSubmit)}>
          <Input 
            label="Strategy Name" 
            placeholder="e.g. Opening Range Breakout" 
            {...register('name', { required: 'Name is required' })} 
            error={errors.name?.message} 
          />
          <div className="flex flex-col gap-1.5">
             <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Playbook Description (Optional)</label>
             <textarea 
                className="w-full min-h-[100px] rounded-lg border border-white/5 bg-black/20 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent resize-none"
                placeholder="Define your entry/exit rules, timeframe, and indicators..."
                {...register('description')}
             />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-border mt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" isLoading={addStrategy.isPending} className="bg-accent text-[#09090b] hover:bg-accent/80 font-bold px-6">Save Playbook</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
