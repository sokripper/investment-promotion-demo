import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Copy,
  Download,
  GanttChart,
  Kanban,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, INDUSTRIES, INVESTMENT_DEPARTMENTS } from '../data/mockData';
import {
  downloadCsv,
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import { answerDataCopilotQuery, useTypewriter } from '../utils/aiEngine';
import { ProjectProgressViews } from '../components/ProjectProgressViews';

const INDUSTRY_SHORT_LABELS: Record<string, string> = {
  新能源及储能: '新能源储能',
  高端智能装备: '智能装备',
  集成电路与电子信息: '集成电路',
  生物医药与医疗器械: '生物医药',
  新材料: '新材料',
};

const DEPT_SHORT_LABELS: Record<string, string> = {
  新能源产业招商一局: '招商一局',
  智能装备招商二局: '招商二局',
  电子信息招商三局: '招商三局',
  生物医药招商四局: '招商四局',
};

const DONUT_COLORS = ['#2563eb', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b'];

export const DataAtlasExportPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    issues,
    leads,
    openProjectDetail,
    isAgentEnabled,
    showToast,
  } = useDemo();

  // 三大专业视图：统计图表（多图组合） | 甘特进度（时间维度） | 阶段泳道
  const [viewMode, setViewMode] = useState<'charts' | 'gantt' | 'swimlane'>('charts');

  // AI Data Copilot state
  const [copilotQuery, setCopilotQuery] = useState('');
  const [activePrompt, setActivePrompt] = useState<string | null>(null);

  const allRoleProjects = useMemo(
    () => getVisibleProjects(projects, issues, role, profile.department),
    [projects, issues, role, profile.department]
  );

  const scopedProjects = useMemo(
    () => allRoleProjects.filter((p) => p.auditStatus === '已入库'),
    [allRoleProjects]
  );

  const scopedIssues = useMemo(
    () => getVisibleIssues(issues, role, profile.department),
    [issues, role, profile.department]
  );

  const summary = useMemo(() => {
    const talkingCount = scopedProjects.filter((p) => p.stage === '在谈' || p.stage === '签约').length;
    const landedCount = scopedProjects.filter((p) => ['开工', '施工', '投产', '政策兑现'].includes(p.stage)).length;
    const totalInvestment = scopedProjects.reduce((s, p) => s + p.investmentAmount, 0);
    const closedIssues = scopedIssues.filter((i) => i.status === '已闭环').length;
    const resolutionRate =
      scopedIssues.length > 0 ? Math.round((closedIssues / scopedIssues.length) * 100) : 100;
    return {
      totalProjects: scopedProjects.length,
      talkingCount,
      landedCount,
      totalInvestment: Number(totalInvestment.toFixed(1)),
      resolutionRate,
      closedIssues,
      totalIssues: scopedIssues.length,
    };
  }, [scopedProjects, scopedIssues]);

  const stageData = useMemo(() => {
    return (['在谈', '签约', '开工', '施工', '投产', '政策兑现'] as const).map((stage) => ({
      name: stage,
      项目数: scopedProjects.filter((p) => p.stage === stage).length,
      投资额: Number(
        scopedProjects
          .filter((p) => p.stage === stage)
          .reduce((s, p) => s + p.investmentAmount, 0)
          .toFixed(1)
      ),
    }));
  }, [scopedProjects]);

  const industryData = useMemo(() => {
    return INDUSTRIES.map((ind) => ({
      name: ind,
      shortName: INDUSTRY_SHORT_LABELS[ind] || ind,
      项目数: scopedProjects.filter((p) => p.industryType === ind).length,
      投资额: Number(
        scopedProjects
          .filter((p) => p.industryType === ind)
          .reduce((s, p) => s + p.investmentAmount, 0)
          .toFixed(1)
      ),
    })).filter((d) => d.项目数 > 0);
  }, [scopedProjects]);

  const deptData = useMemo(() => {
    return INVESTMENT_DEPARTMENTS.map((dept) => ({
      name: dept,
      shortName: DEPT_SHORT_LABELS[dept] || dept,
      项目数: scopedProjects.filter((p) => p.department === dept).length,
      投资额: Number(
        scopedProjects
          .filter((p) => p.department === dept)
          .reduce((s, p) => s + p.investmentAmount, 0)
          .toFixed(1)
      ),
    }));
  }, [scopedProjects]);

  const monthData = useMemo(() => {
    const months = ['2026-05', '2026-06', '2026-08', '2026-09', '2026-10', '2026-11'];
    let cumInvest = 0;
    return months.map((m) => {
      const mProjs = scopedProjects.filter((p) => p.submittedAt.startsWith(m));
      const mInvest = mProjs.reduce((s, p) => s + p.investmentAmount, 0);
      cumInvest = Number((cumInvest + mInvest).toFixed(1));
      return {
        name: m.slice(5) + '月',
        新增项目: mProjs.length,
        累计投资额: cumInvest,
      };
    });
  }, [scopedProjects]);

  const scopeLabel = role === 'admin' || role === 'leader' ? '全区数据' : `${profile.department}（本单位数据）`;

  const copilotAnswerText = useMemo(() => {
    if (!activePrompt) return '';
    return answerDataCopilotQuery(activePrompt, allRoleProjects, scopedIssues, leads);
  }, [activePrompt, allRoleProjects, scopedIssues, leads]);

  const { displayed: copilotDisplayed, streaming: copilotStreaming } = useTypewriter(
    copilotAnswerText,
    Boolean(activePrompt),
    9,
    16
  );

  const exportProjectLedger = () => {
    const headers = [
      '项目编号',
      '项目名称',
      '企业名称',
      '产业类型',
      '所属片区',
      '总投资(亿元)',
      '拟用地(亩)',
      '项目阶段',
      '列表状态',
      '问题标识',
      '招商部门',
      '负责人',
      '上报日期',
    ];
    const rows = scopedProjects.map((p) => [
      p.code,
      p.projectName,
      p.companyName,
      p.industryType,
      p.region,
      p.investmentAmount,
      p.plannedLandArea,
      p.stage,
      p.listStatus,
      getProjectIssueIndicator(p.id, issues).indicator,
      p.department,
      p.owner,
      p.submittedAt,
    ]);
    downloadCsv(`项目台账_${role === 'admin' ? '全区' : profile.department}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出项目台账（${scopeLabel}）`);
  };

  const exportIssueLedger = () => {
    const headers = [
      '督办编号',
      '关联项目',
      '问题标题',
      '责任单位',
      '办理时限',
      '时限预警',
      '流程状态',
      '催办次数',
    ];
    const rows = scopedIssues.map((i) => [
      i.code,
      i.projectName,
      i.title,
      i.assignedDept || '待分派',
      i.deadline || '未设定',
      getIssueDeadlineInfo(i).label,
      i.status,
      i.urgeCount,
    ]);
    downloadCsv(`问题督办台账_${role === 'admin' ? '全区' : profile.department}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出问题督办台账（${scopeLabel}）`);
  };

  const exportStatReport = () => {
    const headers = ['统计维度', '分类名称', '项目数量(个)', '计划投资额(亿元)', '备注'];
    const rows: (string | number)[][] = [
      ...stageData.map((s) => ['项目阶段分布', s.name, s.项目数, s.投资额, scopeLabel]),
      ...industryData.map((i) => ['产业分布', i.name, i.项目数, i.投资额, scopeLabel]),
      [
        '问题办结率',
        `已闭环 ${summary.closedIssues} / 总计 ${summary.totalIssues}`,
        summary.totalIssues,
        0,
        `办结率 ${summary.resolutionRate}%`,
      ],
    ];
    downloadCsv(`招商统计报表_${role === 'admin' ? '全区' : profile.department}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出统计报表（${scopeLabel}）`);
  };

  return (
    <div className="space-y-4">
      {/* Header with 3-Mode View Switcher: 统计图表 | 甘特进度 | 阶段泳道 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold text-slate-900">数据图谱与报表导出</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              数据范围：{scopeLabel}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            支持「多维统计图表（条形/环形/柱状/折线）」与「项目进度视图（甘特图/阶段泳道）」自由切换
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 self-start">
          <button
            onClick={() => setViewMode('charts')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'charts' ? 'bg-gov-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            统计图表
          </button>
          <button
            onClick={() => setViewMode('gantt')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'gantt' ? 'bg-gov-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <GanttChart className="w-3.5 h-3.5" />
            甘特进度
          </button>
          <button
            onClick={() => setViewMode('swimlane')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'swimlane' ? 'bg-gov-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            阶段泳道
          </button>
        </div>
      </div>

      {/* AI Data Copilot */}
      {isAgentEnabled('data_copilot') && (
        <div className="bg-white rounded-xl border border-indigo-200/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-slate-900">AI 智能问数与招商周报生成</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                '一键生成本周招商工作专报',
                '盘点新能源赛道项目与卡点',
                '扫描当前超期督办事项',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCopilotQuery(preset);
                    setActivePrompt(preset);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                    activePrompt === preset
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!copilotQuery.trim()) return;
              setActivePrompt(copilotQuery.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={copilotQuery}
              onChange={(e) => setCopilotQuery(e.target.value)}
              placeholder="输入自然语言提问，例如：本月新能源在谈项目有哪些卡点？"
              className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              提问 / 生成
            </button>
          </form>

          {activePrompt && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
              <div className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                {copilotDisplayed}
                {copilotStreaming && (
                  <span className="inline-block w-1.5 h-3.5 bg-indigo-600 ml-0.5 animate-pulse" />
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(copilotAnswerText);
                    showToast('已复制内容');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  <Copy className="w-3 h-3" />
                  复制文本
                </button>
                <button
                  type="button"
                  onClick={() => setActivePrompt(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 ml-2"
                >
                  收起
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-slate-500">在谈及签约项目</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary.talkingCount} 个</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-slate-500">落地及开工项目</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary.landedCount} 个</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-slate-500">入库计划总投资</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary.totalInvestment} 亿元</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-slate-500">落地问题办结率</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {summary.resolutionRate}%
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              ({summary.closedIssues}/{summary.totalIssues})
            </span>
          </div>
        </div>
      </div>

      {/* Main Visualization Area: Diverse Charts vs Gantt vs Swimlane */}
      {viewMode === 'charts' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Chart 1: 水平阶段进度条形图 */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">项目阶段转化分布（水平条形）</h3>
              <span className="text-[11px] text-slate-400">投资额（亿元）</span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip />
                  <Bar dataKey="投资额" name="计划投资额(亿元)" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: 主导产业结构环形饼图 */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">主导产业投资占比（环形饼图）</h3>
              <span className="text-[11px] text-slate-400">按总投资额统计</span>
            </div>
            <div className="h-60 flex items-center gap-4">
              <div className="flex-1 h-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={industryData}
                      dataKey="投资额"
                      nameKey="shortName"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {industryData.map((_, i) => (
                        <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => `${val} 亿元`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-40 shrink-0 space-y-2.5 pr-1">
                {industryData.map((item, idx) => {
                  const pct =
                    summary.totalInvestment > 0
                      ? Math.round((item.投资额 / summary.totalInvestment) * 100)
                      : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="text-slate-700 truncate">{item.shortName}</span>
                      </span>
                      <span className="font-semibold text-slate-900 shrink-0">
                        {item.投资额}亿
                        <span className="text-[10px] font-normal text-slate-400 ml-1">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chart 3: 各招商部门业绩分组柱状图 */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">各招商部门业绩对比（分组柱状）</h3>
              <span className="text-[11px] text-slate-400">项目数 vs 投资额</span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="项目数" fill="#1e40af" radius={[5, 5, 0, 0]} barSize={22} />
                  <Bar yAxisId="right" dataKey="投资额" name="投资额(亿元)" fill="#93c5fd" radius={[5, 5, 0, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: 月度累计投资推进趋势折线面积图 */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">年度累计投资推进曲线（折线面积）</h3>
              <span className="text-[11px] text-slate-400">2026年累计额（亿元）</span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="investGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="累计投资额"
                    name="累计计划投资(亿元)"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#investGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {viewMode === 'gantt'
                ? '全区入库项目时间轴进度甘特图'
                : '全区入库项目阶段泳道看板'}
            </h3>
            <span className="text-xs text-slate-400">共 {scopedProjects.length} 个已入库项目</span>
          </div>
          <ProjectProgressViews
            mode={viewMode}
            projects={scopedProjects}
            issues={issues}
            onSelectProject={(pid) => openProjectDetail(pid)}
          />
        </div>
      )}

      {/* Export Row */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">标准台账与报表导出（CSV / Excel）</h2>
          <span className="text-xs text-slate-400">生效范围：{scopeLabel}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">招商项目台账</div>
              <p className="text-[11px] text-slate-500 mt-0.5">含企业、投资、选址与状态（{scopedProjects.length}条）</p>
            </div>
            <button
              onClick={exportProjectLedger}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">问题督办台账</div>
              <p className="text-[11px] text-slate-500 mt-0.5">按责任单位、时限与催办汇总（{scopedIssues.length}条）</p>
            </div>
            <button
              onClick={exportIssueLedger}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">综合统计报表</div>
              <p className="text-[11px] text-slate-500 mt-0.5">阶段分布、产业结构与问题办结率</p>
            </div>
            <button
              onClick={exportStatReport}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
