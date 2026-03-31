export function calculatePnL(entry: number, exit: number | null | undefined, qty: number, type: 'buy' | 'sell', fees: number = 0): number | null {
  if (exit === null || exit === undefined || qty <= 0) return null; // Open trade
  
  let rawPnl = 0;
  if (type === 'buy') {
    rawPnl = (exit - entry) * qty;
  } else {
    rawPnl = (entry - exit) * qty;
  }
  
  return rawPnl - fees;
}

export function formatINR(value: number | null | undefined, plusSign: boolean = false): string {
  if (value === null || value === undefined) return '-';
  const prefix = plusSign && value > 0 ? '+' : '';
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  
  // Intl format for negatives is usually "-₹50.00" which is correct.
  // If positive and plusSign is requested, prepend "+"
  if (value > 0 && plusSign) {
    // Inject the + right after the symbol or directly in front
    return formatted.replace('₹', '+₹');
  }
  return formatted;
}

export function calculateStats(trades: { pnl: number | null, created_at: string }[]) {
  const closedTrades = trades.filter(t => t.pnl !== null);
  const totalClosed = closedTrades.length;

  if (totalClosed === 0) {
    return {
      totalPnL: 0,
      winRate: 0,
      winLossRatio: 0,
      expectancy: 0,
      maxDrawdown: 0,
      bestDay: 0,
      worstDay: 0,
      maxWinStreak: 0,
      maxLossStreak: 0,
      closedTrades: 0
    };
  }

  const wins = closedTrades.filter(t => (t.pnl as number) > 0);
  const losses = closedTrades.filter(t => (t.pnl as number) < 0);
  
  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl as number), 0);
  const winRate = wins.length / totalClosed;
  const lossRate = losses.length / totalClosed;

  const avgWin = wins.length > 0 ? wins.reduce((sum, t) => sum + (t.pnl as number), 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((sum, t) => sum + (t.pnl as number), 0)) / losses.length : 0;

  // Win/Loss Ratio
  const winLossRatio = avgLoss === 0 ? (wins.length > 0 ? avgWin : 0) : avgWin / avgLoss;

  // Expectancy = (Win Rate * Avg Win) - (Loss Rate * Avg Loss)
  const expectancy = (winRate * avgWin) - (lossRate * avgLoss);

  // Group by Daily for Best/Worst Day using strictly Indian Standard Time (IST)
  const dailyPnL: Record<string, number> = {};
  closedTrades.forEach(t => {
    // Generate YYYY-MM-DD exactly matched to Asia/Kolkata
    const dateKey = new Date(t.created_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
    dailyPnL[dateKey] = (dailyPnL[dateKey] || 0) + (t.pnl as number);
  });
  const dailyValues = Object.entries(dailyPnL);
  let bestDay = 0;
  let bestDayDate = '-';
  let worstDay = 0;
  let worstDayDate = '-';

  if (dailyValues.length > 0) {
    const sortedDays = dailyValues.sort((a, b) => b[1] - a[1]);
    bestDay = sortedDays[0][1];
    bestDayDate = sortedDays[0][0];
    
    worstDay = sortedDays[sortedDays.length - 1][1];
    worstDayDate = sortedDays[sortedDays.length - 1][0];
  }

  // Max Drawdown (Peak to trough)
  let maxDrawdown = 0;
  let peak = -Infinity;
  let runningEquity = 0;
  
  // Create an ascending sorted clone for chronographic drawdown check
  const sortedTrades = [...closedTrades].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  
  for (const trade of sortedTrades) {
    runningEquity += (trade.pnl as number);
    if (runningEquity > peak) {
      peak = runningEquity;
    }
    const currentDrawdown = peak - runningEquity;
    if (currentDrawdown > maxDrawdown) {
      maxDrawdown = currentDrawdown;
    }
  }

  // Streaks
  let currentWinStreak = 0;
  let maxWinStreak = 0;
  let currentLossStreak = 0;
  let maxLossStreak = 0;

  for (const trade of sortedTrades) {
    if ((trade.pnl as number) > 0) {
      currentWinStreak++;
      currentLossStreak = 0;
      if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
    } else if ((trade.pnl as number) < 0) {
      currentLossStreak++;
      currentWinStreak = 0;
      if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
    } else {
      // Break both streaks on perfectly 0 P&L trade
      currentWinStreak = 0;
      currentLossStreak = 0;
    }
  }

  return {
    totalPnL,
    winRate: winRate * 100,
    winLossRatio,
    expectancy,
    maxDrawdown,
    bestDay,
    bestDayDate,
    worstDay,
    worstDayDate,
    maxWinStreak,
    maxLossStreak,
    closedTrades: totalClosed
  };
}
