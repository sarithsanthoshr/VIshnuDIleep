'use client';

import React, { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import { useTrades } from '@/lib/queries';
import { calculateStats, formatINR } from '@/lib/calculations';
import { format } from 'date-fns';
import { ArrowUpRight, ArrowDownRight, Target, Activity, Flame, Calendar as CalendarIcon, Hash } from 'lucide-react';

export default function DashboardPage() {
  const { data: trades, isLoading } = useTrades();

  const { stats, streakSequence, chartData, topSymbols, activityHeatmap } = useMemo(() => {
    if (!trades) return { stats: null, streakSequence: [], chartData: [], topSymbols: [], activityHeatmap: [] };

    const st = calculateStats(trades);
    const asc = [...trades].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const recentAsc = asc.slice(-20);
    const streaks = recentAsc.map(t => (t.pnl || 0) > 0 ? 'W' : 'L').slice(-6);

    let cumulative = 0;
    const cData = asc.map(t => {
      cumulative += (t.pnl || 0);
      return { 
         // Force IST representation in the Sparkline label
         date: new Date(t.created_at).toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' }), 
         pnl: cumulative 
      };
    });

    // Symbols Traded aggregation
    const symbolMap: Record<string, { count: number, pnl: number }> = {};
    for (const t of trades) {
      if (!symbolMap[t.symbol]) symbolMap[t.symbol] = { count: 0, pnl: 0 };
      symbolMap[t.symbol].count += 1;
      symbolMap[t.symbol].pnl += (t.pnl || 0);
    }
    const tSymbols = Object.entries(symbolMap)
      .map(([symbol, data]) => ({ symbol, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    // Activity Heatmap (Last 28 days securely synced mathematically to browser local day)
    const heatmap: { key: string, date: Date, pnl: number, active: boolean }[] = [];
    const today = new Date();
    
    for (let i = 27; i >= 0; i--) {
       // Using native date math to avoid midnight string parsing errors
       const d = new Date(today);
       d.setDate(today.getDate() - i);
       
       const targetDateStr = format(d, 'yyyy-MM-dd'); 
       
       const tradesOnDay = trades.filter(t => {
         // Force DB to Asia/Kolkata offset before matching to visual calendar string
         const tradeISTStr = new Date(t.created_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
         return tradeISTStr === targetDateStr;
       });
       
       const dayPnl = tradesOnDay.reduce((sum, t) => sum + (t.pnl || 0), 0);
       
       heatmap.push({ 
         key: targetDateStr, 
         date: d, 
         pnl: dayPnl, 
         active: tradesOnDay.length > 0 
       });
    }

    return { stats: st, streakSequence: streaks, chartData: cData, topSymbols: tSymbols, activityHeatmap: heatmap };
  }, [trades]);

  const recentTrades = trades?.slice(0, 5) || [];

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Syncing Overview...</div>;
  }

  if (!stats) return null;

  const isProfitable = stats.totalPnL >= 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
      </div>

      {/* BENTO BOX FLAT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* HERO NODE: NET PROFIT */}
        <div className="col-span-1 lg:col-span-2 bg-black/20 border border-white/5 rounded-3xl p-6 lg:p-10 flex flex-col justify-between relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5">
              <Activity className="w-48 h-48" />
           </div>
           
           <div className="relative z-10 flex flex-col flex-1">
             <div className="flex items-center gap-2 mb-3 text-muted-foreground font-semibold uppercase tracking-widest text-xs">
                <span>Net Trading Profit</span>
                {isProfitable ? <ArrowUpRight className="w-4 h-4 text-emerald-500" /> : <ArrowDownRight className="w-4 h-4 text-red-400" />}
             </div>
             <div className="text-6xl lg:text-8xl font-black tracking-tighter leading-none drop-shadow-sm" style={{ color: isProfitable ? '#10b981' : '#f87171' }}>
               {formatINR(stats.totalPnL, true)}
             </div>
             <div className="mt-8 flex gap-8">
               <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Total Executions</span>
                  <span className="text-2xl font-extrabold text-foreground/90">{trades?.length || 0}</span>
               </div>
               <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">System Expectancy</span>
                  <span className="text-2xl font-extrabold" style={{ color: stats.expectancy >= 0 ? '#10b981' : '#f87171' }}>{formatINR(stats.expectancy)}</span>
               </div>
             </div>
           </div>

           {/* Ambient Sparkline - Strictly contained to the bottom visually without overlapping text */}
           <div className="h-[80px] lg:h-[100px] w-[100%] absolute bottom-0 left-0 right-0 z-0 pointer-events-none opacity-30">
               {chartData.length > 0 && (
                 <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                   <AreaChart data={chartData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                     <defs>
                       <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor={isProfitable ? "#10b981" : "#e63946"} stopOpacity={0.4}/>
                         <stop offset="95%" stopColor={isProfitable ? "#10b981" : "#e63946"} stopOpacity={0}/>
                       </linearGradient>
                     </defs>
                     <Tooltip 
                        contentStyle={{ backgroundColor: '#000000', border: '1px solid #27272a', borderRadius: '12px' }}
                        itemStyle={{ color: '#fafafa', fontWeight: 600 }}
                     />
                     <Area type="monotone" dataKey="pnl" stroke={isProfitable ? "#10b981" : "#e63946"} fillOpacity={1} fill="url(#colorPnl)" strokeWidth={2} />
                   </AreaChart>
                 </ResponsiveContainer>
               )}
           </div>
        </div>

        {/* SECONDARY FLAT BENTO COLUMN */}
        <div className="col-span-1 flex flex-col gap-6">
           
            <div className="bg-black/20 border border-white/5 rounded-3xl p-8 flex-1 flex flex-col justify-center">
              <div className="flex items-center justify-between mb-5">
                 <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Target className="w-4 h-4"/> Win Rate</span>
                 <span className="text-2xl font-black text-foreground tracking-tighter">{stats.winRate.toFixed(1)}%</span>
              </div>
              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden flex">
                 <div style={{ width: `${stats.winRate}%` }} className="bg-success h-full transition-all" />
                 <div style={{ width: `${100 - stats.winRate}%` }} className="bg-danger/80 h-full" />
              </div>
              <div className="mt-6 flex justify-between items-end border-t border-white/5 pt-4">
                 <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-muted-foreground/90 uppercase font-bold tracking-widest">W/L Ratio</span>
                    <span className="text-lg font-black text-foreground/90">{stats.winLossRatio.toFixed(2)}</span>
                 </div>
                 <div className="flex gap-6">
                    <div className="flex flex-col items-end gap-1">
                       <span className="text-[10px] text-success font-black tracking-widest uppercase">Best Session</span>
                       <span className="text-lg font-black text-success leading-none">{formatINR(stats.bestDay)}</span>
                       <span className="text-[11px] text-foreground font-bold tracking-tight bg-success/10 px-2 py-0.5 rounded-md">{stats.bestDayDate}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                       <span className="text-[10px] text-danger font-black tracking-widest uppercase">Worst Session</span>
                       <span className="text-lg font-black text-danger leading-none">{formatINR(stats.worstDay)}</span>
                       <span className="text-[11px] text-foreground font-bold tracking-tight bg-danger/10 px-2 py-0.5 rounded-md">{stats.worstDayDate}</span>
                    </div>
                 </div>
              </div>
            </div>

           {/* DRAWDOWN & STREAKS UI */}
           <div className="bg-black/20 border border-white/5 rounded-3xl p-8 flex-1 flex flex-col justify-center">
             <div className="flex items-center justify-between mb-5">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Flame className="w-4 h-4"/> Drawdown</span>
                <span className="text-2xl font-black text-red-400 tracking-tight">{formatINR(-stats.maxDrawdown, false)}</span>
             </div>
             <div className="mt-2">
                <span className="text-[10px] text-muted-foreground font-extrabold uppercase tracking-widest mb-2 block">Recent Momentum</span>
                <div className="flex gap-2 items-center h-6 mt-1">
                   {streakSequence.map((res, idx) => (
                      <div key={idx} className={`w-3.5 h-3.5 rounded-full ${res === 'W' ? 'bg-emerald-500' : 'bg-red-400'}`} />
                   ))}
                   <span className="ml-2 text-xs font-bold text-muted-foreground tracking-widest">({stats.maxWinStreak}W / {stats.maxLossStreak}L)</span>
                </div>
             </div>
           </div>

        </div>
      </div>

      {/* SECONDARY FLAT ROW (New Modules) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* SYMBOLS TRADED */}
         <div className="col-span-1 lg:col-span-2 bg-black/20 border border-white/5 rounded-3xl p-6 lg:p-8 flex flex-col">
            <div className="flex items-center gap-2 mb-6 text-foreground font-bold text-lg">
               <Hash className="w-5 h-5 text-muted-foreground" />
               <h2>Symbols Traded</h2>
            </div>
            
            <div className="flex-1 flex flex-col gap-0 justify-center">
               {topSymbols.length === 0 && (
                 <div className="w-full text-center text-muted-foreground py-8">No symbols traded yet.</div>
               )}
               {topSymbols.map((item) => (
                  <div key={item.symbol} className="flex justify-between items-center py-4 border-b border-white/[0.02] last:border-0 hover:bg-white/[0.02] -mx-4 px-4 rounded-xl transition-colors group cursor-default">
                    <div className="flex flex-col gap-1">
                       <span className="font-extrabold text-foreground tracking-tight text-xl group-hover:text-emerald-400 transition-colors uppercase">{item.symbol}</span>
                       <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{item.count} Executions</span>
                    </div>
                    <span className={`text-lg font-extrabold tracking-tight ${item.pnl >= 0 ? 'text-emerald-500' : 'text-red-400'}`}>
                       {formatINR(item.pnl, true)}
                    </span>
                  </div>
               ))}
            </div>
         </div>

         {/* CALENDAR HEATMAP */}
         <div className="col-span-1 bg-black/20 border border-white/5 rounded-3xl p-6 lg:p-8 flex flex-col">
            <div className="flex items-center gap-2 mb-6 text-foreground font-bold text-lg">
               <CalendarIcon className="w-5 h-5 text-muted-foreground" />
               <h2>Activity Calendar</h2>
            </div>

            <div className="flex-1 grid grid-cols-7 gap-2">
               {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                 <div key={i} className="text-center text-[10px] font-bold text-muted-foreground uppercase">{day}</div>
               ))}
               
               {/* Pad the grid if 28 days doesn't start on Sunday (Approximation for simple visual) */}
               {Array.from({ length: activityHeatmap[0]?.date.getDay() || 0 }).map((_, i) => (
                 <div key={`empty-${i}`} className="aspect-square opacity-0"></div>
               ))}

               {activityHeatmap.map((day) => (
                 <div 
                   key={day.key} 
                   className={`group relative aspect-square rounded-md border border-white/5 flex items-center justify-center text-[10px] font-bold transition-colors cursor-pointer
                     ${day.active 
                        ? (day.pnl >= 0 ? 'bg-success/20 text-success border-success/30 hover:bg-success/30' : 'bg-[#f87171]/20 text-[#f87171] border-[#f87171]/30 hover:bg-[#f87171]/30') 
                        : 'bg-white/[0.02] text-muted-foreground/30 hover:bg-white/[0.05]'}
                   `}
                 >
                   {format(day.date, 'd')}
                   
                   {/* Premium Instant UI Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max min-w-[120px] px-3 py-2 bg-[#09090b] border border-white/10 rounded-xl shadow-2xl shadow-black/50 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 z-50 flex flex-col items-center pb-2.5">
                       <span className="text-[9px] uppercase tracking-widest text-muted-foreground font-black mb-1">{format(day.date, 'MMMM d, yyyy')}</span>
                       <span className={`text-sm font-black tracking-tight ${day.active ? (day.pnl >= 0 ? 'text-success' : 'text-[#f87171]') : 'text-foreground/80'}`}>
                         {day.active ? formatINR(day.pnl, true) : 'No Executions'}
                       </span>
                      {/* Arrow Down */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-white/10">
                        <div className="absolute -top-[6px] -left-[4px] border-[4px] border-transparent border-t-[#09090b]"></div>
                      </div>
                   </div>
                 </div>
               ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground w-full">
               <span>Last 28 Days</span>
                <div className="flex gap-2">
                   <span className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-success/40"></div> Win</span>
                   <span className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-[#f87171]/40"></div> Loss</span>
                </div>
            </div>
         </div>
      </div>

      {/* MINIMALIST LEDGER */}
      <div className="mt-6 bg-black/10 border border-white/5 rounded-3xl pb-2 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-white/5">
           <h3 className="text-lg font-bold text-foreground">Recent Executions</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="border-b border-white/5 hover:bg-transparent">
              <TableHead className="pl-8 font-semibold text-muted-foreground">Asset</TableHead>
              <TableHead className="font-semibold text-muted-foreground">Direction</TableHead>
              <TableHead className="font-semibold text-muted-foreground">Entry</TableHead>
              <TableHead className="font-semibold text-muted-foreground">Exit</TableHead>
              <TableHead className="text-right pr-8 font-semibold text-muted-foreground">Realized P&L</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="border-0">
            {recentTrades.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground font-medium">
                  No execution ledger history.
                </TableCell>
              </TableRow>
            )}
            {recentTrades.map((trade) => {
              return (
                <TableRow key={trade.id} className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors group cursor-default">
                  <TableCell className="pl-8 font-extrabold text-foreground/80 group-hover:text-foreground transition-colors">{trade.symbol.toUpperCase()}</TableCell>
                  <TableCell>
                    <span className={`uppercase text-[10px] tracking-widest px-2.5 py-1 rounded-full font-bold ${trade.type === 'buy' ? 'bg-success/10 text-success' : 'bg-[#f87171]/10 text-[#f87171]'}`}>
                      {trade.type === 'buy' ? 'Long' : 'Short'}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-semibold">{formatINR(trade.entry_price)}</TableCell>
                  <TableCell className="text-muted-foreground font-semibold">{trade.exit_price ? formatINR(trade.exit_price) : '-'}</TableCell>
                  <TableCell className="text-right pr-8 font-extrabold tracking-tight">
                    <span style={{ color: trade.pnl === null ? '#a1a1aa' : Number(trade.pnl) > 0 ? '#10b981' : Number(trade.pnl) < 0 ? '#f87171' : '#a1a1aa' }}>
                      {trade.pnl !== null ? formatINR(trade.pnl, true) : 'Open'}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

    </div>
  );
}
