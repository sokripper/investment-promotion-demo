import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  MapPin,
  Paperclip,
  Send,
  Sparkles,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { COLLABORATOR_DEPARTMENTS } from '../data/mockData';
import { ProjectIssue, ProjectRecord } from '../types';
import {
  generateEscalatingUrgeText,
  recommendIssueDispatch,
  runAuditPrecheck,
  verifyIssueClosure,
} from '../utils/aiEngine';
import { StageBadge } from './StatusBadges';

/**
 * 1. 就地分派责任单位与办理时限弹窗
 */
export const IssueAssignModal: React.FC<{
  issue: ProjectIssue | null;
  onClose: () => void;
}> = ({ issue, onClose }) => {
  const { assignIssue, isAgentEnabled } = useDemo();
  const [dept, setDept] = useState(COLLABORATOR_DEPARTMENTS[0]);
  const [deadline, setDeadline] = useState('2026-12-05');

  const aiRec = issue && isAgentEnabled('issue_dispatch') ? recommendIssueDispatch(issue) : null;

  useEffect(() => {
    if (!issue) return;
    if (isAgentEnabled('issue_dispatch')) {
      const rec = recommendIssueDispatch(issue);
      setDept(rec.dept);
      setDeadline(rec.deadline);
    } else {
      setDept(COLLABORATOR_DEPARTMENTS[0]);
      setDeadline('2026-12-05');
    }
  }, [issue, isAgentEnabled]);

  if (!issue) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    assignIssue(issue.id, dept, deadline);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">分派责任单位与办理时限</h3>
            <p className="text-xs text-slate-500 mt-1">{issue.title}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {aiRec && (
          <div className="mt-3 p-3 rounded-lg bg-indigo-50/50 border border-indigo-200/80 text-xs space-y-1">
            <div className="font-semibold text-indigo-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              AI 分派推荐（已预填）
            </div>
            <p className="text-slate-600 leading-relaxed">{aiRec.reason}</p>
            <div className="text-[11px] text-indigo-700">时限风险提示：{aiRec.riskNote}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">责任协同单位</label>
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {COLLABORATOR_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">办理时限</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <Send className="w-3.5 h-3.5" />
              确认分派
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * 2. 就地发起催办弹窗（含 AI 逐级催办话术）
 */
export const IssueUrgeModal: React.FC<{
  issue: ProjectIssue | null;
  onClose: () => void;
}> = ({ issue, onClose }) => {
  const { urgeIssue, isAgentEnabled } = useDemo();
  const [urgeText, setUrgeText] = useState('');
  const [levelLabel, setLevelLabel] = useState('');

  useEffect(() => {
    if (!issue) return;
    if (isAgentEnabled('issue_dispatch')) {
      const drafted = generateEscalatingUrgeText(issue);
      setLevelLabel(drafted.levelLabel);
      setUrgeText(drafted.message);
    } else {
      setLevelLabel('');
      setUrgeText('项目落地节点紧迫，请加快办理进度并尽快在线反馈阶段性办理情况。');
    }
  }, [issue, isAgentEnabled]);

  if (!issue) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    urgeIssue(issue.id, urgeText);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">发起督办催办</h3>
            <p className="text-xs text-slate-500 mt-1">
              {issue.assignedDept} · 即将发起第 {issue.urgeCount + 1} 次催办
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
          <div className="font-semibold text-slate-900">{issue.title}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{issue.projectName}</div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">催办通知内容</span>
            {levelLabel && (
              <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                <Sparkles className="w-3 h-3" />
                AI · {levelLabel}
              </span>
            )}
          </div>
          <textarea
            rows={4}
            value={urgeText}
            onChange={(e) => setUrgeText(e.target.value)}
            className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
            required
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
            >
              <BellRing className="w-3.5 h-3.5" />
              发送催办通知
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * 3. 协同单位就地反馈办理情况弹窗（带真实文件上传入口）
 */
export const IssueFeedbackModal: React.FC<{
  issue: ProjectIssue | null;
  onClose: () => void;
}> = ({ issue, onClose }) => {
  const { submitCollaboratorFeedback } = useDemo();
  const [text, setText] = useState('');
  const [attachName, setAttachName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (issue) {
      setText('');
      setAttachName('');
    }
  }, [issue]);

  if (!issue) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    submitCollaboratorFeedback(issue.id, text.trim(), attachName || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">协同单位在线反馈办理情况</h3>
            <p className="text-xs text-slate-500 mt-1">{issue.title}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              办理进展与结果说明 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="例如：已会同东区街道完成补偿协议签字，预计本周五前完成清表并移交施工围挡..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">办理回执 / 佐证附件</label>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setAttachName(file.name);
              }}
            />
            {attachName ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 truncate">
                  <Paperclip className="w-3.5 h-3.5 text-gov-600 shrink-0" />
                  <span className="truncate">{attachName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAttachName('')}
                  className="text-slate-400 hover:text-rose-600 ml-2"
                >
                  移除
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  选择本地文件上传
                </button>
                <button
                  type="button"
                  onClick={() => setAttachName('部门办理情况复函与佐证材料.pdf')}
                  className="text-xs text-slate-400 hover:text-gov-600"
                >
                  填入示例回执
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              提交反馈
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * 4. 问题提交人就地核验确认 / 追问 / 升级弹窗
 */
export const IssueConfirmModal: React.FC<{
  issue: ProjectIssue | null;
  onClose: () => void;
}> = ({ issue, onClose }) => {
  const { confirmIssueAction, isAgentEnabled } = useDemo();
  const [mode, setMode] = useState<'resolve' | 'followup' | 'escalate'>('resolve');
  const [note, setNote] = useState('');

  const aiVerdict = issue && isAgentEnabled('issue_dispatch') ? verifyIssueClosure(issue) : null;

  useEffect(() => {
    if (!issue) return;
    setNote('');
    if (isAgentEnabled('issue_dispatch')) {
      setMode(verifyIssueClosure(issue).recommendedMode);
    } else {
      setMode('resolve');
    }
  }, [issue, isAgentEnabled]);

  if (!issue) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const defaults = {
      resolve: '经核验问题已切实解决，同意闭环归档。',
      followup: '当前方案尚未完全消除卡点，请责任单位进一步明确落地时间表并补充佐证。',
      escalate: '涉及跨部门权责协同，单部门难以推进，申请提请区领导协调并纳入专题推进会上会研究。',
    };
    confirmIssueAction(issue.id, mode, note.trim() || defaults[mode]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">问题提交人核验与处置决策</h3>
            <p className="text-xs text-slate-500 mt-1">{issue.title}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
          <div className="font-semibold text-slate-900 mb-1">责任单位最新回复：</div>
          {issue.logs[issue.logs.length - 1]?.content}
        </div>

        {aiVerdict && (
          <div className="mt-2.5 p-3 rounded-lg bg-indigo-50/50 border border-indigo-200/80 text-xs">
            <div className="font-semibold text-indigo-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              AI 闭环核验：{aiVerdict.verdictLabel}
            </div>
            <p className="text-slate-600 mt-0.5 leading-relaxed">{aiVerdict.reason}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode('resolve')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'resolve'
                  ? 'border-gov-600 bg-blue-50/50 ring-1 ring-gov-600/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
              <div className="text-xs font-bold text-slate-900">确认闭环</div>
              <div className="text-[11px] text-slate-500 mt-0.5">归档完结</div>
            </button>
            <button
              type="button"
              onClick={() => setMode('followup')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'followup'
                  ? 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-500/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 mb-1" />
              <div className="text-xs font-bold text-slate-900">继续追问</div>
              <div className="text-[11px] text-slate-500 mt-0.5">退回补充</div>
            </button>
            <button
              type="button"
              onClick={() => setMode('escalate')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'escalate'
                  ? 'border-rose-500 bg-rose-50/50 ring-1 ring-rose-500/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-rose-600 mb-1" />
              <div className="text-xs font-bold text-slate-900">升级协调</div>
              <div className="text-[11px] text-slate-500 mt-0.5">提请领导/上会</div>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              处理意见（选填，留空使用标准模板）
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="填写核验结论或追问/升级要点..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              提交处理结果
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * 5. 工作台就地项目审核弹窗（含 AI 入库预检 + 通过/退回闭环）
 */
export const ProjectQuickAuditModal: React.FC<{
  project: ProjectRecord | null;
  onClose: () => void;
}> = ({ project, onClose }) => {
  const { projects, approveProject, rejectProject, isAgentEnabled } = useDemo();
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    if (project) {
      setRejecting(false);
      setRejectReason('');
    }
  }, [project]);

  if (!project) return null;

  const precheck = isAgentEnabled('audit_precheck')
    ? runAuditPrecheck(project, projects)
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4 max-h-[88vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-slate-400">{project.code}</span>
              <StageBadge stage={project.stage} />
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">{project.projectName}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {project.companyName} · {project.department}（{project.owner}）
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl">
          <div>
            <span className="text-slate-400">计划总投资</span>
            <div className="font-bold text-slate-900 mt-0.5">{project.investmentAmount} 亿元</div>
          </div>
          <div>
            <span className="text-slate-400">拟用地规模</span>
            <div className="font-bold text-slate-900 mt-0.5">{project.plannedLandArea} 亩</div>
          </div>
          <div>
            <span className="text-slate-400">主导产业</span>
            <div className="font-semibold text-slate-800 mt-0.5">{project.industryType}</div>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-1.5">
          <div>
            <span className="text-slate-400">建设内容：</span>
            {project.constructionContent}
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {project.location.address}
          </div>
          <div className="text-slate-500">
            水电气配套：水({project.utilitiesRequirement.water}) / 电({project.utilitiesRequirement.electricity}) / 气({project.utilitiesRequirement.gas})
          </div>
        </div>

        {precheck && (
          <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/35 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                AI 入库合规预检
              </span>
              <span className={`font-semibold ${precheck.pass ? 'text-emerald-700' : 'text-amber-700'}`}>
                {precheck.pass ? '全部达标 · 建议准予入库' : '存在指标异常 · 建议退回核实'}
              </span>
            </div>
            <div className="space-y-1.5">
              {precheck.checks.map((ck) => (
                <div key={ck.label} className="flex items-start gap-1.5 text-slate-700">
                  {ck.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <span>
                    <strong>{ck.label}：</strong>
                    {ck.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rejecting ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rejectReason.trim()) return;
              rejectProject(project.id, rejectReason.trim());
              onClose();
            }}
            className="space-y-3 pt-2 border-t border-slate-100"
          >
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700">退回修改意见 *</label>
              {precheck && (
                <button
                  type="button"
                  onClick={() => setRejectReason(precheck.suggestedRejectReason)}
                  className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  <Sparkles className="w-3 h-3" />
                  AI 起草退回意见
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="请明确告知填报人需核实或补充的指标..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejecting(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-600"
              >
                返回
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
              >
                确认退回修改
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => setRejecting(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              退回修改
            </button>
            <button
              type="button"
              onClick={() => {
                approveProject(project.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              审核通过 · 正式入库
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
