import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  MapPin,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { AuditStatus, ProjectRecord } from '../types';
import { AuditStatusBadge, StageBadge } from '../components/StatusBadges';
import { runAuditPrecheck } from '../utils/aiEngine';

export const ProjectAuditPage: React.FC<{
  embedded?: boolean;
  forcedTab?: AuditStatus;
}> = ({ embedded = false, forcedTab }) => {
  const {
    role,
    profile,
    projects,
    approveProject,
    rejectProject,
    openProjectReport,
    openProjectDetail,
    openProjectResearch,
    focusIntent,
    clearFocusIntent,
    isAgentEnabled,
  } = useDemo();

  const [localTab, setLocalTab] = useState<AuditStatus>(forcedTab || '待审核');
  const tab = forcedTab ?? localTab;
  const [rejectTarget, setRejectTarget] = useState<ProjectRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const scopedProjects = useMemo(() => {
    if (role === 'admin') return projects;
    return projects.filter((p) => p.department === profile.department);
  }, [projects, role, profile.department]);

  const filtered = scopedProjects.filter((p) => p.auditStatus === tab);

  const counts = {
    待审核: scopedProjects.filter((p) => p.auditStatus === '待审核').length,
    已驳回: scopedProjects.filter((p) => p.auditStatus === '已驳回').length,
    已入库: scopedProjects.filter((p) => p.auditStatus === '已入库').length,
  };

  const handleOpenRejectModal = (proj: ProjectRecord) => {
    setRejectTarget(proj);
    setRejectReason('');
    clearFocusIntent();
  };

  const handleAiDraftReject = () => {
    if (!rejectTarget) return;
    const precheck = runAuditPrecheck(rejectTarget, projects);
    setRejectReason(precheck.suggestedRejectReason);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    rejectProject(rejectTarget.id, rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-4">
      {!embedded && (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-gov-600" />
                项目审核、退回与入库
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                通过即正式入库，驳回须填写理由退回填报人修改
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            {(['待审核', '已驳回', '已入库'] as AuditStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => setLocalTab(status)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  tab === status
                    ? 'bg-gov-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{status}</span>
                <span>({counts[status]})</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Cards */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-400">
            当前「{tab}」队列暂无项目记录
          </div>
        ) : (
          filtered.map((proj) => {
            const isFocused =
              focusIntent?.type === 'audit_project' && focusIntent.projectId === proj.id;
            const precheck =
              isAgentEnabled('audit_precheck') && proj.auditStatus === '待审核'
                ? runAuditPrecheck(proj, projects)
                : null;

            return (
              <div
                key={proj.id}
                className={`bg-white rounded-xl border p-5 space-y-3.5 transition-all ${
                  isFocused
                    ? 'border-gov-500 ring-2 ring-gov-500/15'
                    : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">{proj.code}</span>
                      <h3 className="text-sm font-bold text-slate-900">{proj.projectName}</h3>
                      <StageBadge stage={proj.stage} />
                      <AuditStatusBadge status={proj.auditStatus} />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-50/80 p-3 rounded-lg">
                      <div>
                        <span className="text-slate-400">投资企业</span>
                        <div className="font-medium text-slate-800 mt-0.5 truncate">
                          {proj.companyName}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">总投资 / 拟用地</span>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {proj.investmentAmount} 亿元 / {proj.plannedLandArea} 亩
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">上报部门 / 填报人</span>
                        <div className="font-medium text-slate-800 mt-0.5">
                          {proj.department} · {proj.owner}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">提交日期 / 产业</span>
                        <div className="font-medium text-slate-800 mt-0.5">
                          {proj.submittedAt} · {proj.industryType}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <div>
                        <span className="text-slate-400">建设内容：</span>
                        {proj.constructionContent}
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {proj.location.address}
                        </span>
                        <span>
                          配套：水({proj.utilitiesRequirement.water}) / 电({proj.utilitiesRequirement.electricity}) / 气({proj.utilitiesRequirement.gas})
                        </span>
                      </div>
                    </div>

                    {/* AI Audit Pre-check Inline Card */}
                    {precheck && (
                      <div className="rounded-lg border border-indigo-200/70 bg-indigo-50/35 p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                            AI 入库合规预检
                          </span>
                          <span
                            className={`font-semibold ${
                              precheck.pass ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {precheck.pass ? '全部达标 · 建议准予入库' : '存在指标异常 · 建议退回核实'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {precheck.checks.map((ck) => (
                            <div
                              key={ck.label}
                              className="bg-white/90 rounded px-2.5 py-1.5 border border-slate-200/70 flex items-start gap-1.5"
                            >
                              {ck.ok ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0">
                                <div className="font-medium text-slate-800">{ck.label}</div>
                                <div className="text-[11px] text-slate-500 leading-snug">{ck.detail}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {proj.auditStatus === '已驳回' && proj.rejectReason && (
                      <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <strong>退回理由（{proj.auditedAt} · {proj.auditor}）：</strong>
                          {proj.rejectReason}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Column */}
                  <div className="flex lg:flex-col gap-2 shrink-0 lg:w-40">
                    <button
                      onClick={() => openProjectResearch(proj.id)}
                      className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI 企业研判
                    </button>
                    {role === 'admin' && proj.auditStatus === '待审核' && (
                      <>
                        <button
                          onClick={() => {
                            clearFocusIntent();
                            approveProject(proj.id);
                          }}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          通过并入库
                        </button>
                        <button
                          onClick={() => handleOpenRejectModal(proj)}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-rose-300 hover:text-rose-700"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          退回修改
                        </button>
                      </>
                    )}

                    {proj.auditStatus === '已驳回' && (role === 'investment' || role === 'admin') && (
                      <button
                        onClick={() => openProjectReport({ rejectedProjectId: proj.id })}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        修改并重提
                      </button>
                    )}

                    {proj.auditStatus === '已入库' && (
                      <button
                        onClick={() => openProjectDetail(proj.id)}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        查看项目详情
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reject Reason Modal (with AI Auto-Draft) */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-base font-bold text-slate-900">退回填报人修改</h3>
            <p className="text-xs text-slate-500 mt-1">{rejectTarget.projectName}</p>
            <form onSubmit={handleConfirmReject} className="mt-4 space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    退回修改意见 <span className="text-rose-500">*</span>
                  </label>
                  {isAgentEnabled('audit_precheck') && (
                    <button
                      type="button"
                      onClick={handleAiDraftReject}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      <Sparkles className="w-3 h-3" />
                      AI 起草退回意见
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="请写明需补充或核实的指标项..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                >
                  确认退回
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
