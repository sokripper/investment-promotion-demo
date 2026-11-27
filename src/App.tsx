import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building,
  CheckCircle2,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Lock,
  Radar,
  RotateCcw,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Target,
  UserCircle2,
  X,
} from 'lucide-react';
import { ALL_AI_AGENTS, DemoProvider, useDemo } from './context/DemoContext';
import { ROLE_PROFILES } from './data/mockData';
import { NavKey, UserRole } from './types';
import { getIssueDeadlineInfo, getVisibleIssues } from './utils/helpers';
import { DashboardPage } from './pages/DashboardPage';
import { InternalLeadsPage } from './pages/InternalLeadsPage';
import { LeadsPushPage } from './pages/LeadsPushPage';
import { EnterpriseProfilePage } from './pages/EnterpriseProfilePage';
import { ProjectManagementPage } from './pages/ProjectManagementPage';
import { ProjectReportPage } from './pages/ProjectReportPage';
import { IssueSupervisionPage } from './pages/IssueSupervisionPage';
import { DataAtlasExportPage } from './pages/DataAtlasExportPage';
import { PermissionsPage } from './pages/PermissionsPage';
import { MobileMiniProgram } from './pages/MobileMiniProgram';

interface PrimaryNavItem {
  key: NavKey;
  label: string;
  icon: React.FC<{ className?: string }>;
  matchKeys: NavKey[];
  badge?: number;
  hasOverdue?: boolean;
  allowedRoles: UserRole[];
  platform: 'project' | 'leads';
}

