import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { INVESTMENT_DEPARTMENTS } from '../data/mockData';

const COLORS = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];

export const PushAnalyticsPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { leads } = useDemo();

  const totalLeads = leads.length;
  const pushedLeads = leads.filter((l) => l.status !== '待推送').length;
  const followingLeads = leads.filter(
    (l) => l.status === '跟进中' || l.status === '已转在谈项目'
  ).length;
  const convertedLeads = leads.filter((l) => l.status === '已转在谈项目').length;

  const funnelData = [
    { stage: '捕获潜在线索', count: totalLeads, rate: '100%' },
    {
      stage: '已推送招商部门',
      count: pushedLeads,
      rate: `${Math.round((pushedLeads / Math.max(1, totalLeads)) * 100)}%`,
    },
    {
      stage: '部门有效跟进',
      count: followingLeads,
      rate: `${Math.round((followingLeads / Math.max(1, totalLeads)) * 100)}%`,
    },
    {
      stage: '成功转在谈项目',
      count: convertedLeads,
      rate: `${Math.round((convertedLeads / Math.max(1, totalLeads)) * 100)}%`,
    },
  ];

  const signalCounts = Object.entries(
    leads.reduce<Record<string, number>>((acc, item) => {
      acc[item.signalType] = (acc[item.signalType] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const deptShortMap: Record<string, string> = {
    新能源产业招商一局: '招商一局',
    智能装备招商二局: '招商二局',
    电子信息招商三局: '招商三局',
    生物医药招商四局: '招商四局',
  };

  const deptStats = INVESTMENT_DEPARTMENTS.map((dept) => {
    const deptLeads = leads.filter((l) => l.assignedDepartment === dept);
    return {
      name: dept,
      shortName: deptShortMap[dept] || dept,
      已接收线索: deptLeads.length,
      跟进及转化: deptLeads.filter(
        (l) => l.status === '跟进中' || l.status === '已转在谈项目'
      ).length,
    };
  });

  return (
    <div className="space-y-4">
      {!embedded && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-900">推送成效分析</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              衡量“线索捕获 → 多源画像 → 部门推送 → 有效跟进 → 转为在谈项目”全链路转化成效
            </p>
          </div>
        </div>
      )}

      {/* Funnel Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {funnelData.map((step, idx) => (
          <div
            key={step.stage}
            className="bg-white rounded-xl border border-slate-200 p-4 relative overflow-hidden"
          >
            <div className="text-xs font-medium text-slate-500">
              环节 0{idx + 1} · {step.stage}
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">{step.count}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gov-50 text-gov-700">
                占比 {step.rate}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gov-600 rounded-full transition-all"
                style={{ width: step.rate }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-1">各招商部门线索接收与跟进成效</h3>
          <p className="text-xs text-slate-400 mb-4">对比已推送数量与产生实质跟进/转化的线索数</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="已接收线索" fill="#93c5fd" radius={[6, 6, 0, 0]} />
                <Bar dataKey="跟进及转化" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-1">潜在投资信号类型分布</h3>
          <p className="text-xs text-slate-400 mb-4">统计对外投资、增资扩股、新设子公司等动态来源构成</p>
          <div className="h-64 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={signalCounts}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={4}
                  label={({ name, value }) => `${name} (${value})`}
                >
                  {signalCounts.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
