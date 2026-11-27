import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Lock,
  MapPin,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { COLLABORATOR_DEPARTMENTS, DEMO_TODAY } from '../data/mockData';
import { IssueSubTask, ProjectIssue } from '../types';
import {
  daysBetween,
  getIssueDeadlineInfo,
  getVisibleIssues,
  getVisibleProjects,
  sortIssueLogsNewestFirst,
  sortSubTasksNewestFirst,
} from '../utils/helpers';
import { DeadlineBadge, IssueWorkflowBadge } from '../components/StatusBadges';
import {
  IssueAssignModal,
  IssueConfirmModal,
  IssueUrgeModal,
} from '../components/QuickActionModals';
import { MeetingExportModal } from '../components/MeetingExportModal';

type QuickTabKey =
  | '全部'
  | '待分派'
  | '办理中'
  | '待提交人确认'
  | '已超期'
  | '已升级协调'
  | '已闭环';

export const IssueSupervisionPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    issues,
    selectedIssueId,
    setSelectedIssueId,
    openProjectDetail,
    createIssue,
    dispatchSubTask,
    urgeSubTask,
    replySubTask,
    confirmSubTask,
    focusIntent,
    clearFocusIntent,
  } = useDemo();

  const [quickTab, setQuickTab] = useState<QuickTabKey>('全部');
  const [deptFilter, setDeptFilter] = useState<string>('全部');
  const [showMeetingExport, setShowMeetingExport] = useState(false);

  // Selected sub-task for Collaborator confidential secondary page
  const [activeSubTaskRef, setActiveSubTaskRef] = useState<{
    issueId: string;
    subTaskId: string;
  } | null>(null);
  const [collabReply, setCollabReply] = useState('');
  const [collabAttach, setCollabAttach] = useState('');
  const collabFileRef = useRef<HTMLInputElement>(null);

  // Dispatch Sub-Task inline form inside Issue Detail Secondary Page
  const [showDispatchSub, setShowDispatchSub] = useState(false);
  const [subTargetDept, setSubTargetDept] = useState(COLLABORATOR_DEPARTMENTS[1]);
  const [subTitle, setSubTitle] = useState('');
  const [subReq, setSubReq] = useState('');
  const [subDeadline, setSubDeadline] = useState('2026-12-02');
  const [subTechContext, setSubTechContext] = useState('');

  // Create issue modal
  const [showCreate, setShowCreate] = useState(false);
  const [newProjId, setNewProjId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<ProjectIssue['category']>('征地拆迁');
  const [newDesc, setNewDesc] = useState('');
  const [newAttach, setNewAttach] = useState('');
  const [newAssignDept, setNewAssignDept] = useState('');
  const [newDeadline, setNewDeadline] = useState('2026-12-05');
  const evidenceFileRef = useRef<HTMLInputElement>(null);

  // Shared Action Modals (admin / investment)
  const [assignTarget, setAssignTarget] = useState<ProjectIssue | null>(null);
  const [urgeTarget, setUrgeTarget] = useState<ProjectIssue | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ProjectIssue | null>(null);

  const visibleIssues = useMemo(
    () => getVisibleIssues(issues, role, profile.department),
    [issues, role, profile.department]
  );

  const visibleProjects = useMemo(
    () =>
      getVisibleProjects(projects, issues, role, profile.department).filter(
        (p) => p.auditStatus === '已入库'
      ),
    [projects, issues, role, profile.department]
  );

  // All sub-tasks assigned specifically to the current collaborator department (STRICT ISOLATION!)
  const myCollabSubTasks = useMemo(() => {
    const list: { issueId: string; subTask: IssueSubTask }[] = [];
    issues.forEach((iss) => {
      (iss.subTasks || []).forEach((st) => {
        if (st.targetDept === profile.department) {
          list.push({ issueId: iss.id, subTask: st });
        }
      });
    });
    return list.sort((a, b) =>
      a.subTask.createdAt > b.subTask.createdAt ? -1 : a.subTask.createdAt < b.subTask.createdAt ? 1 : 0
    );
  }, [issues, profile.department]);

  useEffect(() => {
    if (!focusIntent) return;
    if (focusIntent.type === 'assign_issue') {
      const found = issues.find((i) => i.id === focusIntent.issueId);
      if (found) setAssignTarget(found);
      clearFocusIntent();
    } else if (focusIntent.type === 'urge_issue') {
      const found = issues.find((i) => i.id === focusIntent.issueId);
      if (found) setUrgeTarget(found);
      clearFocusIntent();
    } else if (focusIntent.type === 'confirm_issue') {
      const found = issues.find((i) => i.id === focusIntent.issueId);
      if (found) setConfirmTarget(found);
      clearFocusIntent();
    } else if (focusIntent.type === 'open_issue') {
      setSelectedIssueId(focusIntent.issueId);
      clearFocusIntent();
    }
  }, [focusIntent, issues, clearFocusIntent, setSelectedIssueId]);

  // ==================== COLLABORATOR CONFIDENTIAL ISOLATION VIEW ====================
  if (role === 'collaborator') {
    const activePair = activeSubTaskRef
      ? myCollabSubTasks.find(
          (x) =>
            x.issueId === activeSubTaskRef.issueId &&
            x.subTask.id === activeSubTaskRef.subTaskId
        )
      : null;

    // Collaborator Secondary Sub-Page: Single Sub-Task Receipt & Reply
    if (activePair) {
      const { issueId, subTask } = activePair;
      const diff = daysBetween(DEMO_TODAY, subTask.deadline);
      const isOverdue = subTask.status === '待办理' && diff < 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveSubTaskRef(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                返回我的协办任务单
              </button>
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">{subTask.code}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      subTask.status === '待办理'
                        ? isOverdue
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {subTask.status}
                    {isOverdue ? ` · 已超期 ${Math.abs(diff)} 天` : ''}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">{subTask.title}</h2>
              </div>
            </div>
          </div>

          {/* Confidentiality Isolation Banner */}
          <div className="rounded-xl bg-slate-900 text-slate-100 px-5 py-3.5 flex items-start gap-3 text-xs">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white">保密最小化授权视图（不开放项目全流程权限）</div>
              <p className="text-slate-300 mt-0.5 leading-relaxed">
                当前仅向「{profile.department}」开放办理本协办子任务所必需的脱敏地块坐标与技术参数；项目真实投资额、协议条款、全周期时间轴及其他职能部门子任务均已自动屏蔽。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 7 Cols: Masked Technical Context Only */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900">协办任务要求与脱敏技术参数</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-slate-400">脱敏项目代号</div>
                  <div className="font-bold text-slate-900 mt-1">{subTask.maskedProjectRef}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-slate-400">要求办结时限</div>
                  <div className={`font-bold mt-1 ${isOverdue ? 'text-rose-600' : 'text-slate-900'}`}>
                    {subTask.deadline}（派发人：{subTask.createdBy}）
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/70 space-y-1">
                <div className="font-bold text-gov-900">具体协办要求</div>
                <p className="text-slate-700 leading-relaxed">{subTask.requirement}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-gov-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-800">涉及地块位置与坐标</div>
                    <div className="text-slate-600 mt-0.5">{subTask.locationSummary}</div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="font-semibold text-slate-800">办理所需技术参数</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">{subTask.technicalContext}</div>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Online Reply Form */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">在线填写办理回执</h3>
              {subTask.replyContent && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    已提交回执（{subTask.repliedAt}）
                  </div>
                  <p className="text-emerald-800 leading-relaxed">{subTask.replyContent}</p>
                  {subTask.replyAttachment && (
                    <div className="text-emerald-700 flex items-center gap-1 pt-1">
                      <Paperclip className="w-3 h-3" />
                      {subTask.replyAttachment}
                    </div>
                  )}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!collabReply.trim()) return;
                  replySubTask(issueId, subTask.id, collabReply, collabAttach || undefined);
                  setCollabReply('');
                  setCollabAttach('');
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    办理意见与明确时间节点 *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={collabReply}
                    onChange={(e) => setCollabReply(e.target.value)}
                    placeholder="请填写贵单位核查意见、办理进展及预计办结日期，提交后将直接回传区投促中心统筹页面..."
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-gov-500"
                  />
                </div>
                <div>
                  <input
                    ref={collabFileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => setCollabAttach(e.target.files?.[0]?.name || '')}
                  />
                  <button
                    type="button"
                    onClick={() => collabFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {collabAttach ? `已选佐证：${collabAttach}` : '上传办理复函 / 现场佐证附件'}
                  </button>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gov-600 text-white font-semibold hover:bg-gov-700 flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  提交单任务办理回执
                </button>
              </form>
            </div>
          </div>
        </div>
      );
    }

    // Collaborator Landing List: ONLY My Dispatched Sub-Tasks
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-gov-600" />
              我的协办子任务单（{profile.department}）
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{profile.scopeNote}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-amber-300 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            已屏蔽全区项目库与全流程权限
          </span>
        </div>

        <div className="space-y-3">
          {myCollabSubTasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-400">
              当前暂无派发至「{profile.department}」的协办子任务
            </div>
          ) : (
            myCollabSubTasks.map(({ issueId, subTask }) => {
              const diff = daysBetween(DEMO_TODAY, subTask.deadline);
              const isOverdue = subTask.status === '待办理' && diff < 0;
              return (
                <div
                  key={subTask.id}
                  onClick={() => setActiveSubTaskRef({ issueId, subTaskId: subTask.id })}
                  className={`bg-white rounded-xl border p-5 cursor-pointer hover:border-gov-400 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isOverdue ? 'border-rose-200 border-l-4 border-l-rose-500' : 'border-slate-200/90'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400">{subTask.code}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {subTask.maskedProjectRef}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          subTask.status === '待办理'
                            ? isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {subTask.status}
                        {isOverdue ? ` · 已超期 ${Math.abs(diff)} 天` : ''}
                      </span>
                      {subTask.urgeCount > 0 && (
                        <span className="text-rose-600 font-semibold">
                          已被催办 {subTask.urgeCount} 次
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-slate-900">{subTask.title}</div>
                    <p className="text-xs text-slate-600">{subTask.requirement}</p>
                    <div className="text-[11px] text-slate-400">
                      限期：{subTask.deadline} · 地点：{subTask.locationSummary}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSubTaskRef({ issueId, subTaskId: subTask.id });
                    }}
                    className="px-4 py-2 rounded-lg bg-gov-600 text-white text-xs font-semibold hover:bg-gov-700 shrink-0 self-start md:self-center"
                  >
                    进入子任务回执页 →
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // ==================== ADMIN / INVESTMENT / LEADER: ISSUE DETAIL SECONDARY SUB-PAGE ====================
  const activeIssueDetail = visibleIssues.find((i) => i.id === selectedIssueId) || null;

  if (activeIssueDetail) {
    const dl = getIssueDeadlineInfo(activeIssueDetail);
    const subTasks = sortSubTasksNewestFirst(activeIssueDetail.subTasks);
    const orderedLogs = sortIssueLogsNewestFirst(activeIssueDetail.logs);

    return (
      <div className="space-y-4">
        {/* Crisp Top Back Header */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                setSelectedIssueId(null);
                setShowDispatchSub(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回督办台账
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-400">{activeIssueDetail.code}</span>
                <IssueWorkflowBadge status={activeIssueDetail.status} />
                <DeadlineBadge state={dl.state} label={dl.label} />
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                {activeIssueDetail.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {role === 'admin' && activeIssueDetail.status === '待分派' && (
              <button
                onClick={() => setAssignTarget(activeIssueDetail)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gov-600 text-white text-xs font-semibold hover:bg-gov-700"
              >
                <UserCheck className="w-3.5 h-3.5" />
                分派主责单位
              </button>
            )}
            {(role === 'admin' || role === 'leader') && activeIssueDetail.status !== '已闭环' && (
              <>
                <button
                  onClick={() => setUrgeTarget(activeIssueDetail)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  催办主责单位
                </button>
                <button
                  onClick={() => setShowDispatchSub((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  拆分派发子任务
                </button>
              </>
            )}
            {(role === 'admin' || role === 'investment') &&
              activeIssueDetail.status === '待提交人确认' && (
                <button
                  onClick={() => setConfirmTarget(activeIssueDetail)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  核验闭环
                </button>
              )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Main Issue Context + Sub-Task Routing Module */}
          <div className="lg:col-span-7 space-y-4">
            {/* Main Blocker Info */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <button
                  onClick={() => openProjectDetail(activeIssueDetail.projectId)}
                  className="inline-flex items-center gap-1 font-bold text-gov-700 hover:underline"
                >
                  关联项目：{activeIssueDetail.projectName}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-slate-400">
                  上报人：{activeIssueDetail.reporter}（{activeIssueDetail.reporterDept}）
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">{activeIssueDetail.description}</p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <div className="text-slate-400">主责单位</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {activeIssueDetail.assignedDept || '待分派'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <div className="text-slate-400">办结时限</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {activeIssueDetail.deadline || '未设定'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <div className="text-slate-400">主卡点催办</div>
                  <div className="font-bold text-rose-700 mt-0.5">
                    {activeIssueDetail.urgeCount} 次
                  </div>
                </div>
              </div>
            </div>

            {/* Single Sub-Task Dispatch & Isolation Panel */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
                    跨职能部门协办子任务（{subTasks.length}）
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" />
                    单子任务脱敏流转：仅向协办职能局开放本任务所需地块与技术参数，严格不开放项目全流程权限
                  </p>
                </div>
                {(role === 'admin' || role === 'leader') && (
                  <button
                    onClick={() => setShowDispatchSub((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    派发新子任务
                  </button>
                )}
              </div>

              {/* Inline Dispatch Form */}
              {showDispatchSub && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!subTitle.trim()) return;
                    dispatchSubTask(activeIssueDetail.id, {
                      targetDept: subTargetDept,
                      title: subTitle,
                      requirement: subReq,
                      deadline: subDeadline,
                      technicalContext: subTechContext,
                    });
                    setShowDispatchSub(false);
                    setSubTitle('');
                    setSubReq('');
                    setSubTechContext('');
                  }}
                  className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-3 text-xs"
                >
                  <div className="font-bold text-indigo-950">
                    拆分派发单个脱敏协办子任务（仅对目标单位可见本任务）
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">接收职能单位</label>
                      <select
                        value={subTargetDept}
                        onChange={(e) => setSubTargetDept(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      >
                        {COLLABORATOR_DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">子任务限期</label>
                      <input
                        type="date"
                        value={subDeadline}
                        onChange={(e) => setSubDeadline(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">子任务事项标题 *</label>
                    <input
                      type="text"
                      required
                      value={subTitle}
                      onChange={(e) => setSubTitle(e.target.value)}
                      placeholder="例如：核定地块西侧高压线临时避让方案与工期"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      开放给该单位的脱敏技术参数（选填，不填则自动脱敏截取地块参数）
                    </label>
                    <input
                      type="text"
                      value={subTechContext}
                      onChange={(e) => setSubTechContext(e.target.value)}
                      placeholder="例如：A-03地块120亩，需32,000kVA双回路110kV接入（隐藏企业投资额与协议）"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">具体办理要求</label>
                    <textarea
                      rows={2}
                      value={subReq}
                      onChange={(e) => setSubReq(e.target.value)}
                      placeholder="明确需要对方出具的意见、图纸或回执要求..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDispatchSub(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                    >
                      确认派发脱敏子任务
                    </button>
                  </div>
                </form>
              )}

              {/* Sub-Tasks List */}
              {subTasks.length === 0 ? (
                <div className="text-xs text-slate-400 bg-slate-50 rounded-xl p-5 text-center">
                  当前尚未拆分外部职能局子任务；需要其他局委办协同且不想开放全流程权限时，点右上角「派发新子任务」。
                </div>
              ) : (
                <div className="space-y-2.5">
                  {subTasks.map((st) => {
                    const stDiff = daysBetween(DEMO_TODAY, st.deadline);
                    const stOverdue = st.status === '待办理' && stDiff < 0;
                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border p-4 space-y-2 text-xs ${
                          stOverdue ? 'border-rose-200 bg-rose-50/35' : 'border-slate-200 bg-slate-50/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-400">{st.code}</span>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 font-bold">
                              {st.targetDept}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                st.status === '已确认'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : st.status === '已回复'
                                  ? 'bg-blue-100 text-gov-800'
                                  : stOverdue
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {st.status}
                              {stOverdue ? ` · 超期${Math.abs(stDiff)}天` : ''}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500">
                            限期 {st.deadline} · 催办 {st.urgeCount} 次
                          </span>
                        </div>

                        <div className="font-bold text-slate-900 text-[13px]">{st.title}</div>
                        <div className="text-slate-600">{st.requirement}</div>
                        <div className="text-[11px] text-slate-500 bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/70">
                          <span className="font-semibold text-slate-700">脱敏可见范围：</span>
                          {st.maskedProjectRef} ｜ {st.technicalContext}
                        </div>

                        {st.replyContent && (
                          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-0.5">
                            <div className="font-semibold">
                              回执意见（{st.repliedBy} · {st.repliedAt}）：
                            </div>
                            <div>{st.replyContent}</div>
                            {st.replyAttachment && (
                              <div className="text-[11px] text-emerald-700 flex items-center gap-1 pt-0.5">
                                <Paperclip className="w-3 h-3" />
                                {st.replyAttachment}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          {st.status === '待办理' && (role === 'admin' || role === 'leader') && (
                            <button
                              onClick={() => urgeSubTask(activeIssueDetail.id, st.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                            >
                              <BellRing className="w-3 h-3" />
                              定向催办此子任务
                            </button>
                          )}
                          {st.status === '已回复' && (role === 'admin' || role === 'investment') && (
                            <button
                              onClick={() => confirmSubTask(activeIssueDetail.id, st.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              确认该子任务回执
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Full Audit Log Trail (Newest First) */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gov-600" />
                全流程督办与子任务流转留痕（{orderedLogs.length}）
              </h3>
              <span className="text-[11px] text-slate-400">最新记录置顶</span>
            </div>
            <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {orderedLogs.map((log, idx) => (
                <div
                  key={log.id}
                  className={`relative rounded-xl border p-3 text-xs ${
                    idx === 0
                      ? 'bg-blue-50/55 border-blue-200'
                      : 'bg-slate-50/80 border-slate-200/80'
                  }`}
                >
                  <span
                    className={`absolute -left-[20px] top-3.5 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                      idx === 0 ? 'bg-gov-600' : 'bg-slate-300'
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {idx === 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-gov-600 text-white text-[10px] font-semibold shrink-0">
                          最新
                        </span>
                      )}
                      <span className="font-bold text-slate-900 truncate">{log.action}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">{log.time}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {log.actor} · {log.roleLabel}
                  </div>
                  <p className="text-slate-600 mt-1.5 leading-relaxed">{log.content}</p>
                  {log.attachments && log.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {log.attachments.map((att, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-600"
                        >
                          <Paperclip className="w-3 h-3 text-slate-400" />
                          {att}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <IssueAssignModal issue={assignTarget} onClose={() => setAssignTarget(null)} />
        <IssueUrgeModal issue={urgeTarget} onClose={() => setUrgeTarget(null)} />
        <IssueConfirmModal issue={confirmTarget} onClose={() => setConfirmTarget(null)} />
      </div>
    );
  }

  // ==================== MAIN SUPERVISION TABLE VIEW (ADMIN / INVESTMENT / LEADER) ====================
  const tabCounts = {
    全部: visibleIssues.length,
    待分派: visibleIssues.filter((i) => i.status === '待分派').length,
    办理中: visibleIssues.filter((i) => i.status === '办理中').length,
    待提交人确认: visibleIssues.filter((i) => i.status === '待提交人确认').length,
    已超期: visibleIssues.filter(
      (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
    ).length,
    已升级协调: visibleIssues.filter((i) => i.status === '已升级协调').length,
    已闭环: visibleIssues.filter((i) => i.status === '已闭环').length,
  };

  const filteredIssues = visibleIssues.filter((iss) => {
    const dl = getIssueDeadlineInfo(iss);
    if (deptFilter !== '全部' && (iss.assignedDept || '未分派') !== deptFilter) return false;
    if (quickTab === '全部') return true;
    if (quickTab === '已超期') return iss.status !== '已闭环' && dl.state === 'overdue';
    return iss.status === quickTab;
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pid = newProjId || visibleProjects[0]?.id;
    if (!pid || !newTitle.trim()) return;
    createIssue({
      projectId: pid,
      title: newTitle.trim(),
      category: newCat,
      description: newDesc.trim() || newTitle.trim(),
      evidenceFiles: newAttach ? [newAttach] : ['现场问题佐证.pdf'],
      assignedDept: newAssignDept || undefined,
      deadline: newAssignDept ? newDeadline : undefined,
    });
    setShowCreate(false);
    setNewTitle('');
    setNewDesc('');
    setNewAttach('');
    setNewAssignDept('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">项目落地问题协同与子任务督办</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            点击任意卡点进入全屏督办二级页，可按需拆分「单条脱敏子任务」流转至其他职能部门（不开放全流程权限）
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => setShowMeetingExport(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gov-600" />
            导出督办正式表
          </button>
          {(role === 'admin' || role === 'investment') && (
            <button
              onClick={() => {
                setNewProjId(visibleProjects[0]?.id || '');
                setShowCreate(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <Plus className="w-3.5 h-3.5" />
              登记落地卡点
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(Object.keys(tabCounts) as QuickTabKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setQuickTab(k)}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                quickTab === k
                  ? k === '已超期'
                    ? 'bg-rose-600 text-white'
                    : 'bg-gov-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {k} ({tabCounts[k]})
            </button>
          ))}
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
        >
          <option value="全部">全部主责单位</option>
          {COLLABORATOR_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Issue Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">卡点标题 / 关联项目</th>
                <th className="py-3 px-3">主责单位</th>
                <th className="py-3 px-3">跨部门协办子任务</th>
                <th className="py-3 px-3">时限预警</th>
                <th className="py-3 px-3">状态</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredIssues.map((iss) => {
                const dl = getIssueDeadlineInfo(iss);
                const subs = iss.subTasks || [];
                return (
                  <tr
                    key={iss.id}
                    onClick={() => setSelectedIssueId(iss.id)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 max-w-[300px]">
                      <div className="font-bold text-slate-900 leading-snug">{iss.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {iss.code} · {iss.projectName}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-800">
                      {iss.assignedDept || <span className="text-amber-700">待分派</span>}
                    </td>
                    <td className="py-3 px-3">
                      {subs.length === 0 ? (
                        <span className="text-slate-400">未拆分子任务</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {subs.map((st) => (
                            <span
                              key={st.id}
                              className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium text-[11px]"
                            >
                              {st.targetDept.replace(/^区/, '')} · {st.status}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <DeadlineBadge state={dl.state} label={dl.label} />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <IssueWorkflowBadge status={iss.status} />
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap space-x-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {(role === 'admin' || role === 'leader') && iss.status !== '已闭环' && (
                        <button
                          onClick={() => {
                            setSelectedIssueId(iss.id);
                            setShowDispatchSub(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold hover:bg-indigo-100"
                        >
                          拆子任务
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedIssueId(iss.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-medium hover:border-gov-500 hover:text-gov-700"
                      >
                        详情页
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Issue Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">登记项目落地卡点</h3>
              <button onClick={() => setShowCreate(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">关联入库项目 *</label>
                <select
                  value={newProjId}
                  onChange={(e) => setNewProjId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {visibleProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.projectName}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">问题类型</label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as ProjectIssue['category'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {['征地拆迁', '规划审批', '水电气配套', '环评能评', '政策兑现', '融资用地'].map(
                      (c) => (
                        <option key={c} value={c}>{c}</option>
                      )
                    )}
                  </select>
                </div>
                {role === 'admin' && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">直接分派主责（选填）</label>
                    <select
                      value={newAssignDept}
                      onChange={(e) => setNewAssignDept(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">暂不分派</option>
                      {COLLABORATOR_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              {newAssignDept && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">办结时限</label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">卡点标题 *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">情况说明</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <input
                  ref={evidenceFileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => setNewAttach(e.target.files?.[0]?.name || '')}
                />
                <button
                  type="button"
                  onClick={() => evidenceFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {newAttach ? `已选：${newAttach}` : '上传佐证附件'}
                </button>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  提交卡点
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <IssueAssignModal issue={assignTarget} onClose={() => setAssignTarget(null)} />
      <IssueUrgeModal issue={urgeTarget} onClose={() => setUrgeTarget(null)} />
      <IssueConfirmModal issue={confirmTarget} onClose={() => setConfirmTarget(null)} />
      <MeetingExportModal
        open={showMeetingExport}
        onClose={() => setShowMeetingExport(false)}
        defaultTemplate="issues"
      />
    </div>
  );
};
