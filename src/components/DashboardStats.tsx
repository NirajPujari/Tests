import { Analytics } from '../types';
import { Target, Trophy, History } from 'lucide-react';

interface DashboardStatsProps {
  analytics: Analytics;
}

export default function DashboardStats({ analytics }: DashboardStatsProps) {
  const stats = [
    {
      label: 'Total Tests Taken',
      value: analytics.totalTestsTaken,
      icon: History,
      color: 'text-blue-600',
      bg: 'bg-blue-100 dark:bg-blue-900/30',
    },
    {
      label: 'Average Score',
      value: `${analytics.averageScore}%`,
      icon: Target,
      color: 'text-green-600',
      bg: 'bg-green-100 dark:bg-green-900/30',
    },
    {
      label: 'Highest Score',
      value: `${analytics.highestScore}%`,
      icon: Trophy,
      color: 'text-yellow-600',
      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center space-x-4">
          <div className={`${stat.bg} p-3 rounded-xl`}>
            <stat.icon className={`h-6 w-6 ${stat.color}`} />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{stat.label}</p>
            <p className="text-2xl font-bold dark:text-white">{stat.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
