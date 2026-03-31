'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Plus, Trash2, Loader2, BookOpen, TrendingUp, TrendingDown, Eye, ArrowUp, ArrowDown } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { tradeSchema, TradeFormData } from '@/lib/validations';
import { useTrades, useAddTrade, useDeleteTrade, useUpdateTrade, useUploadScreenshot, usePaginatedTrades } from '@/lib/queries';
import { useStore } from '@/store/useStore';
import { formatINR, calculateStats } from '@/lib/calculations';

export default function JournalPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState<string | null>(null);
  const [viewTrade, setViewTrade] = useState<any>(null);
  const [tradeToDelete, setTradeToDelete] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState('created_at');
  const [sortAsc, setSortAsc] = useState(false);
  const limit = 10;
  
  const { searchQuery } = useStore();
  
  const { data: allTrades = [] } = useTrades(); // For accurate Ledger Stats
  const { data: paginatedData, isLoading } = usePaginatedTrades({ page, limit, search: searchQuery, sortCol, sortAsc });
  const trades = paginatedData?.data || [];
  const totalCount = paginatedData?.count || 0;
  const totalPages = Math.ceil(totalCount / limit);

  const addTrade = useAddTrade();
  const deleteTrade = useDeleteTrade();
  const updateTrade = useUpdateTrade();
  const uploadScreenshot = useUploadScreenshot();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<TradeFormData>({
    resolver: zodResolver(tradeSchema),
    defaultValues: { type: 'buy', fees: 0 }
  });

  const onSubmit = (data: TradeFormData) => {
    if (editingTradeId) {
      updateTrade.mutate({ id: editingTradeId, data }, {
        onSuccess: () => {
          setModalOpen(false);
          setEditingTradeId(null);
          reset();
        }
      });
    } else {
      addTrade.mutate(data, {
        onSuccess: () => {
          setModalOpen(false);
          reset();
        }
      });
    }
  };

  const handleEdit = (trade: any) => {
    setEditingTradeId(trade.id);
    reset(trade);
    setModalOpen(true);
  };

  const handleDuplicate = (trade: any) => {
    const { id, created_at, user_id, pnl, ...rest } = trade;
    addTrade.mutate(rest);
  };

  const currentImage = watch('image_url');

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
       const url = await uploadScreenshot.mutateAsync(file);
       setValue('image_url', url);
    } catch (err) {
       console.error("Upload failed", err);
    } finally {
       setUploadingImage(false);
    }
  };

  const stats = calculateStats(allTrades);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Trade Journal</h1>
        <Button onClick={() => setModalOpen(true)} className="bg-accent text-[#09090b] hover:bg-accent/80 font-semibold px-6 shadow-lg shadow-accent/20">
          <Plus className="w-5 h-5 mr-2" />
          Log New Trade
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 md:gap-8">
        <div className="xl:col-span-3">
          <Card className="border-white/5 bg-black/10 shadow-xl overflow-hidden rounded-3xl pb-2">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-white/5 hover:bg-transparent">
                    <TableHead className="pl-8 font-bold text-[11px] uppercase tracking-widest text-muted-foreground cursor-pointer hover:text-accent select-none transition-colors" onClick={() => { setSortCol('created_at'); setSortAsc(!sortAsc); }}>
                      <div className="flex items-center gap-1">Date {sortCol === 'created_at' && (sortAsc ? <ArrowUp className="w-3 h-3"/> : <ArrowDown className="w-3 h-3"/>)}</div>
                    </TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-widest text-muted-foreground cursor-pointer hover:text-accent select-none transition-colors" onClick={() => { setSortCol('symbol'); setSortAsc(!sortAsc); }}>
                      <div className="flex items-center gap-1">Symbol {sortCol === 'symbol' && (sortAsc ? <ArrowUp className="w-3 h-3"/> : <ArrowDown className="w-3 h-3"/>)}</div>
                    </TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-widest text-muted-foreground">Direction</TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-widest text-muted-foreground">Strategy</TableHead>
                    <TableHead className="text-right font-bold text-[11px] uppercase tracking-widest text-muted-foreground cursor-pointer hover:text-accent select-none transition-colors" onClick={() => { setSortCol('entry_price'); setSortAsc(!sortAsc); }}>
                      <div className="flex items-center justify-end gap-1">Entry {sortCol === 'entry_price' && (sortAsc ? <ArrowUp className="w-3 h-3"/> : <ArrowDown className="w-3 h-3"/>)}</div>
                    </TableHead>
                    <TableHead className="text-right font-bold text-[11px] uppercase tracking-widest text-muted-foreground">Exit</TableHead>
                    <TableHead className="text-right pr-6 font-bold text-[11px] uppercase tracking-widest text-muted-foreground cursor-pointer hover:text-accent select-none transition-colors" onClick={() => { setSortCol('pnl'); setSortAsc(!sortAsc); }}>
                      <div className="flex items-center justify-end gap-1">Net P&L {sortCol === 'pnl' && (sortAsc ? <ArrowUp className="w-3 h-3"/> : <ArrowDown className="w-3 h-3"/>)}</div>
                    </TableHead>
                    <TableHead className="w-40 pr-6 text-right font-bold text-[11px] uppercase tracking-widest text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="border-0">
                  {isLoading && (
                    <TableRow>
                      <TableCell colSpan={8} className="h-48 text-center text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 opacity-50" />
                        Loading registry...
                      </TableCell>
                    </TableRow>
                  )}
                  
                  {!isLoading && (!trades || trades.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={8} className="h-48 text-center text-muted-foreground">
                        <BookOpen className="w-8 h-8 mx-auto mb-4 opacity-30" />
                        No trades physically logged. Click "Log New Trade" to begin tracking.
                      </TableCell>
                    </TableRow>
                  )}

                  {trades?.map((trade) => {
                    const date = new Date(trade.created_at).toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', year: 'numeric' });
                    const pnlValue = trade.pnl !== null ? Number(trade.pnl) : null;
                    
                    return (
                      <TableRow key={trade.id} className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors group cursor-default">
                        <TableCell className="text-muted-foreground font-semibold pl-8">{date}</TableCell>
                        <TableCell className="font-extrabold text-foreground/80 group-hover:text-foreground transition-colors">{trade.symbol.toUpperCase()}</TableCell>
                        <TableCell>
                          <span className={`uppercase text-[10px] tracking-widest px-2.5 py-1 rounded-full font-bold inline-block ${trade.type === 'buy' ? 'bg-success/10 text-success' : 'bg-[#f87171]/10 text-[#f87171]'}`}>
                            {trade.type === 'buy' ? "Long" : "Short"}
                          </span>
                        </TableCell>
                        <TableCell className="font-bold text-foreground/80 tracking-tight">{trade.strategy || '-'}</TableCell>
                        <TableCell className="text-right font-bold text-muted-foreground">{formatINR(trade.entry_price)}</TableCell>
                        <TableCell className="text-right font-bold text-muted-foreground">{trade.exit_price ? formatINR(trade.exit_price) : '-'}</TableCell>
                        <TableCell className="text-right pr-6 font-extrabold tracking-tight">
                          <span style={{ color: trade.pnl === null ? '#a1a1aa' : Number(trade.pnl) > 0 ? '#10b981' : Number(trade.pnl) < 0 ? '#f87171' : '#a1a1aa' }}>
                            {trade.pnl !== null ? formatINR(trade.pnl, true) : 'Open'}
                          </span>
                        </TableCell>
                        <TableCell className="pr-6">
                          <div className="flex items-center justify-end gap-1.5 opacity-100">
                            <button 
                              onClick={() => setViewTrade(trade)}
                              className="p-1.5 bg-black/40 text-muted-foreground hover:text-accent hover:bg-accent/10 border border-white/5 rounded-lg transition-all"
                              title="View Trade Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleEdit(trade)}
                              className="px-2 py-1.5 bg-black/40 text-muted-foreground/80 hover:text-accent hover:bg-accent/10 border border-white/5 rounded-lg transition-all"
                              title="Edit Trade"
                            >
                              <span className="text-[10px] font-black uppercase tracking-widest">Edit</span>
                            </button>
                            <button 
                              onClick={() => handleDuplicate(trade)}
                              className="p-1.5 bg-black/40 text-muted-foreground hover:text-foreground hover:bg-white/10 border border-white/5 rounded-lg transition-all"
                              disabled={addTrade.isPending}
                              title="Duplicate Trade"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => setTradeToDelete(trade.id)}
                              className="p-1.5 bg-red-400/10 text-red-400/80 hover:text-red-400 hover:bg-red-400/20 border border-red-400/10 hover:border-red-400/30 rounded-lg transition-all"
                              title="Delete Trade"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              
              {!isLoading && totalCount > 0 && (
                <div className="flex justify-between items-center px-8 py-5 border-t border-white/5 bg-black/20">
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">Showing {(page - 1) * limit + 1} to {Math.min(page * limit, totalCount)} of {totalCount} trades</span>
                  <div className="flex items-center gap-4">
                    <Button variant="secondary" size="sm" onClick={() => setPage(page-1)} disabled={page <= 1} className="bg-white/5 border-white/10 hover:bg-white/10 font-bold px-4 text-xs tracking-wider">PREV</Button>
                    <div className="text-[11px] font-bold tracking-widest text-foreground/80 bg-black/40 px-3 py-1.5 rounded-md border border-white/5">PAGE {page} / {totalPages || 1}</div>
                    <Button variant="secondary" size="sm" onClick={() => setPage(page+1)} disabled={page >= totalPages} className="bg-white/5 border-white/10 hover:bg-white/10 font-bold px-4 text-xs tracking-wider">NEXT</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar Stats (Destroys Empty Space) */}
        <div className="xl:col-span-1 space-y-6">
           <Card className="border-white/5 bg-gradient-to-br from-card/80 to-card/40 shadow-xl overflow-hidden">
             <div className="h-1 w-full bg-accent/80" />
             <CardHeader className="pb-2">
               <CardTitle className="text-lg flex items-center gap-2">
                 <BookOpen className="w-5 h-5 text-accent" /> Ledger Context
               </CardTitle>
             </CardHeader>
             <CardContent className="space-y-4 pt-4">
                <div className="flex justify-between items-center p-3 rounded-xl bg-black/20 border border-white/5">
                  <span className="text-sm font-medium text-muted-foreground">Total P&L</span>
                  <span className={`font-bold ${stats.totalPnL >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatINR(stats.totalPnL, true)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-black/20 border border-white/5">
                  <span className="text-sm font-medium text-muted-foreground">Journaled</span>
                  <span className="font-bold text-foreground">
                    {stats.closedTrades} Trades
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-black/20 border border-white/5">
                  <span className="text-sm font-medium text-muted-foreground">Accuracy</span>
                  <span className="font-bold text-accent">
                    {stats.winRate.toFixed(1)}%
                  </span>
                </div>

                <div className="pt-6">
                  <Button onClick={() => setModalOpen(true)} className="w-full bg-white/5 text-foreground hover:bg-white/10 border border-white/10 transition-colors">
                     Quick Add
                  </Button>
                </div>
             </CardContent>
           </Card>
        </div>
      </div>

      <Modal className="max-w-3xl lg:max-w-4xl w-full" isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditingTradeId(null); reset(); }} title={editingTradeId ? "Edit Trade" : "Log New Trade"}>
        <form className="mt-2 p-2 md:p-4" onSubmit={handleSubmit(onSubmit)}>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 overflow-y-auto max-h-[75vh] px-2 py-4">
            
            {/* LEFT COLUMN: CORE PRICING & DATA */}
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Symbol" placeholder="e.g. AAPL" {...register('symbol')} error={errors.symbol?.message} />
                <Select 
                  label="Direction" 
                  options={[
                    { label: 'Long', value: 'buy' },
                    { label: 'Short', value: 'sell' }
                  ]}
                  {...register('type')} 
                  error={errors.type?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input label="Quantity" type="number" step="0.0001" {...register('quantity', { valueAsNumber: true })} error={errors.quantity?.message} />
                <Input label="Strategy" placeholder="Strategy tag" {...register('strategy')} error={errors.strategy?.message} />
              </div>

              <div className="border border-white/5 bg-black/20 rounded-xl p-5 grid grid-cols-2 gap-5 shadow-inner">
                <Input label="Entry Price" type="number" step="0.0001" {...register('entry_price', { valueAsNumber: true })} error={errors.entry_price?.message} />
                <Input label="Exit Price (Optional)" type="number" step="0.0001" {...register('exit_price', { setValueAs: v => (v === "" || Number.isNaN(Number(v))) ? null : parseFloat(v) })} error={errors.exit_price?.message} />
                <Input label="Stop Loss (Optional)" type="number" step="0.0001" {...register('stop_loss', { setValueAs: v => (v === "" || Number.isNaN(Number(v))) ? null : parseFloat(v) })} error={errors.stop_loss?.message} />
                <Input label="Take Profit (Optional)" type="number" step="0.0001" {...register('take_profit', { setValueAs: v => (v === "" || Number.isNaN(Number(v))) ? null : parseFloat(v) })} error={errors.take_profit?.message} />
                <div className="col-span-2 pt-2 border-t border-white/5">
                   <Input label="Fees / Commission (Optional)" type="number" step="0.01" {...register('fees', { setValueAs: v => (v === "" || Number.isNaN(Number(v))) ? 0 : parseFloat(v) })} error={errors.fees?.message} />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: MEDIA & NOTES */}
            <div className="space-y-6 flex flex-col h-full -mt-1">
               <div className="flex flex-col gap-2 flex-1 min-h-[180px]">
                 <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Analysis Notes</label>
                 <textarea 
                    className="flex-1 w-full h-full rounded-xl border border-white/5 bg-black/20 p-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent transition-all shadow-inner resize-none"
                    placeholder="Describe your thesis, emotion, and technical execution... Why did you take this trade?"
                    {...register('notes')}
                 />
               </div>

               <div className="flex flex-col gap-1.5">
                 <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Screenshot</label>
                 {currentImage ? (
                   <div className="relative group rounded-lg overflow-hidden border border-white/10 bg-black/40 h-32 flex items-center justify-center">
                     <img src={currentImage} alt="Setup" className="max-h-full max-w-full object-contain opacity-90 group-hover:opacity-100 transition-opacity" />
                     <button type="button" onClick={() => setValue('image_url', null)} className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-md text-danger opacity-0 group-hover:opacity-100 transition-all">
                       <Trash2 className="w-4 h-4" />
                     </button>
                   </div>
                 ) : (
                   <div className="relative border-2 border-dashed border-white/10 rounded-xl h-40 flex flex-col items-center justify-center bg-black/20 hover:bg-black/40 hover:border-white/20 transition-all cursor-pointer group">
                      {uploadingImage ? (
                        <div className="flex items-center gap-3 text-muted-foreground font-semibold tracking-wider text-sm"><Loader2 className="w-5 h-5 animate-spin text-accent"/> Uploading...</div>
                      ) : (
                        <>
                          <div className="p-3 bg-white/5 rounded-full mb-3 group-hover:bg-accent/10 transition-colors">
                            <BookOpen className="w-6 h-6 text-muted-foreground group-hover:text-accent transition-colors" />
                          </div>
                          <span className="text-sm text-muted-foreground font-semibold group-hover:text-foreground transition-colors">Attach Image Proof</span>
                        </>
                      )}
                      <input type="file" disabled={uploadingImage} accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                   </div>
                 )}
               </div>
            </div>
            
          </div>
          
          <div className="mt-8 pt-6 border-t border-white/10 flex justify-end gap-4">
            <Button variant="secondary" onClick={() => { setModalOpen(false); setEditingTradeId(null); reset(); }} type="button" className="px-6 font-bold">Cancel</Button>
            <Button type="submit" isLoading={addTrade.isPending || updateTrade.isPending} className="bg-accent text-[#09090b] hover:bg-accent/80 font-black px-10 shadow-xl shadow-accent/20">
              {editingTradeId ? "Apply Update" : "Confirm Execution"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* VIEW TRADE MODAL (Rule 11) */}
      <Modal className="max-w-2xl w-full" isOpen={!!viewTrade} onClose={() => setViewTrade(null)} title={`Trade Details: ${viewTrade?.symbol?.toUpperCase() || ''}`}>
         {viewTrade && (
           <div className="p-4 space-y-6 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-black/20 p-4 rounded-xl border border-white/5">
                 <div>
                   <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Direction</p>
                   <p className={`font-bold uppercase text-sm ${viewTrade.type === 'buy' ? 'text-success' : 'text-danger'}`}>{viewTrade.type}</p>
                 </div>
                 <div>
                   <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Net P&L</p>
                   <p className={`font-bold text-sm ${viewTrade.pnl > 0 ? 'text-success' : viewTrade.pnl < 0 ? 'text-danger' : 'text-foreground'}`}>
                      {viewTrade.pnl !== null ? formatINR(viewTrade.pnl, true) : 'Open'}
                   </p>
                 </div>
                 <div>
                   <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Entry</p>
                   <p className="font-bold text-sm text-foreground">{formatINR(viewTrade.entry_price)}</p>
                 </div>
                 <div>
                   <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Quantity</p>
                   <p className="font-bold text-sm text-foreground">{viewTrade.quantity}</p>
                 </div>
              </div>

              {viewTrade.notes && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-foreground border-b border-border pb-1">Analysis Notes</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{viewTrade.notes}</p>
                </div>
              )}

              {viewTrade.image_url ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-foreground border-b border-border pb-1">Attached Screenshot</h4>
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black/40 flex items-center justify-center p-2">
                    <img src={viewTrade.image_url} alt="Trade Screenshot" className="max-w-full rounded-lg shadow-xl" />
                  </div>
                </div>
              ) : (
                <div className="pt-2">
                  <p className="text-xs text-muted-foreground italic">No screenshot attached for this trade.</p>
                </div>
              )}

              <div className="flex justify-end pt-4 border-t border-border">
                <Button variant="secondary" onClick={() => setViewTrade(null)}>Close Viewer</Button>
              </div>
           </div>
         )}
      </Modal>

      {/* DELETE CONFIRMATION ALERT (Rule 3) */}
      <Modal isOpen={!!tradeToDelete} onClose={() => setTradeToDelete(null)} title="Confirm Deletion">
        <div className="p-4 space-y-4">
          <p className="text-sm text-foreground/90 leading-relaxed">
             Are you sure you want to completely erase this trade record? This action cannot be reversed and will recalculate all associated structural analytics.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <Button variant="secondary" onClick={() => setTradeToDelete(null)}>Keep Trade</Button>
            <Button className="bg-danger text-white hover:bg-danger/80" isLoading={deleteTrade.isPending} onClick={() => {
              if (tradeToDelete) {
                 deleteTrade.mutate(tradeToDelete, { onSuccess: () => setTradeToDelete(null) });
              }
            }}>Obliterate</Button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
