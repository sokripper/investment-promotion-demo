import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  FilePlus2,
  FolderKanban,
  GanttChart,
  Kanban,
  Landmark,
  Radar,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY } from '../data/mockData';
import { ProjectIssue, ProjectRecord } from '../types';
import {
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import {
  LeadStatusBadge,
  SignalTypeBadge,
} from '../components/StatusBadges';
import {
  IssueAssignModal,
  IssueConfirmModal,
  IssueFeedbackModal,
  IssueUrgeModal,
  ProjectQuickAuditModal,
} from '../components/QuickActionModals';
import { ProjectProgressViews } from '../components/ProjectProgressViews';

export const DashboardPage: React.FC = () => {
  const {
    role,
    profile,
    leads,
    projects,
    issues,
    setActiveNav,
    navigateToLeads,
    navigateToProjects,
    openEnterpriseProfile,
    openProjectReport,
    openProjectDetail,
  } = useDemo();

  const [progressMode, setProgressMode] = useState<'gantt' | 'swimlane'>('gantt');

  // 工作台原地弹窗状态
  const [auditModalProject, setAuditModalProject] = useState<ProjectRecord | null>(null);
  const [assignModalIssue, setAssignModalIssue] = useState<ProjectIssue | null>(null);
  const [urgeModalIssue, setUrgeModalIssue] = useState<ProjectIssue | null>(null);
  const [confirmModalIssue, setConfirmModalIssue] = useState<ProjectIssue | null>(null);
  const [feedbackModalIssue, setFeedbackModalIssue] = useState<ProjectIssue | null>(null);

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

  // 已入库项目红/黄/绿健康拆分
  const projectHealthStats = useMemo(() => {
    let red = 0;
    let yellow = 0;
    let green = 0;
    approvedProjects.forEach((p) => {
      const { indicator } = getProjectIssueIndicator(p.id, issues);
      if (indicator === '问题超期') red += 1;
      else if (indicator === '存在问题') yellow += 1;
      else green += 1;
    });
    return { red, yellow, green };
  }, [approvedProjects, issues]);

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
  const activeCollabIssues = useMemo(
    () => visibleIssues.filter((i) => i.status === '办理中'),
    [visibleIssues]
  );
  const closedIssuesCount = useMemo(
    () => visibleIssues.filter((i) => i.status === '已闭环').length,
    [visibleIssues]
  );
  const resolutionRate =
    visibleIssues.length > 0 ? Math.round((closedIssuesCount / visibleIssues.length) * 100) : 100;

  const totalInvestment = useMemo(
    () => approvedProjects.reduce((s, p) => s + p.investmentAmount, 0),
    [approvedProjects]
  );

  const totalLandArea = useMemo(
    () => approvedProjects.reduce((s, p) => s + p.plannedLandArea, 0),
    [approvedProjects]
  );

  const landedInvestment = useMemo(
    () =>
      approvedProjects
        .filter((p) => ['开工', '施工', '投产', '政策兑现'].includes(p.stage))
        .reduce((s, p) => s + p.investmentAmount, 0),
    [approvedProjects]
  );

  const landedInvestPct =
    totalInvestment > 0 ? Math.round((landedInvestment / totalInvestment) * 100) : 0;

  // 线索维度数据
  const scopedLeads = useMemo(
    () =>
      role === 'investment'
        ? leads.filter((l) => l.assignedDepartment === profile.department)
        : leads,
    [leads, role, profile.department]
  );

  const leadFunnel = useMemo(() => {
    const total = scopedLeads.length;
    const pushed = scopedLeads.filter((l) => l.status !== '待推送').length;
    const following = scopedLeads.filter(
      (l) => l.status === '跟进中' || l.status === '已转在谈项目'
    ).length;
    const converted = scopedLeads.filter((l) => l.status === '已转在谈项目').length;
    const denom = Math.max(1, total);
    return [
      { label: '捕获潜在企业线索', count: total, pct: 100 },
      { label: '已推送对口招商局', count: pushed, pct: Math.round((pushed / denom) * 100) },
      { label: '部门有效跟进中', count: following, pct: Math.round((following / denom) * 100) },
      { label: '已转为在谈项目', count: converted, pct: Math.round((converted / denom) * 100) },
    ];
  }, [scopedLeads]);

  const todoCount =
    role === 'admin'
      ? pendingAuditProjects.length + pendingAssignIssues.length + overdueIssues.length
      : role === 'investment'
      ? rejectedProjects.length +
        pendingConfirmIssues.length +
        scopedLeads.filter((l) => l.status === '已推送待跟进').length
      : activeCollabIssues.length;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold text-slate-900">招商工作台</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
              {profile.department} · {profile.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            数据基准日 {DEMO_TODAY} · {profile.scopeNote}
          </p>
        </div>

        {role !== 'collaborator' && (
          <button
            onClick={() => openProjectReport()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 shadow-xs transition-colors self-start"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            上报在谈项目
          </button>
        )}
      </div>

      {/* ================= 顶栏总览 KPI：4 个正交维度，从左到右「先线索、后项目、再体量、后督办」 ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: 线索源头（协同单位显示关联项目） */}
        {role !== 'collaborator' ? (
          <div
            onClick={() => navigateToLeads('pool')}
            className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-sky-300 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-sky-700">潜在投资线索</span>
              <Radar className="w-4 h-4 text-sky-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{scopedLeads.length}</span>
              <span className="text-xs text-slate-500">
                条（已转项目 {scopedLeads.filter((l) => l.status === '已转在谈项目').length}）
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
              <span>
                待处理{' '}
                {scopedLeads.filter((l) => l.status === '待推送' || l.status === '已推送待跟进').length}
              </span>
              <span>跟进中 {scopedLeads.filter((l) => l.status === '跟进中').length}</span>
            </div>
          </div>
        ) : (
          <div
            onClick={() => navigateToProjects('library')}
            className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-gov-300 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">关联协同项目</span>
              <FolderKanban className="w-4 h-4 text-gov-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{approvedProjects.length}</span>
              <span className="text-xs text-slate-500">个项目</span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              涉及本单位协同办理事项
            </div>
          </div>
        )}

        {/* Card 2: 项目数量与阶段（合二为一，不再拆分两张重复卡） */}
        <div
          onClick={() => navigateToProjects('library')}
          className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-gov-300 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">入库招商项目</span>
            <FolderKanban className="w-4 h-4 text-gov-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{approvedProjects.length}</span>
            <span className="text-xs text-slate-500">
              个{pendingAuditProjects.length > 0 ? `（待审 ${pendingAuditProjects.length}）` : ''}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>在谈 {approvedProjects.filter((p) => p.stage === '在谈').length}</span>
            <span>签约 {approvedProjects.filter((p) => p.stage === '签约').length}</span>
            <span>开工施工 {approvedProjects.filter((p) => p.stage === '开工' || p.stage === '施工').length}</span>
            <span>投产兑现 {approvedProjects.filter((p) => p.stage === '投产' || p.stage === '政策兑现').length}</span>
          </div>
        </div>

        {/* Card 3: 资金与土地要素体量（正交维度） */}
        <div
          onClick={() => setActiveNav('data_atlas')}
          className="bg-white rounded-xl border border-slate-200/90 p-4 cursor-pointer hover:border-gov-300 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">计划投资与用地</span>
            <Landmark className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{totalInvestment.toFixed(1)}</span>
            <span className="text-xs font-medium text-slate-600">亿元 · {totalLandArea} 亩</span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>已落地开工 {landedInvestment.toFixed(1)} 亿</span>
            <span className="text-emerald-700 font-medium">占比 {landedInvestPct}%</span>
          </div>
        </div>

        {/* Card 4: 落地问题督办与预警（正交维度） */}
        <div
          onClick={() => setActiveNav('issue_supervision')}
          className={`rounded-xl border p-4 cursor-pointer transition-all ${
            overdueIssues.length > 0
              ? 'bg-rose-50/45 border-rose-200 hover:border-rose-300'
              : 'bg-white border-slate-200/90 hover:border-gov-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600">落地问题督办</span>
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
            <span>涉及 {projectHealthStats.red + projectHealthStats.yellow} 个预警项目</span>
            <span>办结率 {resolutionRate}%</span>
          </div>
        </div>
      </div>

      {/* ================= 区块一：项目进度与待办（固定统一高度 360px + 内部滚动，不受数据量影响） ================= */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1 h-3.5 rounded-full bg-gov-600" />
            <h2 className="text-sm font-bold text-slate-900">项目维度 · 推进进度与待办处置</h2>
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
          {/* Left 8 Cols: Fixed-Height Gantt/Swimlane Card with Internal Scroll */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 h-[370px] flex flex-col space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <h3 className="text-sm font-bold text-slate-900">重点项目进度视图</h3>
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
                  甘特进度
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
                  阶段泳道
                </button>
              </div>
            </div>

            <ProjectProgressViews
              compact
              mode={progressMode}
              projects={approvedProjects}
              issues={issues}
              onSelectProject={(pid) => openProjectDetail(pid)}
            />
          </div>

          {/* Right 4 Cols: Fixed-Height Todos Card with Internal Scroll */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 h-[370px] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">待办事项</h3>
                <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                  {todoCount}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">点标题看项目 · 点按钮办理</span>
            </div>

            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-0.5">
              {todoCount === 0 ? (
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
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate transition-colors">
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
                            title="点击查看关联项目详情"
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate transition-colors">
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
                            title="点击查看关联项目详情"
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate transition-colors">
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
                            title="点击查看关联项目详情"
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
                      {scopedLeads
                        .filter((l) => l.status === '已推送待跟进')
                        .map((l) => (
                          <div key={l.id} className="py-3 flex items-center justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={() => openEnterpriseProfile(l.id)}
                              className="min-w-0 text-left group flex-1"
                            >
                              <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                                <span className="text-gov-700 mr-1">[新线索]</span>
                                {l.companyName}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                契合度 {l.matchScore} 分 · {l.estimatedInvestment} 亿元
                              </div>
                            </button>
                            <button
                              onClick={() => openEnterpriseProfile(l.id)}
                              className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 shrink-0"
                            >
                              画像
                            </button>
                          </div>
                        ))}
                    </>
                  )}

                  {role === 'collaborator' &&
                    activeCollabIssues.map((i) => {
                      const dl = getIssueDeadlineInfo(i);
                      return (
                        <div key={i.id} className="py-3 flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => openProjectDetail(i.projectId)}
                            title="点击查看关联项目详情"
                            className="min-w-0 text-left group flex-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 group-hover:text-gov-700 truncate">
                              <span
                                className={`mr-1 ${
                                  dl.state === 'overdue' ? 'text-rose-600' : 'text-amber-700'
                                }`}
                              >
                                [{dl.state === 'overdue' ? '超期' : '临期'}]
                              </span>
                              {i.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              限期 {i.deadline} · {i.projectName}
                            </div>
                          </button>
                          <button
                            onClick={() => setFeedbackModalIssue(i)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 shrink-0"
                          >
                            反馈
                          </button>
                        </div>
                      );
                    })}
                </>
              )}
            </div>

            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs shrink-0">
              <button
                onClick={() => setActiveNav('issue_supervision')}
                className="text-slate-500 hover:text-gov-700 font-medium"
              >
                全部督办台账 →
              </button>
              {role !== 'collaborator' && (
                <button
                  onClick={() => navigateToProjects('pending_audit')}
                  className="text-slate-500 hover:text-gov-700 font-medium"
                >
                  待审队列 ({pendingAuditProjects.length}) →
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ================= 区块二：线索维度（固定统一高度 290px，左右严格等高） ================= */}
      {role !== 'collaborator' && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1 h-3.5 rounded-full bg-sky-500" />
              <h2 className="text-sm font-bold text-slate-900">线索维度 · 企业动态洞察与转化漏斗</h2>
            </div>
            <button
              onClick={() => navigateToLeads('pool')}
              className="text-xs text-gov-600 hover:text-gov-800 font-medium"
            >
              进入线索推送池 →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 4 Cols: Fixed Height Funnel */}
            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 h-[288px] flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Radar className="w-4 h-4 text-sky-600" />
                  线索转化漏斗
                </h3>
                <button
                  onClick={() => navigateToLeads('analytics')}
                  className="text-[11px] text-slate-500 hover:text-gov-700"
                >
                  转化明细 →
                </button>
              </div>
              <div className="flex-1 flex flex-col justify-between py-3">
                {leadFunnel.map((step, idx) => (
                  <div key={step.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">{step.label}</span>
                      <span className="font-semibold text-slate-900">
                        {step.count} 条
                        <span className="text-[11px] font-normal text-slate-400 ml-1">
                          ({step.pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          idx === 0
                            ? 'bg-sky-500'
                            : idx === 1
                            ? 'bg-blue-500'
                            : idx === 2
                            ? 'bg-gov-600'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(8, step.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 8 Cols: Fixed Height High-Match Leads with Internal Scroll */}
            <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 h-[288px] flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
                <h3 className="text-sm font-bold text-slate-900">高契合度潜在投资企业</h3>
                <span className="text-[11px] text-slate-400">点击企业直达多源深度画像</span>
              </div>
              <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-0.5">
                {scopedLeads
                  .filter((l) => l.status !== '已转在谈项目')
                  .map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => openEnterpriseProfile(lead.id)}
                      className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/80 px-1.5 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {lead.companyName}
                          </span>
                          <SignalTypeBadge type={lead.signalType} />
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          拟投资 {lead.estimatedInvestment} 亿元 · {lead.industry} · {lead.signalDate}
                          {lead.assignedDepartment ? ` · 承接：${lead.assignedDepartment}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <LeadStatusBadge status={lead.status} />
                        <span className="text-xs font-bold text-gov-700 w-10 text-right">
                          {lead.matchScore}分
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 工作台原地操作弹窗 */}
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
      <IssueFeedbackModal
        issue={feedbackModalIssue}
        onClose={() => setFeedbackModalIssue(null)}
      />
    </div>
  );
};
