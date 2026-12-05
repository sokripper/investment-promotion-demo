import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileSearch,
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

interface SidebarNavItem {
  key: NavKey;
  label: string;
  icon: React.FC<{ className?: string }>;
  matchKeys: NavKey[];
  badge?: number;
  hasOverdue?: boolean;
  highlightTag?: string;
}

interface SidebarSection {
  id: string;
  title: string;
  audience: string;
  allowedRoles: UserRole[];
  lockedHint: Partial<Record<UserRole, string>>;
  items: SidebarNavItem[];
}

const ROLE_SWITCH_OPTIONS: {
  key: UserRole;
  title: string;
  tag: string;
  summary: string;
  visibleSections: string;
}[] = [
  {
    key: 'leader',
    title: '区领导',
    tag: '看进展与研判',
    summary: '查看全区项目进度、企业研判报告、政策兑现与卡点督办',
    visibleSections: '可见：项目与研判 + 跨部门协同（隐藏外部线索）',
  },
  {
    key: 'admin',
    title: '投促中心',
    tag: '全功能统筹',
    summary: '审核入库、筛选外部线索、统筹项目推进与分派跨部门子任务',
    visibleSections: '可见：全部三节菜单',
  },
  {
    key: 'investment',
    title: '招商部门',
    tag: '项目填报与跟进',
    summary: '跟进分派线索、上报在谈项目、更新推进节点与核验卡点',
    visibleSections: '可见：全部三节菜单（限本部门数据）',
  },
  {
    key: 'collaborator',
    title: '协同职能局',
    tag: '单任务保密视图',
    summary: '仅处理本局协办子任务单，看不到全区项目库与协议金额',
    visibleSections: '仅可见：跨部门协同 · 我的协办子任务',
  },
];

