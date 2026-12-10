import React from 'react';
import {
  AuditStatus,
  IssueIndicator,
  IssueWorkflowStatus,
  LeadStatus,
  ListStatus,
  ProjectLevel,
  ProjectStage,
  SignalType,
} from '../types';
import { DeadlineState } from '../utils/helpers';

export const ProjectLevelBadge: React.FC<{ level?: ProjectLevel }> = ({ level = '一般项目' }) => {
  if (level === '重点项目') {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-bold rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 whitespace-nowrap">
        重点项目
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium rounded bg-slate-100 text-slate-600 whitespace-nowrap">
      一般项目
    </span>
  );
};

export const StageBadge: React.FC<{ stage: ProjectStage }> = ({ stage }) => {
  const styles: Record<ProjectStage, string> = {
    在谈: 'bg-slate-100 text-slate-700',
    签约: 'bg-sky-50 text-sky-700',
    开工: 'bg-blue-50 text-gov-700',
    施工: 'bg-indigo-50 text-indigo-700',
    投产: 'bg-emerald-50 text-emerald-700',
    政策兑现: 'bg-amber-50 text-amber-800 border border-amber-200/70',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded whitespace-nowrap ${styles[stage]}`}>
      {stage}
    </span>
  );
};

export const ListStatusBadge: React.FC<{ status: ListStatus }> = ({ status }) => {
  const dotColor: Record<ListStatus, string> = {
    正常: 'bg-slate-400',
    滞后: 'bg-amber-500',
    办结: 'bg-emerald-500',
  };
  const textColor: Record<ListStatus, string> = {
    正常: 'text-slate-600',
    滞后: 'text-amber-700 font-medium',
    办结: 'text-slate-600',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${textColor[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor[status]}`} />
      {status}
    </span>
  );
};

export const IssueIndicatorBadge: React.FC<{ indicator: IssueIndicator; count?: number }> = ({
  indicator,
  count,
}) => {
  if (indicator === '正常推进') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        正常推进
      </span>
    );
  }
  if (indicator === '存在问题') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        存在问题{count ? ` (${count})` : ''}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded bg-rose-50 text-rose-700 border border-rose-200">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
      问题超期{count ? ` (${count})` : ''}
    </span>
  );
};

export const AuditStatusBadge: React.FC<{ status: AuditStatus }> = ({ status }) => {
  const styles: Record<AuditStatus, string> = {
    待审核: 'bg-amber-50 text-amber-800 border-amber-200',
    已入库: 'bg-slate-100 text-slate-700 border-slate-200',
    已驳回: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const LeadStatusBadge: React.FC<{ status: LeadStatus }> = ({ status }) => {
  const dot: Record<LeadStatus, string> = {
    待推送: 'bg-slate-400',
    已推送待跟进: 'bg-gov-500',
    跟进中: 'bg-gov-600',
    已转在谈项目: 'bg-emerald-500',
    暂缓跟进: 'bg-slate-300',
  };
  const text: Record<LeadStatus, string> = {
    待推送: 'text-slate-600',
    已推送待跟进: 'text-gov-700 font-medium',
    跟进中: 'text-slate-700 font-medium',
    已转在谈项目: 'text-emerald-700 font-medium',
    暂缓跟进: 'text-slate-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${text[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot[status]}`} />
      {status}
    </span>
  );
};

export const SignalTypeBadge: React.FC<{ type: SignalType }> = ({ type }) => {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-slate-100 text-slate-600">
      {type}
    </span>
  );
};

export const IssueWorkflowBadge: React.FC<{ status: IssueWorkflowStatus }> = ({ status }) => {
  const styles: Record<IssueWorkflowStatus, string> = {
    待分派: 'bg-slate-100 text-slate-700',
    办理中: 'bg-blue-50 text-gov-700',
    待提交人确认: 'bg-amber-50 text-amber-800',
    已闭环: 'bg-slate-100 text-slate-500',
    已升级协调: 'bg-rose-50 text-rose-700',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${styles[status]}`}>
      {status}
    </span>
  );
};

export const DeadlineBadge: React.FC<{ state: DeadlineState; label: string }> = ({ state, label }) => {
  if (state === 'overdue') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded bg-rose-50 text-rose-700 border border-rose-200">
        {label}
      </span>
    );
  }
  if (state === 'near') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-amber-50 text-amber-800 border border-amber-200">
        {label}
      </span>
    );
  }
  return <span className="inline-flex items-center text-xs text-slate-500">{label}</span>;
};
