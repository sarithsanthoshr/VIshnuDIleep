'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export default function CalculatorPage() {
  const [balance, setBalance] = useState<number>(100000);
  const [riskPercent, setRiskPercent] = useState<number>(1);
  const [entryPrice, setEntryPrice] = useState<number>(100);
  const [stopLoss, setStopLoss] = useState<number>(95);

  // Dynamic Calculation Logic
  const riskAmount = (balance * (riskPercent / 100));
  const diff = Math.abs(entryPrice - stopLoss);
  
  // Prevent Infinity if entry == stopLoss
  const rawUnits = diff > 0 ? (riskAmount / diff) : 0;
  // Floor it since we can't buy fractional shares easily in standard IS standard (though crypto can differ, typical equities = floor)
  const recommendedUnits = Math.floor(rawUnits);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Risk Management Calculator</h1>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg border-accent/20">
          <CardHeader>
            <CardTitle>Position Size Setup</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input 
                label="Account Balance (₹)" 
                type="number" 
                value={balance} 
                onChange={(e) => setBalance(Number(e.target.value))} 
              />
              <Input 
                label="Risk Percentage (%)" 
                type="number" 
                step="0.1" 
                value={riskPercent} 
                onChange={(e) => setRiskPercent(Number(e.target.value))} 
              />
              <Input 
                label="Entry Price (₹)" 
                type="number" 
                step="0.1" 
                value={entryPrice} 
                onChange={(e) => setEntryPrice(Number(e.target.value))} 
              />
              <Input 
                label="Stop Loss Price (₹)" 
                type="number" 
                step="0.1" 
                value={stopLoss} 
                onChange={(e) => setStopLoss(Number(e.target.value))} 
              />
              
              <div className="pt-6 border-t border-border mt-6 flex justify-between items-end">
                <div>
                  <p className="text-sm font-medium text-danger mb-1">Max Risk (₹)</p>
                  <p className="text-lg font-bold">₹{riskAmount.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-accent mb-1">Recommended Quantity</p>
                  <p className="text-4xl font-extrabold text-white">{recommendedUnits.toLocaleString('en-IN')} <span className="text-xl text-muted-foreground font-medium">units</span></p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