const AppShell: React.FC = () => {
  const {
    role,
    profile,
    setRole,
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

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [isMobileRoute, setIsMobileRoute] = useState(() =>
    typeof window !== 'undefined' && window.location.hash.startsWith('#/mobile')
  );

  const roleMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onHashChange = () => {
      setIsMobileRoute(window.location.hash.startsWith('#/mobile'));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setShowRoleMenu(false);
      }
    };
    if (showRoleMenu) {
      document.addEventListener('mousedown', onOutsideClick);
    }
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [showRoleMenu]);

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

  // Unified 1-Platform Sidebar grouped into 3 clear permission sections
  const sidebarSections: SidebarSection[] = [
    {
      id: 'core',
      title: '一、项目与研判',
      audience: '领导 / 投促 / 招商',
      allowedRoles: ['leader', 'admin', 'investment'],
      lockedHint: {
        collaborator: '职能局不可见（自动屏蔽项目库）',
      },
      items: [
        {
          key: 'dashboard',
          label: '工作台',
          icon: LayoutDashboard,
          matchKeys: ['dashboard'],
        },
        {
          key: 'enterprise_profile',
          label: '企业研判',
          icon: FileSearch,
          matchKeys: ['enterprise_profile'],
          highlightTag: 'AI',
        },
        {
          key: 'project_management',
          label: '项目管理',
          icon: FolderKanban,
          matchKeys: ['project_management', 'project_report'],
          badge: projectActionCount,
        },
        {
          key: 'internal_leads',
          label: '主体考核',
          icon: Target,
          matchKeys: ['internal_leads'],
          badge: pendingInternalLeads,
        },
        {
          key: 'data_atlas',
          label: '数据图谱',
          icon: BarChart3,
          matchKeys: ['data_atlas'],
        },
      ],
    },
    {
      id: 'leads',
      title: '二、外部线索',
      audience: '仅投促 / 招商',
      allowedRoles: ['admin', 'investment'],
      lockedHint: {
        leader: '区领导视角已隐藏',
        collaborator: '职能局不可见',
      },
      items: [
        {
          key: 'leads',
          label: '外部线索池',
          icon: Radar,
          matchKeys: ['leads'],
          badge: pendingLeadsCount,
        },
      ],
    },
    {
      id: 'collab',
      title: '三、跨部门协同',
      audience: '含职能局单任务',
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
      lockedHint: {},
      items: [
        {
          key: 'issue_supervision',
          label: role === 'collaborator' ? '我的协办子任务' : '问题督办',
          icon: ShieldAlert,
          matchKeys: ['issue_supervision'],
          badge: issueStats.count,
          hasOverdue: issueStats.hasOverdue,
        },
      ],
    },
  ];

  const currentRoleOption =
    ROLE_SWITCH_OPTIONS.find((r) => r.key === role) || ROLE_SWITCH_OPTIONS[1];

  const breadcrumb = useMemo(() => {
    switch (activeNav) {
      case 'dashboard':
        return { parent: '工作台' };
      case 'enterprise_profile':
        return { parent: '企业研判' };
      case 'project_management':
        return { parent: '项目管理' };
      case 'project_report':
        return {
          parent: returnOrigin.label,
          parentClick: goBackFromSecondary,
          child: '项目上报与选址',
        };
      case 'internal_leads':
        return { parent: '主体考核' };
      case 'leads':
        return { parent: '外部线索池' };
      case 'issue_supervision':
        return { parent: role === 'collaborator' ? '我的协办子任务（保密视图）' : '问题督办' };
      case 'data_atlas':
        return { parent: '数据图谱' };
      case 'permissions':
        return { parent: '权限说明' };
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
      {/* Unified Left Sidebar with 3 Role-Labeled Sections */}
      <aside className="w-60 shrink-0 bg-gov-900 text-slate-200 flex flex-col border-r border-gov-800 sticky top-0 h-screen">
        <div className="h-14 px-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gov-600 flex items-center justify-center shrink-0">
            <Building className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-wide truncate">智招通</div>
            <div className="text-[10px] text-blue-300/80 truncate">
              一体化招商项目数字化平台
            </div>
          </div>
        </div>

        {/* 3 Grouped Permission Sections */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3.5">
          {sidebarSections.map((section) => {
            const canSeeSection = section.allowedRoles.includes(role);
            return (
              <div
                key={section.id}
                className={`rounded-xl p-1.5 border transition-colors ${
                  canSeeSection
                    ? 'bg-white/[0.03] border-white/10'
                    : 'bg-white/[0.015] border-dashed border-white/10'
                }`}
              >
                <div className="px-2 py-1 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-blue-100/90 tracking-wide">
                    {section.title}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-blue-200/80 shrink-0">
                    {section.audience}
                  </span>
                </div>

                {canSeeSection ? (
                  <div className="mt-1 space-y-0.5">
                    {section.items.map((item) => {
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
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all ${
                            isActive
                              ? 'bg-gov-600 text-white shadow-2xs'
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
                          <span className="flex items-center gap-1 shrink-0">
                            {item.highlightTag && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                  isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-indigo-500/30 text-indigo-200'
                                }`}
                              >
                                {item.highlightTag}
                              </span>
                            )}
                            {item.badge !== undefined && item.badge > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 text-[11px] rounded-full bg-white/15 text-blue-50">
                                {item.hasOverdue && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                )}
                                {item.badge}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-1 px-2.5 py-2 rounded-lg bg-slate-950/30 text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Lock className="w-3 h-3 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {section.lockedHint[role] || '当前角色不可见'}
                    </span>
                  </div>
                )}
              </div>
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
            <span>角色权限对照表</span>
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
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-40 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-5 flex items-center justify-between gap-3">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            {breadcrumb.parentClick ? (
              <button
                onClick={breadcrumb.parentClick}
                className="text-slate-500 hover:text-gov-700 font-medium whitespace-nowrap"
              >
                {breadcrumb.parent}
              </button>
            ) : (
              <span className="text-slate-900 font-bold whitespace-nowrap text-sm">
                {breadcrumb.parent}
              </span>
            )}
            {breadcrumb.child && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-800 font-semibold truncate">{breadcrumb.child}</span>
              </>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Self-Explanatory Role Switcher Dropdown */}
            <div className="relative" ref={roleMenuRef}>
              <button
                onClick={() => {
                  setShowRoleMenu((v) => !v);
                  setShowAiPanel(false);
                  setShowNotifMenu(false);
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gov-200 bg-blue-50/70 hover:bg-blue-100/70 text-xs transition-colors"
              >
                <span className="text-slate-500 font-medium">演示身份：</span>
                <span className="font-bold text-gov-800">{currentRoleOption.title}</span>
                <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-white text-gov-700 font-medium border border-gov-200/70">
                  {currentRoleOption.tag}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-gov-700" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-[360px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                    <div className="text-xs font-bold text-slate-900">
                      切换模拟登录身份
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      同一套系统，切换身份后左侧菜单与数据权限自动变化
                    </div>
                  </div>
                  <div className="p-2 space-y-1">
                    {ROLE_SWITCH_OPTIONS.map((opt) => {
                      const active = role === opt.key;
                      return (
                        <button
                          key={opt.key}
                          onClick={() => {
                            setRole(opt.key);
                            setShowRoleMenu(false);
                            setShowNotifMenu(false);
                          }}
                          className={`w-full text-left p-3 rounded-xl border transition-all ${
                            active
                              ? 'bg-blue-50/80 border-gov-400 ring-1 ring-gov-500/20'
                              : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                  active
                                    ? 'bg-gov-600 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {opt.tag}
                              </span>
                            </div>
                            {active && <Check className="w-4 h-4 text-gov-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                            {opt.summary}
                          </p>
                          <div className="text-[10px] text-gov-700 font-medium mt-1">
                            {opt.visibleSections}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Mini-Program Preview */}
            <button
              onClick={() => {
                setShowMobilePreview(true);
                setShowRoleMenu(false);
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
                  setShowRoleMenu(false);
                  setShowNotifMenu(false);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI ({enabledAgentCount}/{ALL_AI_AGENTS.length})
              </button>

              {showAiPanel && (
                <div className="absolute right-0 mt-2 w-[400px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">AI 智能体开关</div>
                      <div className="text-[11px] text-slate-500">按需开关，控制 Token 成本</div>
                    </div>
                    <button
                      onClick={() => setShowAiPanel(false)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">快捷：</span>
                    <button
                      onClick={() => setAllAgents(true)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                    >
                      全开
                    </button>
                    <button
                      onClick={applyP0OnlyPreset}
                      className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
                    >
                      仅 P0
                    </button>
                    <button
                      onClick={() => setAllAgents(false)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      全关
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
                  setShowRoleMenu(false);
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
                <h3 className="text-base font-bold text-slate-900">平台演示指引（一图看懂权限与功能）</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  统一平台按角色控菜单 · 企业研判前置直达 · 单子任务保密流转 · PC+小程序联动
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
                <div className="font-bold text-slate-900">1. 统一平台 · 左侧三节菜单按角色控制可见范围</div>
                <p className="text-slate-600 mt-1">
                  点击右上角「演示身份」下拉菜单可切换角色：区领导隐藏「二、外部线索」；协同职能局隐藏前两节，仅看「我的协办子任务」。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">2. 「企业研判」独立主菜单 + 项目详情一键直达</div>
                <p className="text-slate-600 mt-1">
                  左侧直接点「企业研判」，可选库内项目、外部线索，或输入任意企业名称一键生成「一页纸研判报告」；项目管理详情与审核页也可直接点「AI 企业研判」。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">3. 6 阶段全周期推进 + 跨部门保密子任务</div>
                <p className="text-slate-600 mt-1">
                  支持甘特/6阶段泳道切换与开会一键出正式表；问题督办支持拆分派发脱敏子任务给职能局，不开放全流程权限。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">4. 微信小程序「1 + 小1」实时联动</div>
                <p className="text-slate-600 mt-1">
                  点击右上角「小程序端」或手机访问 #/mobile，支持进展速览、AI 研判摘要、子任务催办与外勤拍图。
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
