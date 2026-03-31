import React from 'react';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export function Table({ children, className }: TableProps) {
  return (
    <div className={`w-full overflow-auto bg-transparent ${className || ''}`}>
      <table className="w-full text-sm text-left">{children}</table>
    </div>
  );
}

export function TableHeader({ children, className }: TableProps) {
  return <thead className={`text-xs text-muted-foreground uppercase border-b border-border ${className || ''}`}>{children}</thead>;
}

export function TableBody({ children, className }: TableProps) {
  return <tbody className={`divide-y divide-border ${className || ''}`}>{children}</tbody>;
}

export function TableRow({ children, className }: TableProps) {
  return <tr className={`transition-colors ${className || ''}`}>{children}</tr>;
}

export function TableHead({ children, className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={`px-6 py-3 font-medium text-foreground ${className || ''}`} {...props}>{children}</th>;
}

export function TableCell({ children, className, colSpan }: { children: React.ReactNode, className?: string, colSpan?: number }) {
  return <td className={`px-6 py-4 whitespace-nowrap text-foreground ${className || ''}`} colSpan={colSpan}>{children}</td>;
}
