import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Coins,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  GanttChart,
  Kanban,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, SUBJECT_TARGETS } from '../data/mockData';
import { ProjectIssue, ProjectRecord } from '../types';
import {
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import { StageBadge } from '../components/StatusBadges';
import {
  IssueAssignModal,
  IssueConfirmModal,
  IssueUrgeModal,
  ProjectQuickAuditModal,
} from '../components/QuickActionModals';
import { ProjectProgressViews } from '../components/ProjectProgressViews';
import { MeetingExportModal } from '../components/MeetingExportModal';

export const DashboardPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    issues,
    internalLeads,
    setActiveNav,
    navigateToProjects,
    openProjectReport,
    openProjectDetail,
  } = useDemo();

  const [progressMode, setProgressMode] = useState<'gantt' | 'swimlane'>('gantt');
  const [onlyRecent, setOnlyRecent] = useState(role === 'leader');
  const [showMeetingExport, setShowMeetingExport] = useState(false);
  const [exportDefaultTab, setExportDefaultTab] = useState<'projects' | 'payout' | 'subjects' | 'issues'>('projects');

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

  const displayedProjects = useMemo(
    () => (onlyRecent ? recentProjects : approvedProjects),
    [onlyRecent, recentProjects, approvedProjects]
  );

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
  const activeIssuesCount = useMemo(
    () => visibleIssues.filter((i) => i.status !== '已闭环').length,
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
  const totalSubTasks = useMemo(
    () => visibleIssues.reduce((s, i) => s + (i.subTasks?.length ?? 0), 0),
    [visibleIssues]
  );
  const closedIssuesCount = useMemo(
    () => visibleIssues.filter((i) => i.status === '已闭环').length,
    [visibleIssues]
  );
  const resolutionRate =
    visibleIssues.length > 0 ? Math.round((closedIssuesCount / visibleIssues.length) * 100) : 100;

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

  return (
    <div className="space-y-5">
        {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900">
              {role === 'leader' ? '全区招商总览' : '招商工作台'}
            </h1>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
              {profile.department}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">基准日 {DEMO_TODAY}</p>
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

      {/* ================= 4 个正交核心 KPI（本周增量 / 全周期项目 / 政策兑现资金 / 卡点与子任务） ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: 本周有新进展（点击直接筛选） */}
        <div
          onClick={() => setOnlyRecent((v) => !v)}
          className={`rounded-xl border p-4 cursor-pointer transition-all ${
            onlyRecent
              ? 'bg-blue-50/60 border-gov-400 ring-1 ring-gov-500/20'
              : 'bg-white border-slate-200/90 hover:border-gov-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gov-700">本周有新进展</span>
            <TrendingUp className="w-4 h-4 text-gov-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{recentProjects.length}</span>
            <span className="text-xs text-slate-500">/ {approvedProjects.length} 个在库项目</span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-gov-700 flex justify-between">
            <span>{onlyRecent ? '已筛选本周变化' : '点击筛选本周变化'}</span>
            <span>→</span>
          </div>
        </div>

        {/* Card 2: 全周期 6 阶段在库项目 */}
        <div
          onClick={() => navigateToProjects('library')}
          className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-gov-300 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">全周期在库项目</span>
            <FolderKanban className="w-4 h-4 text-gov-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{approvedProjects.length}</span>
            <span className="text-xs text-slate-500">
              个{pendingInternalLeads > 0 && role === 'admin' ? `（内部待分配 ${pendingInternalLeads}）` : ''}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>在谈签约 {approvedProjects.filter((p) => p.stage === '在谈' || p.stage === '签约').length}</span>
            <span>开工施工 {approvedProjects.filter((p) => p.stage === '开工' || p.stage === '施工').length}</span>
            <span>投产兑现 {approvedProjects.filter((p) => p.stage === '投产' || p.stage === '政策兑现').length}</span>
          </div>
        </div>

        {/* Card 3: 政策兑现申报与资金总览（录音二领导核心关注点！） */}
        <div
          onClick={() => {
            setExportDefaultTab('payout');
            setShowMeetingExport(true);
          }}
          className="bg-amber-50/40 rounded-xl border border-amber-200/90 p-4 cursor-pointer hover:border-amber-400 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-900">政策兑现申报资金</span>
            <Coins className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-amber-950">
              {totalPayoutWan.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-amber-800">万元</span>
          </div>
          <div className="mt-2 pt-2 border-t border-amber-200/50 text-[11px] text-amber-900 flex justify-between">
            <span>当前 {payoutProjects.length} 个项目在申报</span>
            <span>看明细表 →</span>
          </div>
        </div>

        {/* Card 4: 卡点与跨部门子任务督办 */}
        <div
          onClick={() => setActiveNav('issue_supervision')}
          className={`rounded-xl border p-4 cursor-pointer transition-all ${
            overdueIssues.length > 0
              ? 'bg-rose-50/45 border-rose-200 hover:border-rose-300'
              : 'bg-white border-slate-200/90 hover:border-gov-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600">卡点与子任务督办</span>
            <AlertOctagon
              className={`w-4 h-4 ${
                overdueIssues.length > 0 ? 'text-rose-600' : 'text-slate-400'
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                overdueIssues.length > 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {activeIssuesCount}
            </span>
            <span className="text-xs text-slate-600">
              项在办（<strong className="text-rose-700">{overdueIssues.length} 项超期</strong>）
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-rose-200/40 text-[11px] text-slate-500 flex justify-between">
            <span>已派脱敏子任务 {totalSubTasks} 条</span>
            <span>办结率 {resolutionRate}%</span>
          </div>
        </div>
      </div>

      {/* ================= 区块一：项目甘特/6阶段泳道 + 右侧待办/增量速览 ================= */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1 h-3.5 rounded-full bg-gov-600" />
            <h2 className="text-sm font-bold text-slate-900">项目推进进度</h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => navigateToProjects('library')}
              className="text-slate-500 hover:text-gov-700 font-medium"
            >
              项目库 →
            </button>
            <button
              onClick={() => setActiveNav('data_atlas')}
              className="text-gov-600 hover:text-gov-800 font-medium"
            >
              完整图谱 →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 8 Cols: Gantt/6-Stage Swimlane */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 h-[390px] flex flex-col space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">重点项目进度视图</h3>
                <button
                  onClick={() => setOnlyRecent((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    onlyRecent
                      ? 'bg-gov-600 text-white'
                      : 'bg-blue-50 text-gov-700 border border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${onlyRecent ? 'bg-white' : 'bg-gov-600'}`} />
                  仅看本周有进展 ({recentProjects.length})
                </button>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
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

            <ProjectProgressViews
              compact
              mode={progressMode}
              projects={displayedProjects}
              issues={issues}
              onSelectProject={(pid) => openProjectDetail(pid)}
            />
          </div>

          {/* Right 4 Cols: Leader Incremental Updates OR Admin/Dept Todos */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 h-[390px] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {role === 'leader' ? '本周增量进展速览' : '待办与督办处置'}
                </h3>
                <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                  {todoCount}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {role === 'leader' ? '点击看详情' : '点击处理'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-0.5">
              {role === 'leader' ? (
                recentProjects.map((p) => {
                  const rec = getProjectRecentProgressInfo(p);
                  return (
                    <div
                      key={p.id}
                      onClick={() => openProjectDetail(p.id)}
                      className="py-3 cursor-pointer hover:bg-slate-50/80 px-1.5 rounded-lg transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {p.projectName}
                        </span>
                        <StageBadge stage={p.stage} />
                      </div>
                      <div className="text-[11px] text-gov-700 bg-blue-50/70 rounded px-2 py-1 leading-snug">
                        [{rec.latestEntry?.date.slice(5)}] {rec.latestEntry?.title}
                      </div>
                    </div>
                  );
                })
              ) : todoCount === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500/80" />
                  <span>当前角色待办已全部清零</span>
                </div>
              ) : (
                <>
                  {role === 'admin' && (
                    <>
                      {pendingAuditProjects.map((p) => (
                        <div key={p.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => setAuditModalProject(p)}
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span className="text-gov-700 mr-1">[审核]</span>
                              {p.projectName}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {p.department} · {p.investmentAmount}亿元
                            </div>
                          </button>
                          <button
                            onClick={() => setAuditModalProject(p)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
                          >
                            审核
                          </button>
                        </div>
                      ))}
                      {pendingAssignIssues.map((i) => (
                        <div key={i.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => openProjectDetail(i.projectId)}
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span className="text-amber-700 mr-1">[分派]</span>
                              {i.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              项目：{i.projectName}
                            </div>
                          </button>
                          <button
                            onClick={() => setAssignModalIssue(i)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
                          >
                            分派
                          </button>
                        </div>
                      ))}
                      {overdueIssues.map((i) => (
                        <div key={i.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => openProjectDetail(i.projectId)}
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span className="text-rose-600 mr-1">[超期]</span>
                              {i.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {i.projectName} · 催办 {i.urgeCount} 次
                            </div>
                          </button>
                          <button
                            onClick={() => setUrgeModalIssue(i)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 shrink-0"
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
                        <div key={p.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => openProjectReport({ rejectedProjectId: p.id })}
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span className="text-rose-600 mr-1">[退回]</span>
                              {p.projectName}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {p.rejectReason}
                            </div>
                          </button>
                          <button
                            onClick={() => openProjectReport({ rejectedProjectId: p.id })}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
                          >
                            修改
                          </button>
                        </div>
                      ))}
                      {pendingConfirmIssues.map((i) => (
                        <div key={i.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => openProjectDetail(i.projectId)}
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span className="text-amber-700 mr-1">[确认]</span>
                              {i.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              项目：{i.projectName}
                            </div>
                          </button>
                          <button
                            onClick={() => setConfirmModalIssue(i)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
                          >
                            核验
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>

            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs shrink-0">
              <button
                onClick={() => setActiveNav('issue_supervision')}
                className="text-slate-500 hover:text-gov-700 font-medium"
              >
                督办与子任务台账 →
              </button>
              <button
                onClick={() => setActiveNav('internal_leads')}
                className="text-gov-600 hover:text-gov-800 font-medium"
              >
                主体考核 ({pendingInternalLeads}待分配) →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 区块二：各招商主体一季度目标进度（取代原外部线索区，彻底解耦） ================= */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1 h-3.5 rounded-full bg-emerald-500" />
            <h2 className="text-sm font-bold text-slate-900">一季度招商主体目标</h2>
          </div>
          <button
            onClick={() => setActiveNav('internal_leads')}
            className="text-xs text-gov-600 hover:text-gov-800 font-medium"
          >
            查看考核明细 →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {SUBJECT_TARGETS.map((s) => {
            const pct = Math.min(100, Math.round((s.signedCount / s.quarterTarget) * 100));
            return (
              <div
                key={s.subjectType}
                onClick={() => setActiveNav('internal_leads')}
                className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-gov-300 transition-all space-y-2.5"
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
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div style={{ width: `${pct}%` }} className="h-full bg-gov-600 rounded-full" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>工业 {s.industrialCount} · 服务业 {s.serviceCount}</span>
                  <span className="text-indigo-700 font-medium flex items-center gap-0.5">
                    <Users className="w-3 h-3" />
                    协同 {s.collaborativeCount}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modals */}
      <ProjectQuickAuditModal
        project={auditModalProject}
        onClose={() => setAuditModalProject(null)}
      />
      <IssueAssignModal
        issue={assignModalIssue}
        onClose={() => setAssignModalIssue(null)}
      />
      <IssueUrgeModal
        issue={urgeModalIssue}
        onClose={() => setUrgeModalIssue(null)}
      />
      <IssueConfirmModal
        issue={confirmModalIssue}
        onClose={() => setConfirmModalIssue(null)}
      />
      <MeetingExportModal
        open={showMeetingExport}
        onClose={() => setShowMeetingExport(false)}
        defaultTemplate={exportDefaultTab}
      />
      {role === 'leader' && (
        <div className="rounded-xl bg-slate-100/80 border border-slate-200 px-4 py-2.5 text-xs text-slate-500 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-gov-600 shrink-0" />
          <span>
            当前为<strong>区领导视角</strong>：已自动隐藏「外部线索池」，聚焦项目进展、企业研判、政策兑现与卡点督办。
          </span>
        </div>
      )}
    </div>
  );
};
