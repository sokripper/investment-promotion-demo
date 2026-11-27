import React, { useMemo } from 'react';
import { FilePlus2 } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { ProjectMgmtTab } from '../types';
import { getVisibleProjects } from '../utils/helpers';
import { ProjectLibraryPage } from './ProjectLibraryPage';
import { ProjectAuditPage } from './ProjectAuditPage';

export const ProjectManagementPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    issues,
    projectMgmtTab,
    setProjectMgmtTab,
    selectedProjectId,
    openProjectReport,
  } = useDemo();

  const visibleProjects = useMemo(
    () => getVisibleProjects(projects, issues, role, profile.department),
    [projects, issues, role, profile.department]
  );

  const counts = useMemo(
    () => ({
      library: visibleProjects.filter((p) => p.auditStatus === '已入库').length,
      pending_audit: visibleProjects.filter((p) => p.auditStatus === '待审核').length,
      rejected: visibleProjects.filter((p) => p.auditStatus === '已驳回').length,
    }),
    [visibleProjects]
  );

  const tabs: {
    key: ProjectMgmtTab;
    label: string;
    count: number;
    hiddenForCollab?: boolean;
  }[] = [
    { key: 'library', label: '已入库项目库', count: counts.library },
    {
      key: 'pending_audit',
      label: '待审核入库',
      count: counts.pending_audit,
      hiddenForCollab: true,
    },
    {
      key: 'rejected',
      label: '退回待修改',
      count: counts.rejected,
      hiddenForCollab: true,
    },
  ];

  // 进入项目详情二级子页面时，不叠加外层列表表头与 Tab，保持纯正二级页面体验
  if (projectMgmtTab === 'library' && selectedProjectId) {
    return <ProjectLibraryPage embedded />;
  }

  return (
    <div className="space-y-4">
      {/* Unified Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">招商项目管理</h1>
          <p className="text-xs text-slate-500 mt-0.5">{profile.scopeNote}</p>
        </div>

        {role !== 'collaborator' && (
          <button
            onClick={() => openProjectReport()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 transition-colors self-start"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            上报在谈项目
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {tabs
          .filter((t) => !(role === 'collaborator' && t.hiddenForCollab))
          .map((t) => {
            const active = projectMgmtTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setProjectMgmtTab(t.key)}
                className={`relative inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                  active
                    ? 'border-gov-600 text-gov-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                    active ? 'bg-gov-50 text-gov-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
      </div>

      {projectMgmtTab === 'library' && <ProjectLibraryPage embedded />}
      {projectMgmtTab === 'pending_audit' && <ProjectAuditPage embedded forcedTab="待审核" />}
      {projectMgmtTab === 'rejected' && <ProjectAuditPage embedded forcedTab="已驳回" />}
    </div>
  );
};
