'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Cell } from 'recharts';
import { useFilteredAnalysisTrades, useStrategies } from '@/lib/queries';
import { calculateStats, formatINR } from '@/lib/calculations';
import { Target, Filter, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [symbol, setSymbol] = useState('');
  const [strategy, setStrategy] = useState('');

  const { data: trades = [], isLoading } = useFilteredAnalysisTrades({
    startDate: startDate || undefined,
    endDate: endDate ? new Date(new Date(endDate).getTime() + 86400000).toISOString() : undefined, // Include end of day
    symbol: symbol || undefined,
    strategy: strategy || undefined
  });

  const { data: officialStrategies = [] } = useStrategies();

  const { strategyData, assetData } = useMemo(() => {
    // 1. Strategy Chart (Net P&L per Strategy)
    const uniqueStrategies = Array.from(new Set(trades.map(t => t.strategy?.trim()).filter(Boolean)));
    const stratDistribution = uniqueStrategies.map(strat => {
      const specificTrades = trades.filter(t => t.strategy?.trim() === strat);
      const metrics = calculateStats(specificTrades);
      return {
        name: strat,
        pnl: metrics.totalPnL,
        count: specificTrades.length
      };
    }).sort((a, b) => b.pnl - a.pnl);

    // 2. Asset Chart (Net P&L per Symbol)
    const uniqueAssets = Array.from(new Set(trades.map(t => t.symbol?.trim().toUpperCase()).filter(Boolean)));
    const assetDistribution = uniqueAssets.map(sym => {
      const specificTrades = trades.filter(t => t.symbol?.trim().toUpperCase() === sym);
      const metrics = calculateStats(specificTrades);
      return {
        name: sym,
        pnl: metrics.totalPnL,
        count: specificTrades.length
      };
    }).sort((a, b) => b.pnl - a.pnl); // Sort by highest profitable asset

    return { strategyData: stratDistribution, assetData: assetDistribution };
  }, [trades]);

  if (isLoading && trades.length === 0) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse flex flex-col items-center justify-center h-[50vh]"><Loader2 className="w-8 h-8 animate-spin mb-4"/> Syncing Analytical DB Views...</div>;
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter text-foreground">Advanced Analytics</h1>
          <p className="text-muted-foreground font-medium text-sm mt-1">Deep structural distribution of your trading ledger.</p>
        </div>
        
        {/* COMPACT GLASS FILTER BAR */}
        <div className="flex flex-wrap items-center gap-3 p-2 bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl shadow-xl">
           <div className="flex items-center gap-2 px-3 border-r border-white/5 h-8">
              <Filter className="w-3.5 h-3.5 text-accent" />
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Filters</span>
           </div>
           <input 
             type="date" 
             value={startDate} 
             onChange={(e) => setStartDate(e.target.value)}
             className="bg-transparent border-0 text-xs font-bold text-foreground focus:ring-0 cursor-pointer hover:text-accent transition-colors"
           />
           <span className="text-muted-foreground/30 text-[10px] font-bold">TO</span>
           <input 
             type="date" 
             value={endDate} 
             onChange={(e) => setEndDate(e.target.value)}
             className="bg-transparent border-0 text-xs font-bold text-foreground focus:ring-0 cursor-pointer hover:text-accent transition-colors"
           />
           <div className="h-4 w-[1px] bg-white/5 mx-1" />
           <select 
             value={strategy}
             onChange={(e) => setStrategy(e.target.value)}
             className="bg-transparent border-0 text-xs font-bold text-foreground focus:ring-0 cursor-pointer hover:text-accent transition-colors pr-8 uppercase tracking-tight"
           >
             <option value="">All Strategies</option>
             {officialStrategies.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
           </select>
        </div>
      </div>

      {/* TOP SUMMARY BENTO ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-black/20 border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <Target className="w-24 h-24" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">Dominant Strategy</span>
            <div className="flex items-baseline gap-2">
               <span className="text-2xl font-black text-foreground tracking-tighter">{strategyData[0]?.name || 'N/A'}</span>
               <span className={`text-xs font-bold ${ (strategyData[0]?.pnl || 0) >= 0 ? 'text-success' : 'text-danger' }`}>
                  {formatINR(strategyData[0]?.pnl, true)}
               </span>
            </div>
         </div>

         <div className="bg-black/20 border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <Loader2 className="w-24 h-24" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">Preferred Asset</span>
            <div className="flex items-baseline gap-2">
               <span className="text-2xl font-black text-foreground tracking-tighter uppercase">{assetData[0]?.name || 'N/A'}</span>
               <span className="text-xs font-bold text-muted-foreground">
                  {assetData[0]?.count || 0} Trades
               </span>
            </div>
         </div>

         <div className="bg-success/5 border border-success/10 rounded-3xl p-6 relative overflow-hidden group">
            <span className="text-[10px] font-black uppercase tracking-widest text-success/60 block mb-2">Net Filtered P&L</span>
            <div className="flex items-baseline gap-2">
               <span className={`text-3xl font-black tracking-tighter ${ (trades.reduce((s,t) => s + (t.pnl || 0), 0)) >= 0 ? 'text-success' : 'text-danger' }`}>
                  {formatINR(trades.reduce((s,t) => s + (t.pnl || 0), 0), true)}
               </span>
            </div>
         </div>
      </div>

      {/* Filter bar removed from here and moved to header */}

      
      {strategyData.length === 0 && assetData.length === 0 ? (
        <Card className="border-dashed bg-card/40 border-border/50">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center h-64">
             <Target className="w-10 h-10 text-muted-foreground/50 mb-4" />
             <h3 className="font-semibold text-lg">Not Enough Data</h3>
             <p className="text-muted-foreground max-w-sm mt-2">Create multiple closed trades tagging unique specific symbols or strategies to view your structural analytics!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card className="border-white/5 bg-black/20 rounded-3xl overflow-hidden shadow-2xl">
            <CardHeader className="border-b border-white/5 pb-4">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-muted-foreground">Strategy Alpha</CardTitle>
            </CardHeader>
            <CardContent className="h-96 pt-8">
              {strategyData.length > 0 ? (
                <div style={{ width: '100%', height: '100%', minHeight: 1 }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <BarChart data={strategyData} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} fontWeight={900} tickLine={false} axisLine={false} width={100} />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.03)', radius: 10}}
                        contentStyle={{ backgroundColor: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}
                        itemStyle={{ color: '#fafafa', fontWeight: 900, textTransform: 'uppercase', fontSize: '10px' }}
                        formatter={(value: any) => [formatINR(Number(value), true), "Alpha"]}
                      />
                      <Bar dataKey="pnl" radius={10} barSize={32}>
                         {strategyData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f87171'} />
                         ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-xs font-bold uppercase tracking-widest animate-pulse">No strategy signatures detected.</div>
              )}
            </CardContent>
          </Card>
          
          <Card className="border-white/5 bg-black/20 rounded-3xl overflow-hidden shadow-2xl">
            <CardHeader className="border-b border-white/5 pb-4">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-muted-foreground">Asset Performance Tracker</CardTitle>
            </CardHeader>
            <CardContent className="h-96 pt-8">
               {assetData.length > 0 ? (
                <div style={{ width: '100%', height: '100%', minHeight: 1 }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <BarChart data={assetData} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} fontWeight={900} tickLine={false} axisLine={false} width={100} />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.03)', radius: 10}}
                        contentStyle={{ backgroundColor: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}
                        itemStyle={{ color: '#fafafa', fontWeight: 900, textTransform: 'uppercase', fontSize: '10px' }}
                        formatter={(value: any) => [formatINR(Number(value), true), "Value"]}
                      />
                      <Bar dataKey="pnl" radius={10} barSize={32}>
                         {assetData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f87171'} />
                         ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-xs font-bold uppercase tracking-widest animate-pulse">No asset signatures detected.</div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
