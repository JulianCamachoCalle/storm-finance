import type { ReactNode } from 'react'

interface StatCardProps {
  icon: ReactNode
  label: string
  value: string
  change?: string
  changeType?: 'positive' | 'negative' | 'neutral'
  colorClass: string
}

const bgMap: Record<string, string> = {
  green: 'bg-finance-green/10 text-finance-green',
  red: 'bg-finance-red/10 text-finance-red',
  blue: 'bg-finance-blue/10 text-finance-blue',
  yellow: 'bg-finance-yellow/10 text-finance-yellow',
  purple: 'bg-finance-purple/10 text-finance-purple',
  cyan: 'bg-finance-cyan/10 text-finance-cyan',
  accent: 'bg-accent/10 text-accent',
}

export default function StatCard({ icon, label, value, change, changeType, colorClass }: StatCardProps) {
  return (
    <div className="glass-card rounded-xl p-4 glow-border stat-card-shine transition-all duration-200 hover:-translate-y-0.5">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${bgMap[colorClass] || bgMap.accent}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[0.6875rem] text-text-muted font-medium">{label}</p>
          <p className="text-xl font-bold mt-0.5 leading-tight tracking-tight">{value}</p>
          {change && (
            <p className={`text-[0.625rem] mt-1 font-medium ${
              changeType === 'positive' ? 'text-finance-green' :
              changeType === 'negative' ? 'text-finance-red' :
              'text-text-muted'
            }`}>
              {change}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