const AppShell: React.FC = () => {
  const {
    role,
    profile,
    setRole,
    platformMode,
    setPlatformMode,
    activeNav,
    setActiveNav,
    navigateToLeads,
    navigateToProjects,
    returnOrigin,
    goBackFromSecondary,
    openNotificationTarget,
    leads,
    internalLeads,
    projects,
    issues,
    notifications,
    markAllNotificationsRead,
    resetDemoData,
    enabledAgents,
    toggleAgent,
    setAllAgents,
    toasts,
  } = useDemo();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [isMobileRoute, setIsMobileRoute] = useState(() =>
    typeof window !== 'undefined' && window.location.hash.startsWith('#/mobile')
  );

  useEffect(() => {
    const onHashChange = () => {
      setIsMobileRoute(window.location.hash.startsWith('#/mobile'));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const enabledAgentCount = useMemo(
    () => ALL_AI_AGENTS.filter((a) => enabledAgents[a.key]).length,
    [enabledAgents]
  );

  const roleNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.targetRole === role &&
          (!n.targetDept || n.targetDept === profile.department)
      ),
    [notifications, role, profile.department]
  );

  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const projectActionCount = useMemo(() => {
    if (role === 'admin') return projects.filter((p) => p.auditStatus === '待审核').length;
    if (role === 'investment')
      return projects.filter(
        (p) => p.department === profile.department && p.auditStatus === '已驳回'
      ).length;
    return 0;
  }, [projects, role, profile.department]);

  const myCollabPendingSubTasks = useMemo(() => {
    let cnt = 0;
    issues.forEach((iss) => {
      (iss.subTasks || []).forEach((st) => {
        if (st.targetDept === profile.department && st.status === '待办理') cnt += 1;
      });
    });
    return cnt;
  }, [issues, profile.department]);

  const issueStats = useMemo(() => {
    if (role === 'collaborator') {
      return { count: myCollabPendingSubTasks, hasOverdue: myCollabPendingSubTasks > 0 };
    }
    const visible = getVisibleIssues(issues, role, profile.department);
    const overdue = visible.filter(
      (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
    ).length;
    if (role === 'admin' || role === 'leader') {
      return {
        count: visible.filter((i) => i.status === '待分派').length + overdue,
        hasOverdue: overdue > 0,
      };
    }
    return {
      count: visible.filter((i) => i.status === '待提交人确认').length,
      hasOverdue: false,
    };
  }, [issues, role, profile.department, myCollabPendingSubTasks]);

  const pendingLeadsCount = useMemo(() => {
    if (role === 'admin') return leads.filter((l) => l.status === '待推送').length;
    if (role === 'investment')
      return leads.filter(
        (l) => l.assignedDepartment === profile.department && l.status === '已推送待跟进'
      ).length;
    return 0;
  }, [leads, role, profile.department]);

  const pendingInternalLeads = useMemo(
    () => (role === 'admin' ? internalLeads.filter((l) => l.status === '待投促分配').length : 0),
    [internalLeads, role]
  );

  // Strictly isolated navigation items per decoupled platform & role confidentiality
  const primaryNavItems: PrimaryNavItem[] = [
    {
      key: 'dashboard',
      label: '工作台',
      icon: LayoutDashboard,
      matchKeys: ['dashboard'],
      allowedRoles: ['leader', 'admin', 'investment'],
      platform: 'project',
    },
    {
      key: 'internal_leads',
      label: '主体考核与线索',
      icon: Target,
      matchKeys: ['internal_leads'],
      badge: pendingInternalLeads,
      allowedRoles: ['leader', 'admin', 'investment'],
      platform: 'project',
    },
    {
      key: 'project_management',
      label: '项目管理',
      icon: FolderKanban,
      matchKeys: ['project_management', 'project_report'],
      badge: projectActionCount,
      allowedRoles: ['leader', 'admin', 'investment'],
      platform: 'project',
    },
    {
      key: 'issue_supervision',
      label: role === 'collaborator' ? '我的协办子任务' : '问题与子任务督办',
      icon: ShieldAlert,
      matchKeys: ['issue_supervision'],
      badge: issueStats.count,
      hasOverdue: issueStats.hasOverdue,
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
      platform: 'project',
    },
    {
      key: 'data_atlas',
      label: '数据图谱',
      icon: BarChart3,
      matchKeys: ['data_atlas'],
      allowedRoles: ['leader', 'admin', 'investment'],
      platform: 'project',
    },
    {
      key: 'leads',
      label: '大数据线索推送池',
      icon: Radar,
      matchKeys: ['leads', 'enterprise_profile'],
      badge: pendingLeadsCount,
      allowedRoles: ['admin', 'investment'],
      platform: 'leads',
    },
  ];

  const visibleNavItems = primaryNavItems.filter(
    (item) => item.platform === platformMode && item.allowedRoles.includes(role)
  );

  const breadcrumb = useMemo(() => {
    switch (activeNav) {
      case 'dashboard':
        return { parent: '工作台' };
      case 'internal_leads':
        return { parent: '主体考核与内部线索' };
      case 'leads':
        return { parent: '大数据线索推送平台' };
      case 'enterprise_profile':
        return {
          parent: returnOrigin.label,
          parentClick: goBackFromSecondary,
          child: '企业多源深度画像',
        };
      case 'project_management':
        return { parent: '项目管理' };
      case 'project_report':
        return {
          parent: returnOrigin.label,
          parentClick: goBackFromSecondary,
          child: '在谈项目上报与选址',
        };
      case 'issue_supervision':
        return { parent: role === 'collaborator' ? '我的协办子任务单（保密视图）' : '问题与子任务督办' };
      case 'data_atlas':
        return { parent: '数据图谱' };
      case 'permissions':
        return { parent: '权限分级与配置' };
      default:
        return { parent: '工作台' };
    }
  }, [activeNav, returnOrigin.label, goBackFromSecondary, role]);

  const renderPage = () => {
    if (role === 'collaborator' && activeNav !== 'permissions') {
      return <IssueSupervisionPage />;
    }
    switch (activeNav) {
      case 'dashboard':
        return <DashboardPage />;
      case 'internal_leads':
        return <InternalLeadsPage />;
      case 'leads':
        return <LeadsPushPage />;
      case 'enterprise_profile':
        return <EnterpriseProfilePage />;
      case 'project_management':
        return <ProjectManagementPage />;
      case 'project_report':
        return <ProjectReportPage />;
      case 'issue_supervision':
        return <IssueSupervisionPage />;
      case 'data_atlas':
        return <DataAtlasExportPage />;
      case 'permissions':
        return <PermissionsPage />;
      default:
        return <DashboardPage />;
    }
  };

  const roleTabs: { key: UserRole; short: string; sub: string }[] = [
    { key: 'leader', short: '区领导', sub: '看进展' },
    { key: 'admin', short: '投促中心', sub: '统筹' },
    { key: 'investment', short: '招商部门', sub: '填报' },
    { key: 'collaborator', short: '协同单位', sub: '单任务' },
  ];

  const applyP0OnlyPreset = () => {
    ALL_AI_AGENTS.forEach((a) => {
      const want = a.tier === 'P0';
      if (enabledAgents[a.key] !== want) {
        toggleAgent(a.key);
      }
    });
  };

  if (isMobileRoute) {
    return (
      <>
        <MobileMiniProgram
          standalone
          onSwitchToDesktop={() => {
            window.location.hash = '';
          }}
        />
        <div className="fixed bottom-5 right-5 z-[70] space-y-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2.5 rounded-xl shadow-lg border border-slate-800 bg-slate-900 text-white text-xs font-medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Slim Left Sidebar */}
      <aside className="w-56 shrink-0 bg-gov-900 text-slate-200 flex flex-col border-r border-gov-800 sticky top-0 h-screen">
        <div className="h-14 px-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gov-600 flex items-center justify-center shrink-0">
            <Building className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-wide truncate">智招通</div>
            <div className="text-[10px] text-blue-300/80 truncate">
              {platformMode === 'leads' ? '大数据线索筛选平台' : '全区项目全流程平台'}
            </div>
          </div>
        </div>

        {/* Decoupled Platform Switcher inside Sidebar for Admin / Investment */}
        {(role === 'admin' || role === 'investment') && (
          <div className="px-2.5 pt-3">
            <div className="p-1 rounded-xl bg-white/5 border border-white/10 grid grid-cols-2 gap-1 text-[11px]">
              <button
                onClick={() => setPlatformMode('project')}
                className={`py-1.5 rounded-lg font-semibold transition-all ${
                  platformMode === 'project'
                    ? 'bg-gov-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                全流程平台
              </button>
              <button
                onClick={() => setPlatformMode('leads')}
                className={`py-1.5 rounded-lg font-semibold transition-all ${
                  platformMode === 'leads'
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                线索筛选端
              </button>
            </div>
          </div>
        )}

        {role === 'collaborator' && (
          <div className="mx-2.5 mt-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-200 leading-snug flex items-start gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
            <span>单任务脱敏视图：已自动屏蔽全区项目库与全流程</span>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-1">
          <div className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider text-blue-300/65 uppercase">
            {role === 'collaborator'
              ? '保密协办工单'
              : platformMode === 'leads'
              ? '外部大数据筛选（独立平台）'
              : '全区项目全流程管理'}
          </div>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.matchKeys.includes(activeNav);
            return (
              <button
                key={item.key}
                onClick={() => {
                  if (item.key === 'leads') {
                    navigateToLeads('pool');
                  } else if (item.key === 'project_management') {
                    navigateToProjects('library');
                  } else {
                    setActiveNav(item.key);
                  }
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
                  isActive
                    ? 'bg-gov-600 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-blue-300/80'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 text-[11px] rounded-full bg-white/15 text-blue-50 shrink-0">
                    {item.hasOverdue && <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/10 space-y-2">
          <button
            onClick={() => setActiveNav('permissions')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeNav === 'permissions'
                ? 'bg-white/15 text-white'
                : 'text-blue-200/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>权限分级与配置</span>
          </button>

          <div className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-2 flex items-center gap-2">
            <UserCircle2 className="w-7 h-7 text-blue-300/80 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{profile.name}</div>
              <div className="text-[10px] text-blue-200/70 truncate">{profile.department}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Crisp Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-5 flex items-center justify-between gap-3">
          {/* Origin-Aware Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            {breadcrumb.parentClick ? (
              <button
                onClick={breadcrumb.parentClick}
                className="text-slate-500 hover:text-gov-700 font-medium whitespace-nowrap"
              >
                {breadcrumb.parent}
              </button>
            ) : (
              <span className="text-slate-800 font-bold whitespace-nowrap">{breadcrumb.parent}</span>
            )}
            {breadcrumb.child && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-900 font-bold truncate">{breadcrumb.child}</span>
              </>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 4-Role Switcher */}
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              {roleTabs.map((rt) => {
                const active = role === rt.key;
                return (
                  <button
                    key={rt.key}
                    onClick={() => {
                      setRole(rt.key);
                      setShowNotifMenu(false);
                    }}
                    className={`px-2 py-1 rounded-md text-xs whitespace-nowrap shrink-0 transition-all flex items-center gap-1 ${
                      active
                        ? 'bg-gov-600 text-white font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    <span>{rt.short}</span>
                    <span
                      className={`text-[10px] px-1 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-500'
                      }`}
                    >
                      {rt.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Mobile Mini-Program Preview */}
            <button
              onClick={() => {
                setShowMobilePreview(true);
                setShowAiPanel(false);
                setShowNotifMenu(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 whitespace-nowrap transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              小程序端
            </button>

            {/* AI Agent Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowAiPanel((v) => !v);
                  setShowNotifMenu(false);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI ({enabledAgentCount}/{ALL_AI_AGENTS.length})
              </button>

              {showAiPanel && (
                <div className="absolute right-0 mt-2 w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">智能体模块自由开关</div>
                      <div className="text-[11px] text-slate-500">按需开关，Token 预算聚焦源头线索与审核预警</div>
                    </div>
                    <button
                      onClick={() => setShowAiPanel(false)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">快捷预设：</span>
                    <button
                      onClick={() => setAllAgents(true)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                    >
                      全部开启
                    </button>
                    <button
                      onClick={applyP0OnlyPreset}
                      className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
                    >
                      仅保留 P0
                    </button>
                    <button
                      onClick={() => setAllAgents(false)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      全部关闭
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {ALL_AI_AGENTS.map((agent) => (
                      <label
                        key={agent.key}
                        className="px-4 py-2.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/80"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                agent.tier === 'P0'
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {agent.tier}
                            </span>
                            <span className="text-xs font-semibold text-slate-900">{agent.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{agent.desc}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={enabledAgents[agent.key]}
                          onChange={() => toggleAgent(agent.key)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-500" />
              指引
            </button>

            <button
              onClick={resetDemoData}
              title="恢复所有演示数据到初始状态"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifMenu((v) => !v);
                  setShowAiPanel(false);
                }}
                className="relative p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      站内提醒（{ROLE_PROFILES[role].department}）
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-gov-600 hover:text-gov-800"
                      >
                        全部已读
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {roleNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">暂无站内提醒</div>
                    ) : (
                      roleNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            openNotificationTarget(n);
                            setShowNotifMenu(false);
                          }}
                          className={`p-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                            !n.read ? 'bg-blue-50/30' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{n.content}</p>
                          <div className="text-[11px] text-gov-600 mt-1.5">{n.time} · 直达 →</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-5 max-w-[1400px] w-full mx-auto">{renderPage()}</main>
      </div>

      {/* Mobile Mini-Program Preview */}
      {showMobilePreview && (
        <MobileMiniProgram onClose={() => setShowMobilePreview(false)} />
      )}

      {/* Presentation Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">新版客户沟通落地亮点演示路径</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  已按现场沟通全面升级：双平台解耦 · 6 阶段全周期 · 单子任务保密流转 · 全二级子页 · PC+小程序(1+小1)
                </p>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">1. 双平台解耦 & 区领导极简视角</div>
                <p className="text-slate-600 mt-1">
                  左侧顶部可独立切换「全流程平台 / 线索筛选端」；切到右上角「区领导」自动隔离外部线索，默认聚焦「本周有新进展」与「政策兑现申报资金（2,450 万元）」。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">2. 全周期 6 阶段 + 甘特里程碑 + 开会一键出正式表</div>
                <p className="text-slate-600 mt-1">
                  工作台支持年度/季度/月度甘特里程碑与 6 阶段泳道切换；点「开会一键出正式表」可预览并导出 4 套“导出即发”政务正式表。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">3. 单子任务保密流转（不开放全流程权限）</div>
                <p className="text-slate-600 mt-1">
                  在「问题与子任务督办」点进卡点二级页，点击「拆分派发子任务」流转给任意职能局；再切到右上角「协同单位（单任务）」，可见其仅能看到脱敏后的本单位协办任务单，完全看不到项目全流程与协议金额！
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">4. 微信小程序「1 + 小1」实时联动</div>
                <p className="text-slate-600 mt-1">
                  点击右上角绿色「小程序端」或手机打开 `#/mobile`，体验进展速览、单子任务催办/派发、外勤 GPS 拍图与全区简报，所有操作全二级页面且与 PC 实时互通。
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setShowGuide(false)}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
              >
                开始演示
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiet Toast Container */}
      <div className="fixed bottom-5 right-5 z-[70] space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2.5 rounded-xl shadow-lg border border-slate-800 bg-slate-900 text-white text-xs font-medium"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <DemoProvider>
      <AppShell />
    </DemoProvider>
  );
}
