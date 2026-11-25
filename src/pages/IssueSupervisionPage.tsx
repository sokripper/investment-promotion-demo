import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  Clock,
  Download,
  FileCheck2,
  MessageSquareReply,
  Paperclip,
  Plus,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { COLLABORATOR_DEPARTMENTS, DEMO_TODAY } from '../data/mockData';
import { ProjectIssue } from '../types';
import {
  downloadCsv,
  getIssueDeadlineInfo,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import { DeadlineBadge, IssueWorkflowBadge } from '../components/StatusBadges';
import {
  IssueAssignModal,
  IssueConfirmModal,
  IssueFeedbackModal,
  IssueUrgeModal,
} from '../components/QuickActionModals';

type QuickTabKey =
  | '全部'
  | '待分派'
  | '办理中'
  | '待提交人确认'
  | '已超期'
  | '临近超期'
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
    focusIntent,
    clearFocusIntent,
    showToast,
  } = useDemo();

  const [quickTab, setQuickTab] = useState<QuickTabKey>('全部');
  const [deptFilter, setDeptFilter] = useState<string>('全部');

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

  // Shared Action Modals
  const [assignTarget, setAssignTarget] = useState<ProjectIssue | null>(null);
  const [urgeTarget, setUrgeTarget] = useState<ProjectIssue | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<ProjectIssue | null>(null);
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
    } else if (focusIntent.type === 'feedback_issue') {
      const found = issues.find((i) => i.id === focusIntent.issueId);
      if (found) setFeedbackTarget(found);
      clearFocusIntent();
    }
  }, [focusIntent, issues, clearFocusIntent]);

  const tabCounts = useMemo(() => {
    const overdue = visibleIssues.filter(
      (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
    ).length;
    const near = visibleIssues.filter(
      (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'near'
    ).length;
    return {
      全部: visibleIssues.length,
      待分派: visibleIssues.filter((i) => i.status === '待分派').length,
      办理中: visibleIssues.filter((i) => i.status === '办理中').length,
      待提交人确认: visibleIssues.filter((i) => i.status === '待提交人确认').length,
      已超期: overdue,
      临近超期: near,
      已升级协调: visibleIssues.filter((i) => i.status === '已升级协调').length,
      已闭环: visibleIssues.filter((i) => i.status === '已闭环').length,
    };
  }, [visibleIssues]);

  const filteredIssues = useMemo(() => {
    return visibleIssues.filter((iss) => {
      const dl = getIssueDeadlineInfo(iss);
      if (deptFilter !== '全部' && (iss.assignedDept || '未分派') !== deptFilter) return false;
      if (quickTab === '全部') return true;
      if (quickTab === '已超期') return iss.status !== '已闭环' && dl.state === 'overdue';
      if (quickTab === '临近超期') return iss.status !== '已闭环' && dl.state === 'near';
      return iss.status === quickTab;
    });
  }, [visibleIssues, quickTab, deptFilter]);

  const activeIssueDetail = useMemo(
    () => visibleIssues.find((i) => i.id === selectedIssueId) || null,
    [visibleIssues, selectedIssueId]
  );

  const handleExportLedger = () => {
    const headers = [
      '督办编号',
      '关联项目',
      '问题标题',
      '问题类别',
      '提交部门',
      '提交人',
      '责任单位',
      '办理时限',
      '时限状态',
      '流程状态',
      '催办次数',
    ];
    const rows = filteredIssues.map((i) => {
      const dl = getIssueDeadlineInfo(i);
      return [
        i.code,
        i.projectName,
        i.title,
        i.category,
        i.reporterDept,
        i.reporter,
        i.assignedDept || '待分派',
        i.deadline || '未设定',
        dl.label,
        i.status,
        i.urgeCount,
      ];
    });
    const scope = role === 'admin' ? '全区' : profile.department;
    downloadCsv(`问题督办台账_${scope}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出 ${rows.length} 条问题督办台账`);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProjId = newProjId || visibleProjects[0]?.id;
    if (!targetProjId || !newTitle.trim()) return;
    createIssue({
      projectId: targetProjId,
      title: newTitle.trim(),
      category: newCat,
      description: newDesc.trim() || newTitle.trim(),
      evidenceFiles: newAttach.trim() ? [newAttach.trim()] : [],
      assignedDept: role === 'admin' && newAssignDept ? newAssignDept : undefined,
      deadline: role === 'admin' && newAssignDept ? newDeadline : undefined,
    });
    setShowCreate(false);
    setNewTitle('');
    setNewDesc('');
    setNewAttach('');
  };

  const quickTabs: { key: QuickTabKey; label: string; isDanger?: boolean }[] = [
    { key: '全部', label: '全部' },
    ...(role !== 'collaborator' ? [{ key: '待分派' as const, label: '待分派' }] : []),
    { key: '办理中', label: '办理中' },
    { key: '待提交人确认', label: '待确认' },
    { key: '已超期', label: '已超期', isDanger: true },
    { key: '临近超期', label: '临近超期' },
    { key: '已升级协调', label: '已升级' },
    { key: '已闭环', label: '已闭环' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">问题协同督办</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {profile.scopeNote} · 办结率{' '}
            <strong className="text-slate-700">
              {visibleIssues.length > 0
                ? Math.round((tabCounts.已闭环 / visibleIssues.length) * 100)
                : 100}
              %
            </strong>
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={handleExportLedger}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            导出台账
          </button>
          {role !== 'collaborator' && (
            <button
              onClick={() => {
                setNewProjId(visibleProjects[0]?.id || '');
                setShowCreate(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <Plus className="w-3.5 h-3.5" />
              登记卡点
            </button>
          )}
        </div>
      </div>

      {/* Unified Filter Tabs */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 flex-wrap">
          {quickTabs.map((t) => {
            const active = quickTab === t.key;
            const count = tabCounts[t.key];
            return (
              <button
                key={t.key}
                onClick={() => setQuickTab(t.key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 ${
                  active
                    ? t.isDanger
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'bg-slate-900 text-white font-semibold'
                    : t.isDanger && count > 0
                    ? 'text-rose-700 bg-rose-50/70 hover:bg-rose-100/70 font-medium'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[11px] ${
                    active
                      ? 'text-white/80'
                      : t.isDanger && count > 0
                      ? 'text-rose-600'
                      : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-700"
        >
          <option value="全部">全部责任单位</option>
          <option value="未分派">未分派</option>
          {COLLABORATOR_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Supervision Ledger Cards */}
      <div className="space-y-3">
        {filteredIssues.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-400">
            当前筛选条件下暂无督办问题记录
          </div>
        ) : (
          filteredIssues.map((iss) => {
            const dl = getIssueDeadlineInfo(iss);
            const isOverdue = dl.state === 'overdue';
            const canConfirm =
              iss.status === '待提交人确认' &&
              (role === 'admin' ||
                (role === 'investment' && iss.projectDepartment === profile.department));
            const canFeedback =
              iss.status === '办理中' &&
              role === 'collaborator' &&
              iss.assignedDept === profile.department;

            return (
              <div
                key={iss.id}
                className={`rounded-xl border p-4 transition-all bg-white ${
                  isOverdue
                    ? 'border-rose-200 border-l-4 border-l-rose-500'
                    : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">{iss.code}</span>
                      <span className="text-xs text-slate-500">[{iss.category}]</span>
                      <h3 className="text-sm font-bold text-slate-900">{iss.title}</h3>
                      <IssueWorkflowBadge status={iss.status} />
                      <DeadlineBadge state={dl.state} label={dl.label} />
                      {iss.urgeCount > 0 && (
                        <span className="text-xs text-rose-600 font-medium">
                          催办 {iss.urgeCount} 次
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap gap-x-5 gap-y-1">
                      <span>
                        关联项目：
                        <button
                          onClick={() => openProjectDetail(iss.projectId)}
                          className="text-slate-800 hover:text-gov-700 font-medium"
                        >
                          {iss.projectName}
                        </button>
                      </span>
                      <span>
                        提交：{iss.reporter}（{iss.reporterDept}）
                      </span>
                      <span>
                        责任单位：
                        <strong className={iss.assignedDept ? 'text-slate-800' : 'text-amber-700'}>
                          {iss.assignedDept || '待分派'}
                        </strong>
                      </span>
                      {iss.deadline && (
                        <span>
                          限期：<span className="font-mono text-slate-700">{iss.deadline}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{iss.description}</p>

                    {iss.escalationNote && (
                      <div className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200/80 text-xs text-rose-900 flex items-center gap-2">
                        <ArrowUpRight className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>升级协调：{iss.escalationNote}</span>
                      </div>
                    )}

                    {iss.logs.length > 0 && (
                      <div className="text-xs text-slate-400 flex items-center justify-between gap-3 pt-1.5 border-t border-slate-100 min-w-0">
                        <span className="truncate min-w-0 flex-1">
                          最新（{iss.logs[iss.logs.length - 1].time} ·{' '}
                          {iss.logs[iss.logs.length - 1].actor}）：
                          <span className="text-slate-600">
                            {iss.logs[iss.logs.length - 1].content}
                          </span>
                        </span>
                        <button
                          onClick={() => setSelectedIssueId(iss.id)}
                          className="text-gov-600 hover:text-gov-800 font-medium shrink-0 whitespace-nowrap"
                        >
                          流转记录 ({iss.logs.length})
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Role Action Column */}
                  <div className="flex flex-wrap lg:flex-col gap-2 shrink-0 lg:w-36">
                    {role === 'admin' && iss.status === '待分派' && (
                      <button
                        onClick={() => setAssignTarget(iss)}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        分派单位
                      </button>
                    )}

                    {role === 'admin' &&
                      (iss.status === '办理中' || iss.status === '已升级协调') && (
                        <button
                          onClick={() => setUrgeTarget(iss)}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                        >
                          <BellRing className="w-3.5 h-3.5" />
                          催办
                        </button>
                      )}

                    {canFeedback && (
                      <button
                        onClick={() => setFeedbackTarget(iss)}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                      >
                        <MessageSquareReply className="w-3.5 h-3.5" />
                        反馈办理
                      </button>
                    )}

                    {canConfirm && (
                      <button
                        onClick={() => setConfirmTarget(iss)}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        核验确认
                      </button>
                    )}

                    <button
                      onClick={() => setSelectedIssueId(iss.id)}
                      className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      详情
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Issue Detail Drawer */}
      {activeIssueDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-slate-400">{activeIssueDetail.code}</span>
                  <IssueWorkflowBadge status={activeIssueDetail.status} />
                  <DeadlineBadge
                    state={getIssueDeadlineInfo(activeIssueDetail).state}
                    label={getIssueDeadlineInfo(activeIssueDetail).label}
                  />
                </div>
                <h2 className="text-base font-bold text-slate-900">{activeIssueDetail.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{activeIssueDetail.projectName}</p>
              </div>
              <button
                onClick={() => setSelectedIssueId(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 flex-1">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50/80 p-4 rounded-xl border border-slate-200/80">
                <div>
                  <span className="text-slate-400">问题类别：</span>
                  <strong className="text-slate-800">{activeIssueDetail.category}</strong>
                </div>
                <div>
                  <span className="text-slate-400">责任单位：</span>
                  <strong className="text-slate-800">{activeIssueDetail.assignedDept || '待分派'}</strong>
                </div>
                <div>
                  <span className="text-slate-400">办理时限：</span>
                  <strong className="font-mono text-slate-800">{activeIssueDetail.deadline || '未设定'}</strong>
                </div>
                <div>
                  <span className="text-slate-400">累计催办：</span>
                  <strong className="text-slate-800">{activeIssueDetail.urgeCount} 次</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-700">卡点描述与佐证</div>
                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg">
                  {activeIssueDetail.description}
                </p>
                {activeIssueDetail.evidenceFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeIssueDetail.evidenceFiles.map((f, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs"
                      >
                        <Paperclip className="w-3 h-3 text-slate-400" />
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-700">全程协同流转记录</div>
                <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {activeIssueDetail.logs.map((log) => (
                    <div key={log.id} className="relative bg-slate-50/80 rounded-xl p-3 border border-slate-200/80 text-xs">
                      <span className="absolute -left-[19px] top-3.5 w-2.5 h-2.5 rounded-full bg-gov-600 ring-4 ring-white" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{log.action}</span>
                        <span className="text-slate-400 font-mono">{log.time}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {log.actor} · {log.roleLabel}
                      </div>
                      <p className="text-slate-700 mt-1.5 leading-relaxed">{log.content}</p>
                      {log.attachments && log.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {log.attachments.map((att, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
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

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-end gap-2">
              {role === 'admin' && activeIssueDetail.status === '待分派' && (
                <button
                  onClick={() => {
                    const target = activeIssueDetail;
                    setSelectedIssueId(null);
                    setAssignTarget(target);
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  分派责任单位
                </button>
              )}
              {role === 'admin' &&
                (activeIssueDetail.status === '办理中' || activeIssueDetail.status === '已升级协调') && (
                  <button
                    onClick={() => {
                      const target = activeIssueDetail;
                      setSelectedIssueId(null);
                      setUrgeTarget(target);
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                  >
                    发起催办
                  </button>
                )}
              {role === 'collaborator' &&
                activeIssueDetail.status === '办理中' &&
                activeIssueDetail.assignedDept === profile.department && (
                  <button
                    onClick={() => {
                      const target = activeIssueDetail;
                      setSelectedIssueId(null);
                      setFeedbackTarget(target);
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                  >
                    在线反馈进展
                  </button>
                )}
              {activeIssueDetail.status === '待提交人确认' &&
                (role === 'admin' ||
                  (role === 'investment' &&
                    activeIssueDetail.projectDepartment === profile.department)) && (
                  <button
                    onClick={() => {
                      const target = activeIssueDetail;
                      setSelectedIssueId(null);
                      setConfirmTarget(target);
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                  >
                    核验确认闭环
                  </button>
                )}
              <button
                onClick={() => setSelectedIssueId(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Issue (with Real File Upload) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">登记项目落地卡点</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">关联入库项目</label>
                <select
                  value={newProjId}
                  onChange={(e) => setNewProjId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  required
                >
                  {visibleProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.projectName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">问题类别</label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as ProjectIssue['category'])}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="征地拆迁">征地拆迁</option>
                    <option value="规划审批">规划审批</option>
                    <option value="水电气配套">水电气配套</option>
                    <option value="环评能评">环评能评</option>
                    <option value="政策兑现">政策兑现</option>
                    <option value="融资用地">融资用地</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">佐证附件</label>
                  <input
                    ref={evidenceFileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setNewAttach(f.name);
                    }}
                  />
                  {newAttach ? (
                    <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <span className="truncate text-slate-700">{newAttach}</span>
                      <button
                        type="button"
                        onClick={() => setNewAttach('')}
                        className="text-slate-400 hover:text-rose-600 ml-1 shrink-0"
                      >
                        移除
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => evidenceFileRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      选择文件上传
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">卡点标题 *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例如：地块红线内存在10kV农网杆线未迁改"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">详细问题描述</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="写明堵点现状、对开工节点的影响及需协调事项..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  required
                />
              </div>
              {role === 'admin' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">直接指派责任单位（可选）</label>
                    <select
                      value={newAssignDept}
                      onChange={(e) => setNewAssignDept(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">暂不分派（进入待分派）</option>
                      {COLLABORATOR_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">设定办理时限</label>
                    <input
                      type="date"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  提交问题
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shared Modals */}
      <IssueAssignModal issue={assignTarget} onClose={() => setAssignTarget(null)} />
      <IssueUrgeModal issue={urgeTarget} onClose={() => setUrgeTarget(null)} />
      <IssueFeedbackModal issue={feedbackTarget} onClose={() => setFeedbackTarget(null)} />
      <IssueConfirmModal issue={confirmTarget} onClose={() => setConfirmTarget(null)} />
    </div>
  );
};
