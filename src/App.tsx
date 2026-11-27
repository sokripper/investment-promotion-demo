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
  Radar,
  RotateCcw,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { ALL_AI_AGENTS, DemoProvider, useDemo } from './context/DemoContext';
import { ROLE_PROFILES } from './data/mockData';
import { NavKey, UserRole } from './types';
import { getIssueDeadlineInfo, getVisibleIssues } from './utils/helpers';
import { DashboardPage } from './pages/DashboardPage';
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
}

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

  const issueStats = useMemo(() => {
    const visible = getVisibleIssues(issues, role, profile.department);
    const overdue = visible.filter(
      (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
    ).length;
    if (role === 'admin') {
      return {
        count: visible.filter((i) => i.status === '待分派').length + overdue,
        hasOverdue: overdue > 0,
      };
    }
    if (role === 'investment') {
      return {
        count: visible.filter((i) => i.status === '待提交人确认').length,
        hasOverdue: false,
      };
    }
    return {
      count: visible.filter((i) => i.status === '办理中').length,
      hasOverdue: overdue > 0,
    };
  }, [issues, role, profile.department]);

  const pendingLeadsCount = useMemo(() => {
    if (role === 'admin') return leads.filter((l) => l.status === '待推送').length;
    if (role === 'investment')
      return leads.filter(
        (l) => l.assignedDepartment === profile.department && l.status === '已推送待跟进'
      ).length;
    return 0;
  }, [leads, role, profile.department]);

  const primaryNavItems: PrimaryNavItem[] = [
    {
      key: 'dashboard',
      label: '工作台',
      icon: LayoutDashboard,
      matchKeys: ['dashboard'],
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
    },
    {
      key: 'leads',
      label: '线索推送',
      icon: Radar,
      matchKeys: ['leads', 'enterprise_profile'],
      badge: pendingLeadsCount,
      allowedRoles: ['admin', 'investment'],
    },
    {
      key: 'project_management',
      label: '项目管理',
      icon: FolderKanban,
      matchKeys: ['project_management', 'project_report'],
      badge: projectActionCount,
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
    },
    {
      key: 'issue_supervision',
      label: '问题督办',
      icon: ShieldAlert,
      matchKeys: ['issue_supervision'],
      badge: issueStats.count,
      hasOverdue: issueStats.hasOverdue,
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
    },
    {
      key: 'data_atlas',
      label: '数据图谱',
      icon: BarChart3,
      matchKeys: ['data_atlas'],
      allowedRoles: ['leader', 'admin', 'investment', 'collaborator'],
    },
  ];

  // Origin-aware Breadcrumb
  const breadcrumb = useMemo(() => {
    switch (activeNav) {
      case 'dashboard':
        return { parent: '工作台' };
      case 'leads':
        return { parent: '线索推送' };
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
        return { parent: '问题督办' };
      case 'data_atlas':
        return { parent: '数据图谱' };
      case 'permissions':
        return { parent: '权限说明' };
      default:
        return { parent: '工作台' };
    }
  }, [activeNav, returnOrigin.label, goBackFromSecondary]);

  const renderPage = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardPage />;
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
    { key: 'admin', short: '投促中心', sub: '管理员' },
    { key: 'investment', short: '招商部门', sub: '填报人' },
    { key: 'collaborator', short: '协同单位', sub: '自规局' },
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
      <aside className="w-52 shrink-0 bg-gov-900 text-slate-200 flex flex-col border-r border-gov-800 sticky top-0 h-screen">
        <div className="h-14 px-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gov-600 flex items-center justify-center shrink-0">
            <Building className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-wide truncate">智招通</div>
            <div className="text-[10px] text-blue-300/80 truncate">一体化招商平台</div>
          </div>
        </div>

        {/* 5 Primary Navigation Items Grouped by Two Core Platforms */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-4">
          {[
            { title: '', keys: ['dashboard'] as NavKey[] },
            { title: '信息推送平台', keys: ['leads'] as NavKey[] },
            {
              title: '全流程管理平台',
              keys: ['project_management', 'issue_supervision', 'data_atlas'] as NavKey[],
            },
          ].map((group, gIdx) => {
            const items = primaryNavItems.filter(
              (item) => group.keys.includes(item.key) && item.allowedRoles.includes(role)
            );
            if (items.length === 0) return null;
            return (
              <div
                key={gIdx}
                className={gIdx > 0 ? 'pt-3 border-t border-white/10 space-y-1' : 'space-y-1'}
              >
                {group.title && (
                  <div className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-blue-300/65 uppercase">
                    {group.title}
                  </div>
                )}
                {items.map((item) => {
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
            <span>权限分级说明</span>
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
            {/* Role Switcher */}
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
                    className={`px-2.5 py-1 rounded-md text-xs whitespace-nowrap shrink-0 transition-all flex items-center gap-1 ${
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

            {/* WeChat Mini-Program ("1 + 小1") Preview Button */}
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

            {/* AI Agent Feature Switcher Popover */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowAiPanel((v) => !v);
                  setShowNotifMenu(false);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI 开关 ({enabledAgentCount}/{ALL_AI_AGENTS.length})
              </button>

              {showAiPanel && (
                <div className="absolute right-0 mt-2 w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">智能体模块自由开关</div>
                      <div className="text-[11px] text-slate-500">可随时勾选体验或关闭砍掉任意能力</div>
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
                      仅保留 4 个 P0
                    </button>
                    <button
                      onClick={() => setAllAgents(false)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      全部关闭
                    </button>
                  </div>

                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {ALL_AI_AGENTS.map((agent) => {
                      const on = enabledAgents[agent.key];
                      return (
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
                              <span className="text-[11px] text-slate-400">· {agent.location}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{agent.desc}</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleAgent(agent.key)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-500" />
              指引
            </button>

            <button
              onClick={resetDemoData}
              title="恢复所有演示数据到初始状态"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 whitespace-nowrap"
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
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-xs font-semibold ${
                                n.level === 'danger' ? 'text-rose-700' : 'text-slate-900'
                              }`}
                            >
                              {n.title}
                            </span>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-gov-600 shrink-0 mt-1" />}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{n.content}</p>
                          <div className="text-[11px] text-gov-600 mt-1.5">{n.time} · 直达此事项 →</div>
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

      {/* Mobile Mini-Program Modal Preview */}
      {showMobilePreview && (
        <MobileMiniProgram onClose={() => setShowMobilePreview(false)} />
      )}

      {/* Presentation Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">产品演示 5 步黄金闭环脚本（含智能体亮点）</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  右上角「AI 开关」可随时开启/关闭任意智能体模块，实时对比效果
                </p>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">1. 线索雷达 → AI 一页纸研判报告 → 智能分发（管理员）</div>
                <p className="text-slate-600 mt-1">
                  在「线索推送」点进企业画像，点击<strong>AI 生成一页纸研判报告</strong>演示流式输出；返回对“智行具身机器人”点推送，展示 AI 自动推荐对口招商局与负责人。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">2. 企查查输入即联想 + AI 纪要填表 + 智能选址（切「招商部门」）</div>
                <p className="text-slate-600 mt-1">
                  进入「上报在谈项目」，在企业名称框输入关键字即刻弹出企查查联想自动回填锁定；或点右上角<strong>AI 识别纪要自动填表</strong>，并在选址区一键选用 AI 高匹配地块。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">3. AI 入库合规预检 + 起草退回意见（管理员）</div>
                <p className="text-slate-600 mt-1">
                  在工作台待办点「审核此项」直达待审项目，查看<strong>AI 亩均投资强度/完整性/查重三项预检</strong>；点退回修改时可一键起草规范退回理由。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">4. 问题智能分派 → 逐级催办话术 → AI 闭环核验（三角色联动）</div>
                <p className="text-slate-600 mt-1">
                  管理员体验 AI 推荐责任单位与三级催办话术；切「协同单位」在线反馈；切「招商部门」查看<strong>AI 闭环核验建议</strong>并确认归档。
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">5. AI 智能问数与招商周报生成 + 分权限台账导出</div>
                <p className="text-slate-600 mt-1">
                  在「数据图谱」点击快捷指令流式生成本周招商专报或盘点赛道卡点，并演示全区 vs 本单位分权限导出。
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
