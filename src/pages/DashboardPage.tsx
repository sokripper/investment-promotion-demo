import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coins,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  GanttChart,
  Kanban,
  Sparkles,
  Star,
  Target,
  Users,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, SUBJECT_TARGETS } from '../data/mockData';
import {
  ALL_PROJECT_STAGES,
  IssueIndicator,
  ProjectIssue,
  ProjectRecord,
  ProjectStage,
} from '../types';
import {
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import {
  IssueIndicatorBadge,
  ProjectLevelBadge,
  StageBadge,
} from '../components/StatusBadges';
import {
  IssueAssignModal,
  IssueConfirmModal,
  IssueUrgeModal,
  ProjectQuickAuditModal,
} from '../components/QuickActionModals';
import { ProjectProgressViews } from '../components/ProjectProgressViews';
import { MeetingExportModal } from '../components/MeetingExportModal';

type DashboardDetailTab = 'abnormal' | 'progress' | 'todos' | 'targets';
type KeyPieMode = 'health' | 'stage';

const HEALTH_COLORS: Record<IssueIndicator, string> = {
  正常推进: '#10b981',
  存在问题: '#f59e0b',
  问题超期: '#e11d48',
};

const STAGE_COLORS: Record<ProjectStage, string> = {
  在谈: '#64748b',
  签约: '#0284c7',
  开工: '#2563eb',
  施工: '#4f46e5',
  投产: '#10b981',
  政策兑现: '#f59e0b',
};

export const DashboardPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    issues,
    internalLeads,
    setActiveNav,
    navigateToProjects,
    openProjectListWithFilter,
    openProjectReport,
    openProjectDetail,
  } = useDemo();

  const [detailTab, setDetailTab] = useState<DashboardDetailTab>('abnormal');
  const [keyPieMode, setKeyPieMode] = useState<KeyPieMode>('health');
  const [progressMode, setProgressMode] = useState<'gantt' | 'swimlane'>('gantt');
  const [onlyRecent, setOnlyRecent] = useState(false);
  const [showMeetingExport, setShowMeetingExport] = useState(false);
  const [exportDefaultTab, setExportDefaultTab] = useState<
    'projects' | 'payout' | 'subjects' | 'issues'
  >('projects');

  // 工作台原地操作弹窗
  const [auditModalProject, setAuditModalProject] = useState<ProjectRecord | null>(null);
  const [assignModalIssue, setAssignModalIssue] = useState<ProjectIssue | null>(null);
  const [urgeModalIssue, setUrgeModalIssue] = useState<ProjectIssue | null>(null);
  const [confirmModalIssue, setConfirmModalIssue] = useState<ProjectIssue | null>(null);

  const visibleProjects = useMemo(
    () => getVisibleProjects(projects, issues, role, profile.department),
    [projects, issues, role, profile.department]
  );

  const approvedProjects = useMemo(
    () => visibleProjects.filter((p) => p.auditStatus === '已入库'),
    [visibleProjects]
  );

  const pendingAuditProjects = useMemo(
    () => visibleProjects.filter((p) => p.auditStatus === '待审核'),
    [visibleProjects]
  );

  const rejectedProjects = useMemo(
    () => visibleProjects.filter((p) => p.auditStatus === '已驳回'),
    [visibleProjects]
  );

  const recentProjects = useMemo(
    () => approvedProjects.filter((p) => getProjectRecentProgressInfo(p).isRecent),
    [approvedProjects]
  );

  const displayedProgressProjects = useMemo(
    () => (onlyRecent ? recentProjects : approvedProjects),
    [onlyRecent, recentProjects, approvedProjects]
  );

  // 为每个在库项目附带健康度与异常卡点摘要
  const enrichedProjects = useMemo(() => {
    return approvedProjects.map((p) => {
      const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
      const level = p.projectLevel || (p.investmentAmount >= 15 ? '重点项目' : '一般项目');
      const projectActiveIssues = issues.filter(
        (i) => i.projectId === p.id && i.status !== '已闭环'
      );
      const primaryIssue =
        projectActiveIssues.find((i) => getIssueDeadlineInfo(i).state === 'overdue') ||
        projectActiveIssues[0];
      return {
        project: p,
        level,
        indicator,
        activeCount,
        primaryIssue,
      };
    });
  }, [approvedProjects, issues]);

  const keyProjects = useMemo(
    () => enrichedProjects.filter((x) => x.level === '重点项目'),
    [enrichedProjects]
  );

  const normalProjects = useMemo(
    () => enrichedProjects.filter((x) => x.indicator === '正常推进'),
    [enrichedProjects]
  );

  const abnormalProjects = useMemo(() => {
    const rank: Record<IssueIndicator, number> = { 问题超期: 0, 存在问题: 1, 正常推进: 2 };
    return enrichedProjects
      .filter((x) => x.indicator !== '正常推进')
      .sort((a, b) => {
        if (rank[a.indicator] !== rank[b.indicator]) return rank[a.indicator] - rank[b.indicator];
        if (a.level !== b.level) return a.level === '重点项目' ? -1 : 1;
        return b.project.investmentAmount - a.project.investmentAmount;
      });
  }, [enrichedProjects]);

  const overdueProjectCount = useMemo(
    () => enrichedProjects.filter((x) => x.indicator === '问题超期').length,
    [enrichedProjects]
  );
  const warningProjectCount = useMemo(
    () => enrichedProjects.filter((x) => x.indicator === '存在问题').length,
    [enrichedProjects]
  );

  // 左饼图数据：全区在库项目进度健康分布
  const allHealthPieData = useMemo(() => {
    const statuses: IssueIndicator[] = ['正常推进', '存在问题', '问题超期'];
    return statuses.map((st) => {
      const count = enrichedProjects.filter((x) => x.indicator === st).length;
      const pct =
        enrichedProjects.length > 0 ? Math.round((count / enrichedProjects.length) * 100) : 0;
      return {
        name: st,
        value: count,
        pct,
        color: HEALTH_COLORS[st],
        indicator: st,
      };
    });
  }, [enrichedProjects]);

  // 右饼图数据：重点项目专项分布（支持按健康状态 / 按推进阶段切换）
  const keyPieData = useMemo(() => {
    const total = keyProjects.length;
    if (keyPieMode === 'health') {
      const statuses: IssueIndicator[] = ['正常推进', '存在问题', '问题超期'];
      return statuses.map((st) => {
        const count = keyProjects.filter((x) => x.indicator === st).length;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return {
          name: st,
          value: count,
          pct,
          color: HEALTH_COLORS[st],
          indicator: st as IssueIndicator,
          stage: undefined as ProjectStage | undefined,
        };
      });
    }
    return ALL_PROJECT_STAGES.map((st) => {
      const count = keyProjects.filter((x) => x.project.stage === st).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        name: st,
        value: count,
        pct,
        color: STAGE_COLORS[st],
        indicator: undefined as IssueIndicator | undefined,
        stage: st as ProjectStage,
      };
    }).filter((item) => item.value > 0);
  }, [keyProjects, keyPieMode]);

  const keyNormalCount = keyProjects.filter((x) => x.indicator === '正常推进').length;
  const keyAbnormalCount = keyProjects.length - keyNormalCount;

  // 政策兑现与督办待办统计（供二级 Tab 使用）
  const payoutProjects = useMemo(
    () => approvedProjects.filter((p) => p.policyPayout?.applying),
    [approvedProjects]
  );
  const totalPayoutWan = useMemo(
    () => payoutProjects.reduce((s, p) => s + (p.policyPayout?.amountWan ?? 0), 0),
    [payoutProjects]
  );

  const visibleIssues = useMemo(
    () => getVisibleIssues(issues, role, profile.department),
    [issues, role, profile.department]
  );
  const overdueIssues = useMemo(
    () =>
      visibleIssues.filter(
        (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
      ),
    [visibleIssues]
  );
  const pendingConfirmIssues = useMemo(
    () => visibleIssues.filter((i) => i.status === '待提交人确认'),
    [visibleIssues]
  );
  const pendingAssignIssues = useMemo(
    () => visibleIssues.filter((i) => i.status === '待分派'),
    [visibleIssues]
  );
  const pendingInternalLeads = useMemo(
    () => internalLeads.filter((l) => l.status === '待投促分配').length,
    [internalLeads]
  );

  const todoCount =
    role === 'admin'
      ? pendingAuditProjects.length + pendingAssignIssues.length + overdueIssues.length
      : role === 'investment'
      ? rejectedProjects.length + pendingConfirmIssues.length
      : recentProjects.length;

  const handleDrillAllHealth = (indicator: IssueIndicator) => {
    openProjectListWithFilter({
      level: '全部',
      indicator,
      stage: '全部',
      label: `全区项目 · ${indicator}`,
    });
  };

  const handleDrillKeySlice = (item: {
    name: string;
    indicator?: IssueIndicator;
    stage?: ProjectStage;
  }) => {
    openProjectListWithFilter({
      level: '重点项目',
      indicator: item.indicator || '全部',
      stage: item.stage || '全部',
      label: item.stage ? `重点项目 · ${item.stage}阶段` : `重点项目 · ${item.name}`,
    });
  };

  return (
    <div className="space-y-5">
      {/* 极简页头 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900">
              {role === 'leader' ? '全区招商项目总览' : '招商项目工作台'}
            </h1>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
              {profile.department}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            基准日 {DEMO_TODAY} · 点击下方任意数字或饼图扇区，均可直达对应项目明细
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => setActiveNav('enterprise_profile')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            企业研判
          </button>
          <button
            onClick={() => {
              setExportDefaultTab('projects');
              setShowMeetingExport(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 hover:border-gov-400 hover:text-gov-700 shadow-2xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gov-600" />
            出汇报表格
          </button>
          {(role === 'admin' || role === 'investment') && (
            <button
              onClick={() => openProjectReport()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 shadow-xs transition-colors"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              上报项目
            </button>
          )}
        </div>
      </div>

      {/* ================= 第一行：4 个一目了然的核心数字 ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => navigateToProjects('library')}
          className="text-left bg-white rounded-xl border border-slate-200/90 p-4 hover:border-gov-400 hover:shadow-xs transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">在库项目总数</span>
            <FolderKanban className="w-4 h-4 text-gov-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{approvedProjects.length}</span>
            <span className="text-xs text-slate-500">个</span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>
              重点 {keyProjects.length} · 一般 {approvedProjects.length - keyProjects.length}
            </span>
            <span className="text-gov-600 font-medium">全部明细 →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleDrillAllHealth('正常推进')}
          className="text-left bg-emerald-50/40 rounded-xl border border-emerald-200/80 p-4 hover:border-emerald-400 hover:shadow-xs transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800">进度正常</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-700">{normalProjects.length}</span>
            <span className="text-xs text-emerald-700/80">
              个（
              {approvedProjects.length > 0
                ? Math.round((normalProjects.length / approvedProjects.length) * 100)
                : 0}
              %）
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-emerald-200/50 text-[11px] text-emerald-800 flex items-center justify-between">
            <span>按节点正常推进</span>
            <span className="font-medium">看明细 →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openProjectListWithFilter({
              level: '全部',
              indicator: '异常',
              stage: '全部',
              label: '全区进度异常项目（问题超期 + 存在问题）',
            })
          }
          className="text-left bg-rose-50/50 rounded-xl border border-rose-200 p-4 hover:border-rose-400 hover:shadow-xs transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800">进度异常</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-rose-700">{abnormalProjects.length}</span>
            <span className="text-xs text-rose-700/90">
              个（超期 {overdueProjectCount} · 风险 {warningProjectCount}）
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-rose-200/60 text-[11px] text-rose-800 flex items-center justify-between">
            <span>需重点协调卡点</span>
            <span className="font-semibold">看异常明细 →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openProjectListWithFilter({
              level: '重点项目',
              indicator: '全部',
              stage: '全部',
              label: '全区重点项目',
            })
          }
          className="text-left bg-indigo-50/45 rounded-xl border border-indigo-200/90 p-4 hover:border-indigo-400 hover:shadow-xs transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-900">重点项目</span>
            <Star className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-indigo-800">{keyProjects.length}</span>
            <span className="text-xs text-indigo-700/90">
              个（正常 {keyNormalCount} · 异常 {keyAbnormalCount}）
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-indigo-200/60 text-[11px] text-indigo-800 flex items-center justify-between">
            <span>区级重点督导清单</span>
            <span className="font-medium">看重点明细 →</span>
          </div>
        </button>
      </div>

      {/* ================= 第二行：双交互饼图（左：全区健康度 | 右：重点项目专项） ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 左饼图：全区项目正常 / 异常分布 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">全区项目进度状态分布</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                一眼看清正常与异常占比，点击任意扇区跳转对应明细
              </p>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
              共 {approvedProjects.length} 个项目
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-4 flex-1">
            <div className="sm:col-span-5 h-52 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={allHealthPieData.filter((d) => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    onClick={(entry) => {
                      if (entry && entry.indicator) {
                        handleDrillAllHealth(entry.indicator);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {allHealthPieData
                      .filter((d) => d.value > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                          className="cursor-pointer hover:opacity-85 transition-opacity"
                        />
                      ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} 个项目（点击看明细）`, name]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">{approvedProjects.length}</span>
                <span className="text-[11px] text-slate-500">项目总数</span>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2">
              {allHealthPieData.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleDrillAllHealth(item.indicator)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-blue-50/60 hover:border-gov-300 transition-all group"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                    <span className="text-sm font-bold text-slate-900">{item.value} 个</span>
                    <span className="text-[11px] text-slate-500 w-9 text-right">{item.pct}%</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-gov-600 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 右饼图：重点项目专属饼图 */}
        <div className="bg-white rounded-xl border border-indigo-200/80 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Star className="w-4 h-4 text-indigo-600 shrink-0" />
                重点项目专项分布
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                点击任意扇区直达重点项目明细
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] shrink-0 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setKeyPieMode('health')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  keyPieMode === 'health'
                    ? 'bg-white text-indigo-700 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                按正常/异常
              </button>
              <button
                type="button"
                onClick={() => setKeyPieMode('stage')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  keyPieMode === 'stage'
                    ? 'bg-white text-indigo-700 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                按推进阶段
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-4 flex-1">
            <div className="sm:col-span-5 h-52 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={keyPieData.filter((d) => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    onClick={(entry) => {
                      if (entry) {
                        handleDrillKeySlice(entry);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {keyPieData
                      .filter((d) => d.value > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                          className="cursor-pointer hover:opacity-85 transition-opacity"
                        />
                      ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      `${value} 个重点项目（点击看明细）`,
                      name,
                    ]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-indigo-800">{keyProjects.length}</span>
                <span className="text-[11px] text-slate-500">重点项目</span>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2 max-h-52 overflow-y-auto pr-0.5">
              {keyPieData.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleDrillKeySlice(item)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-indigo-50/60 hover:border-indigo-300 transition-all group"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                    <span className="text-sm font-bold text-slate-900">{item.value} 个</span>
                    <span className="text-[11px] text-slate-500 w-9 text-right">{item.pct}%</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= 第三行：默认直显「异常项目清单」，其余视图收入清爽 Tab ================= */}
      <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
          <div className="inline-flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDetailTab('abnormal')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                detailTab === 'abnormal'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              异常项目清单
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  detailTab === 'abnormal'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {abnormalProjects.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDetailTab('progress')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                detailTab === 'progress'
                  ? 'bg-gov-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <GanttChart className="w-3.5 h-3.5" />
              甘特与阶段推进
            </button>

            <button
              type="button"
              onClick={() => setDetailTab('todos')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                detailTab === 'todos'
                  ? 'bg-gov-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {role === 'leader' ? '本周进展动态' : '我的待办处置'}
              {todoCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    detailTab === 'todos'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {todoCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDetailTab('targets')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                detailTab === 'targets'
                  ? 'bg-gov-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              主体目标与政策兑现
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigateToProjects('library')}
            className="text-xs text-gov-600 hover:text-gov-800 font-medium"
          >
            进入完整项目库 →
          </button>
        </div>

        {/* Tab 1 (Default): 哪些项目异常一目了然 */}
        {detailTab === 'abnormal' && (
          <div className="divide-y divide-slate-100">
            {abnormalProjects.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                <span>当前全部在库项目均正常推进，无异常卡点</span>
              </div>
            ) : (
              abnormalProjects.map(({ project, level, indicator, activeCount, primaryIssue }) => {
                const deadlineInfo = primaryIssue ? getIssueDeadlineInfo(primaryIssue) : null;
                return (
                  <div
                    key={project.id}
                    onClick={() => openProjectDetail(project.id)}
                    className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/90 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectLevelBadge level={level} />
                        <StageBadge stage={project.stage} />
                        <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {project.projectName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-medium text-rose-700">
                          异常原因：{primaryIssue ? primaryIssue.title : '推进进度滞后'}
                        </span>
                        {deadlineInfo && (
                          <span
                            className={`text-[11px] font-semibold ${
                              deadlineInfo.state === 'overdue'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                            }`}
                          >
                            （{deadlineInfo.label}）
                          </span>
                        )}
                        <span className="text-slate-400">
                          {project.department} · {project.investmentAmount}亿元
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {primaryIssue && role === 'admin' && primaryIssue.status === '待分派' && (
                        <button
                          type="button"
                          onClick={() => setAssignModalIssue(primaryIssue)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        >
                          立即分派
                        </button>
                      )}
                      {primaryIssue &&
                        (role === 'admin' || role === 'leader') &&
                        deadlineInfo?.state === 'overdue' && (
                          <button
                            type="button"
                            onClick={() => setUrgeModalIssue(primaryIssue)}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                          >
                            一键催办
                          </button>
                        )}
                      {primaryIssue &&
                        role === 'investment' &&
                        primaryIssue.status === '待提交人确认' && (
                          <button
                            type="button"
                            onClick={() => setConfirmModalIssue(primaryIssue)}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-gov-700 border border-blue-200 hover:bg-blue-100"
                          >
                            核验闭环
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => openProjectDetail(project.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-400 hover:text-gov-700"
                      >
                        看详情 →
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: 甘特里程碑 / 6阶段泳道（按需点开，不占首页首屏复杂度） */}
        {detailTab === 'progress' && (
          <div className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900">全周期项目推进进度</span>
                <button
                  type="button"
                  onClick={() => setOnlyRecent((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    onlyRecent
                      ? 'bg-gov-600 text-white'
                      : 'bg-blue-50 text-gov-700 border border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      onlyRecent ? 'bg-white' : 'bg-gov-600'
                    }`}
                  />
                  仅看本周有进展 ({recentProjects.length})
                </button>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setProgressMode('gantt')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                    progressMode === 'gantt'
                      ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <GanttChart className="w-3.5 h-3.5" />
                  甘特里程碑
                </button>
                <button
                  type="button"
                  onClick={() => setProgressMode('swimlane')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                    progressMode === 'swimlane'
                      ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Kanban className="w-3.5 h-3.5" />
                  6阶段泳道
                </button>
              </div>
            </div>

            <div className="h-[340px] flex flex-col">
              <ProjectProgressViews
                compact
                mode={progressMode}
                projects={displayedProgressProjects}
                issues={issues}
                onSelectProject={(pid) => openProjectDetail(pid)}
              />
            </div>
          </div>
        )}

        {/* Tab 3: 待办与本周进展 */}
        {detailTab === 'todos' && (
          <div className="p-5">
            {role === 'leader' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recentProjects.map((p) => {
                  const rec = getProjectRecentProgressInfo(p);
                  return (
                    <div
                      key={p.id}
                      onClick={() => openProjectDetail(p.id)}
                      className="p-3.5 rounded-xl border border-slate-200 hover:border-gov-400 cursor-pointer transition-all space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ProjectLevelBadge level={p.projectLevel} />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {p.projectName}
                          </span>
                        </div>
                        <StageBadge stage={p.stage} />
                      </div>
                      <div className="text-xs text-gov-700 bg-blue-50/70 rounded-lg px-2.5 py-1.5">
                        [{rec.latestEntry?.date.slice(5)}] {rec.latestEntry?.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : todoCount === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500/80" />
                <span>当前角色待办已全部清零</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {role === 'admin' && (
                  <>
                    {pendingAuditProjects.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setAuditModalProject(p)}
                          className="min-w-0 text-left flex-1"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            <span className="text-gov-700 mr-1">[审核入库]</span>
                            {p.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {p.department} · {p.investmentAmount}亿元
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuditModalProject(p)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700"
                        >
                          审核
                        </button>
                      </div>
                    ))}
                    {pendingAssignIssues.map((i) => (
                      <div key={i.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openProjectDetail(i.projectId)}
                          className="min-w-0 text-left flex-1"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            <span className="text-amber-700 mr-1">[待分派]</span>
                            {i.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            项目：{i.projectName}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAssignModalIssue(i)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700"
                        >
                          分派
                        </button>
                      </div>
                    ))}
                    {overdueIssues.map((i) => (
                      <div key={i.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openProjectDetail(i.projectId)}
                          className="min-w-0 text-left flex-1"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            <span className="text-rose-600 mr-1">[超期催办]</span>
                            {i.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {i.projectName} · 已催办 {i.urgeCount} 次
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUrgeModalIssue(i)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                        >
                          催办
                        </button>
                      </div>
                    ))}
                  </>
                )}
                {role === 'investment' && (
                  <>
                    {rejectedProjects.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openProjectReport({ rejectedProjectId: p.id })}
                          className="min-w-0 text-left flex-1"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            <span className="text-rose-600 mr-1">[退回修改]</span>
                            {p.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {p.rejectReason}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => openProjectReport({ rejectedProjectId: p.id })}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700"
                        >
                          修改
                        </button>
                      </div>
                    ))}
                    {pendingConfirmIssues.map((i) => (
                      <div key={i.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openProjectDetail(i.projectId)}
                          className="min-w-0 text-left flex-1"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            <span className="text-amber-700 mr-1">[待确认]</span>
                            {i.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            项目：{i.projectName}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmModalIssue(i)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700"
                        >
                          核验
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: 一季度主体目标与政策兑现资金 */}
        {detailTab === 'targets' && (
          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-amber-50/70 border border-amber-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Coins className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-950">
                    当前政策兑现申报资金：{totalPayoutWan.toLocaleString()} 万元（{payoutProjects.length} 个项目）
                  </div>
                  <div className="text-[11px] text-amber-800 mt-0.5">
                    含设备投资补贴、租金返还及人才配套，支持一键导出正式汇报明细表
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExportDefaultTab('payout');
                  setShowMeetingExport(true);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700"
              >
                查看兑现明细表 →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {SUBJECT_TARGETS.map((s) => {
                const pct = Math.min(100, Math.round((s.signedCount / s.quarterTarget) * 100));
                return (
                  <div
                    key={s.subjectType}
                    onClick={() => setActiveNav('internal_leads')}
                    className="bg-slate-50/60 rounded-xl border border-slate-200/80 p-4 cursor-pointer hover:border-gov-300 transition-all space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-gov-600" />
                        {s.subjectType}
                      </span>
                      <span className="text-xs font-bold text-gov-700">
                        {s.signedCount}/{s.quarterTarget}（{pct}%）
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-gov-600 rounded-full"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        工业 {s.industrialCount} · 服务业 {s.serviceCount}
                      </span>
                      <span className="text-indigo-700 font-medium flex items-center gap-0.5">
                        <Users className="w-3 h-3" />
                        协同 {s.collaborativeCount}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {pendingInternalLeads > 0 && role === 'admin' && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setActiveNav('internal_leads')}
                  className="text-xs text-gov-600 hover:text-gov-800 font-medium"
                >
                  还有 {pendingInternalLeads} 条内部线索待分配，前往主体考核处理 →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <ProjectQuickAuditModal
        project={auditModalProject}
        onClose={() => setAuditModalProject(null)}
      />
      <IssueAssignModal issue={assignModalIssue} onClose={() => setAssignModalIssue(null)} />
      <IssueUrgeModal issue={urgeModalIssue} onClose={() => setUrgeModalIssue(null)} />
      <IssueConfirmModal
        issue={confirmModalIssue}
        onClose={() => setConfirmModalIssue(null)}
      />
      <MeetingExportModal
        open={showMeetingExport}
        onClose={() => setShowMeetingExport(false)}
        defaultTemplate={exportDefaultTab}
      />
    </div>
  );
};
