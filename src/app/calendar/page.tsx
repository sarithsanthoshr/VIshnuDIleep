'use client';

import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { useTrades } from '@/lib/queries';
import { formatINR } from '@/lib/calculations';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay, getDay, addMonths, subMonths, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export default function CalendarPage() {
  const { data: trades = [], isLoading } = useTrades();

  const [currentDate, setCurrentDate] = React.useState(new Date());
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(null);

  const { days, monthTitle, blankDays } = useMemo(() => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    
    // Create an array of all days in the current selected month
    const daysInterval = eachDayOfInterval({ start, end });
    
    // Determine how many blank days to insert at the beginning of the calendar grid (0 = Sun, 6 = Sat)
    const blankDaysCount = getDay(start);
    const blankDays = Array.from({ length: blankDaysCount });

    return {
      days: daysInterval,
      monthTitle: format(currentDate, 'MMMM yyyy'),
      blankDays,
    };
  }, [currentDate]);

  const handlePreviousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const getDayTrades = (date: Date) => {
    // Extract the strict visual local date of the Calendar Cell
    const calDateStr = format(date, 'yyyy-MM-dd'); 
    
    return trades.filter(trade => {
      // Guarantee the DB UTC timestamp is mapped into Indian Standard Time bounds before comparison!
      const tradeISTStr = new Date(trade.created_at || new Date()).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
      return tradeISTStr === calDateStr;
    });
  };

  if (isLoading) {
     return <div className="p-8 text-center text-muted-foreground animate-pulse">Syncing Calendar data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Trading Calendar</h1>
      </div>
      
      <Card className="border-white/5 shadow-2xl overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-black/10 flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-xl">{monthTitle}</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handlePreviousMonth} className="px-3 bg-white/5 hover:bg-white/10 border-white/5">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCurrentDate(new Date())} className="px-4 text-xs font-bold bg-white/5 hover:bg-white/10 border-white/5">
              Today
            </Button>
            <Button variant="secondary" size="sm" onClick={handleNextMonth} className="px-3 bg-white/5 hover:bg-white/10 border-white/5">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 bg-black/20">
          <div className="grid grid-cols-7 gap-2 md:gap-3">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-[10px] uppercase font-bold text-muted-foreground/70 tracking-wider py-2">
                {day}
              </div>
            ))}
            
            {/* Blank spaces for exact month alignment */}
            {blankDays.map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[100px] md:min-h-[120px] rounded-xl bg-background/20" />
            ))}
            
            {days.map((day, i) => {
              const todaysTrades = getDayTrades(day);
              const totalPnL = todaysTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
              const tradeCount = todaysTrades.length;
              
              const isPositive = totalPnL > 0;
              const isNegative = totalPnL < 0;

              return (
                <div 
                  key={i} 
                  onClick={() => {
                    if (tradeCount > 0) setSelectedDate(day);
                  }}
                  className={`min-h-[100px] md:min-h-[120px] border rounded-xl p-3 flex flex-col justify-between transition-all hover:scale-[1.02] ${tradeCount > 0 ? 'cursor-pointer hover:shadow-xl' : 'cursor-default'}
                    ${isPositive ? 'border-success/30 bg-success/10 shadow-[0_4px_20px_rgba(16,185,129,0.05)] text-success' : 
                      isNegative ? 'border-danger/30 bg-danger/10 shadow-[0_4px_20px_rgba(239,68,68,0.05)] text-danger' : 'border-white/5 bg-card/40 hover:bg-card/80'}`}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-bold ${isToday(day) ? 'text-accent' : 'text-foreground/80'}`}>{format(day, 'd')}</span>
                    {tradeCount > 0 && (
                      <span className="text-[10px] bg-black/40 border border-white/5 text-muted-foreground px-2 py-0.5 rounded-full font-bold">
                        {tradeCount} T
                      </span>
                    )}
                  </div>
                  
                  {tradeCount > 0 && (
                    <span className={`text-xs md:text-sm font-extrabold self-end mt-2 tracking-tight ${isPositive ? 'text-success' : isNegative ? 'text-danger' : 'text-muted-foreground'}`}>
                      {formatINR(totalPnL, isPositive)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={!!selectedDate} onClose={() => setSelectedDate(null)} title={selectedDate ? `Trades on ${format(selectedDate, 'MMMM d, yyyy')}` : ''}>
         {selectedDate && (
           <div className="space-y-4 pt-4 text-foreground/90 max-h-[70vh] overflow-y-auto px-1">
             <div className="flex justify-between font-bold text-sm bg-black/40 p-3 rounded-lg border border-white/5">
               <span className="text-muted-foreground uppercase tracking-widest text-xs">Gross Day P&L</span>
               <span className={getDayTrades(selectedDate).reduce((sum, t) => sum + (t.pnl || 0), 0) > 0 ? 'text-success' : getDayTrades(selectedDate).reduce((sum, t) => sum + (t.pnl || 0), 0) < 0 ? 'text-danger' : 'text-foreground'}>
                 {formatINR(getDayTrades(selectedDate).reduce((sum, t) => sum + (t.pnl || 0), 0), true)}
               </span>
             </div>
             <div className="space-y-3 mt-4">
               {getDayTrades(selectedDate).map((t, i) => (
                 <div key={i} className="flex justify-between items-center bg-black/20 border border-white/5 p-4 rounded-xl hover:bg-black/40 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-extrabold text-foreground tracking-tight">{t.symbol.toUpperCase()}</span>
                      <span className={`text-[10px] uppercase font-bold tracking-wider ${t.type === 'buy' ? 'text-success' : 'text-danger'}`}>
                        {t.type === 'buy' ? 'Long' : 'Short'} • {t.quantity} Units
                      </span>
                    </div>
                    <span className={`font-extrabold text-lg tracking-tighter ${t.pnl !== null && t.pnl > 0 ? 'text-success' : t.pnl !== null && t.pnl < 0 ? 'text-danger' : 'text-muted-foreground'}`}>
                      {t.pnl !== null ? formatINR(t.pnl, true) : 'Open'}
                    </span>
                 </div>
               ))}
             </div>
             
             <div className="flex justify-end pt-4 border-t border-border/30 mt-6">
               <Button variant="secondary" onClick={() => setSelectedDate(null)}>Close Viewer</Button>
             </div>
           </div>
         )}
      </Modal>
    </div>
  );
}
