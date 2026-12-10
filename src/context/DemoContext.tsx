import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEMO_TODAY,
  INITIAL_INTERNAL_LEADS,
  INITIAL_ISSUES,
  INITIAL_LEADS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  ROLE_PROFILES,
} from '../data/mockData';
import {
  AiAgentKey,
  FocusIntent,
  InternalLeadItem,
  IssueSubTask,
  LeadEnterprise,
  LeadFollowUp,
  LeadsTab,
  NavKey,
  NotificationItem,
  PlatformMode,
  ProjectIssue,
  ProjectListPresetFilter,
  ProjectMgmtTab,
  ProjectRecord,
  ProjectStage,
  ReturnOrigin,
  RoleProfile,
  SitePhoto,
  TimelineEntry,
  UserRole,
} from '../types';
import { getNowTimestamp } from '../utils/helpers';

const STORAGE_KEY = 'zhizhaotong_demo_state_v4';
const AI_PREFS_KEY = 'zhizhaotong_ai_agents_v3';

export const ALL_AI_AGENTS: {
  key: AiAgentKey;
  name: string;
  location: string;
  tier: 'P0' | 'P1' | 'P2';
  desc: string;
}[] = [
  {
    key: 'audit_precheck',
    name: '审核预检与驳回起草',
    location: '项目管理 · 待审核',
    tier: 'P0',
    desc: '自动核验亩均投资强度、水电气完整性与重复入库，一键起草驳回意见',
  },
  {
    key: 'issue_dispatch',
    name: '问题智能分派·催办·核验',
    location: '问题督办',
    tier: 'P0',
    desc: '智能推荐责任单位与时限、生成逐级催办话术、辅助核验回复是否闭环',
  },
  {
    key: 'research_report',
    name: '招商一页纸研判报告',
    location: '企业深度画像',
    tier: 'P0',
    desc: '流式生成投资动机、补链契合度、政策匹配包与首轮洽谈切入点报告',
  },
  {
    key: 'data_copilot',
    name: '智能问数与周报生成',
    location: '数据图谱',
    tier: 'P0',
    desc: '基于实时库内数据回答自然语言提问，自动生成全区招商工作专报',
  },
  {
    key: 'smart_fill',
    name: '文档/纪要智能填报',
    location: '在谈项目上报',
    tier: 'P1',
    desc: '解析洽谈纪要或可研报告，自动抽取企业、投资、用地与配套信息填表',
  },
  {
    key: 'site_recommend',
    name: '智能选址地块推荐',
    location: '在谈项目上报',
    tier: 'P1',
    desc: '按产业属性、用地面积与电力需求匹配园区地块并一键落位',
  },
  {
    key: 'lead_radar',
    name: '线索简报与分发推荐',
    location: '线索推送',
    tier: 'P2',
    desc: '提炼高价值扩产信号简报，推送时自动推荐对口招商部门与专员',
  },
  {
    key: 'stagnation_alert',
    name: '项目停滞自动预警',
    location: '项目管理 · 项目库',
    tier: 'P2',
    desc: '自动识别超过 25 天未更新进展的时间轴项目并给出跟进提示',
  },
];

const DEFAULT_AI_AGENTS: Record<AiAgentKey, boolean> = {
  audit_precheck: true,
  issue_dispatch: true,
  research_report: true,
  data_copilot: true,
  smart_fill: true,
  site_recommend: true,
  lead_radar: true,
  stagnation_alert: true,
};

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'warning';
}

interface DemoContextValue {
  role: UserRole;
  profile: RoleProfile;
  setRole: (role: UserRole) => void;
  platformMode: PlatformMode;
  setPlatformMode: (mode: PlatformMode) => void;
  activeNav: NavKey;
  setActiveNav: (nav: NavKey) => void;
  leadsTab: LeadsTab;
  setLeadsTab: (tab: LeadsTab) => void;
  projectMgmtTab: ProjectMgmtTab;
  setProjectMgmtTab: (tab: ProjectMgmtTab) => void;
  navigateToProjects: (tab?: ProjectMgmtTab) => void;
  navigateToLeads: (tab?: LeadsTab) => void;
  projectListPresetFilter: ProjectListPresetFilter | null;
  openProjectListWithFilter: (filter: ProjectListPresetFilter) => void;
  clearProjectListPresetFilter: () => void;
  // 来源记忆与精准对象级跳转
  returnOrigin: ReturnOrigin;
  openEnterpriseProfile: (leadId: string) => void;
  openProjectResearch: (projectId: string) => void;
  openProjectReport: (opts?: { fromLeadId?: string; rejectedProjectId?: string }) => void;
  goBackFromSecondary: () => void;
  openProjectDetail: (projectId: string) => void;
  openAuditProject: (projectId: string) => void;
  openIssueAction: (
    issueId: string,
    mode: 'assign' | 'urge' | 'confirm' | 'feedback' | 'detail'
  ) => void;
  openNotificationTarget: (noti: NotificationItem) => void;
  focusIntent: FocusIntent | null;
  clearFocusIntent: () => void;
  // 选中实体状态
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  selectedIssueId: string | null;
  setSelectedIssueId: (id: string | null) => void;
  draftFromLeadId: string | null;
  setDraftFromLeadId: (id: string | null) => void;
  editingRejectedProjectId: string | null;
  setEditingRejectedProjectId: (id: string | null) => void;
  // AI 智能体开关
  enabledAgents: Record<AiAgentKey, boolean>;
  isAgentEnabled: (key: AiAgentKey) => boolean;
  toggleAgent: (key: AiAgentKey) => void;
  setAllAgents: (enabled: boolean) => void;
  // 核心数据
  leads: LeadEnterprise[];
  internalLeads: InternalLeadItem[];
  projects: ProjectRecord[];
  issues: ProjectIssue[];
  notifications: NotificationItem[];
  toasts: ToastMessage[];
  showToast: (text: string, type?: 'success' | 'info' | 'warning') => void;
  // 业务操作：内部线索与分配
  submitInternalLead: (
    item: Omit<InternalLeadItem, 'id' | 'code' | 'submittedAt' | 'status'>
  ) => void;
  assignInternalLead: (
    leadId: string,
    department: string,
    owner: string,
    decisionNote: string,
    convertNow?: boolean
  ) => void;
  // 业务操作：信息推送平台
  pushLeadToDept: (leadId: string, department: string, owner: string) => void;
  addLeadFollowUp: (leadId: string, content: string, result: LeadFollowUp['result']) => void;
  startConvertLeadToProject: (leadId: string) => void;
  // 业务操作：全流程管理平台 - 上报与审核
  submitNewProject: (
    data: Omit<ProjectRecord, 'id' | 'code' | 'auditStatus' | 'submittedAt' | 'timeline'> & {
      editingProjectId?: string;
    }
  ) => void;
  approveProject: (projectId: string) => void;
  rejectProject: (projectId: string, reason: string) => void;
  // 业务操作：进展更新
  addProjectTimeline: (
    projectId: string,
    entry: Omit<TimelineEntry, 'id' | 'operator'>,
    newListStatus?: ProjectRecord['listStatus']
  ) => void;
  addProjectSitePhoto: (projectId: string, photo: SitePhoto, newAddress?: string, newCoords?: { lng: number; lat: number }) => void;
  // 业务操作：问题协同与督办
  createIssue: (input: {
    projectId: string;
    title: string;
    category: ProjectIssue['category'];
    description: string;
    evidenceFiles: string[];
    assignedDept?: string;
    deadline?: string;
  }) => void;
  assignIssue: (issueId: string, assignedDept: string, deadline: string) => void;
  transferIssue: (issueId: string, targetDept: string, reason: string, deadline?: string) => void;
  dispatchSubTask: (
    issueId: string,
    input: {
      targetDept: string;
      title: string;
      requirement: string;
      deadline: string;
      technicalContext?: string;
    }
  ) => void;
  urgeSubTask: (issueId: string, subTaskId: string, customMsg?: string) => void;
  replySubTask: (
    issueId: string,
    subTaskId: string,
    replyContent: string,
    attachmentName?: string
  ) => void;
  confirmSubTask: (issueId: string, subTaskId: string) => void;
  submitCollaboratorFeedback: (issueId: string, feedback: string, attachmentName?: string) => void;
  confirmIssueAction: (
    issueId: string,
    action: 'resolve' | 'followup' | 'escalate',
    note: string
  ) => void;
  urgeIssue: (issueId: string, customMsg?: string) => void;
  // 通知与重置
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

interface PersistedState {
  leads: LeadEnterprise[];
  internalLeads?: InternalLeadItem[];
  projects: ProjectRecord[];
  issues: ProjectIssue[];
  notifications: NotificationItem[];
}

function loadInitialState(): PersistedState & { internalLeads: InternalLeadItem[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.leads && parsed.projects && parsed.issues && parsed.notifications) {
        return {
          ...parsed,
          internalLeads: parsed.internalLeads || INITIAL_INTERNAL_LEADS,
        };
      }
    }
  } catch {
    // ignore storage error
  }
  return {
    leads: INITIAL_LEADS,
    internalLeads: INITIAL_INTERNAL_LEADS,
    projects: INITIAL_PROJECTS,
    issues: INITIAL_ISSUES,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

function loadAiPrefs(): Record<AiAgentKey, boolean> {
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    if (raw) {
      return { ...DEFAULT_AI_AGENTS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_AI_AGENTS;
}

const NAV_LABELS: Record<NavKey, string> = {
  dashboard: '工作台',
  internal_leads: '主体考核',
  leads: '外部线索池',
  enterprise_profile: '企业研判',
  project_management: '项目管理',
  project_report: '项目上报',
  issue_supervision: '问题督办',
  data_atlas: '数据图谱',
  permissions: '权限配置',
};

export const DemoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = loadInitialState();
  const [role, setRoleState] = useState<UserRole>('admin');
  const [platformMode, setPlatformModeState] = useState<PlatformMode>('project');
  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [leadsTab, setLeadsTab] = useState<LeadsTab>('pool');
  const [projectMgmtTab, setProjectMgmtTab] = useState<ProjectMgmtTab>('library');
  const [projectListPresetFilter, setProjectListPresetFilter] =
    useState<ProjectListPresetFilter | null>(null);
  const [returnOrigin, setReturnOrigin] = useState<ReturnOrigin>({
    nav: 'dashboard',
    label: '工作台',
  });
  const [focusIntent, setFocusIntent] = useState<FocusIntent | null>(null);

  const [leads, setLeads] = useState<LeadEnterprise[]>(initial.leads);
  const [internalLeads, setInternalLeads] = useState<InternalLeadItem[]>(initial.internalLeads);
  const [projects, setProjects] = useState<ProjectRecord[]>(initial.projects);
  const [issues, setIssues] = useState<ProjectIssue[]>(initial.issues);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initial.notifications);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initial.leads[0]?.id ?? null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [draftFromLeadId, setDraftFromLeadId] = useState<string | null>(null);
  const [editingRejectedProjectId, setEditingRejectedProjectId] = useState<string | null>(null);
  const [enabledAgents, setEnabledAgents] = useState<Record<AiAgentKey, boolean>>(loadAiPrefs);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const profile = ROLE_PROFILES[role];

  useEffect(() => {
    try {
      const state: PersistedState = { leads, internalLeads, projects, issues, notifications };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [leads, internalLeads, projects, issues, notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(AI_PREFS_KEY, JSON.stringify(enabledAgents));
    } catch {
      // ignore
    }
  }, [enabledAgents]);

  const showToast = (text: string, type: 'success' | 'info' | 'warning' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  const pushNotification = (item: Omit<NotificationItem, 'id' | 'time' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...item,
        id: `noti-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: '刚刚',
        read: false,
      },
      ...prev,
    ]);
  };

  const captureCurrentOrigin = (): ReturnOrigin => {
    if (activeNav === 'enterprise_profile' || activeNav === 'project_report') {
      return returnOrigin;
    }
    return {
      nav: activeNav,
      label: NAV_LABELS[activeNav] || '上一页',
      leadsTab,
      projectTab: projectMgmtTab,
    };
  };

  const setPlatformMode = (mode: PlatformMode) => {
    if ((role === 'leader' || role === 'collaborator') && mode === 'leads') {
      showToast('当前角色已隔离外部大数据线索平台', 'info');
      return;
    }
    setPlatformModeState(mode);
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setFocusIntent(null);
    if (mode === 'leads') {
      setLeadsTab('pool');
      setActiveNav('leads');
    } else {
      setActiveNav(role === 'collaborator' ? 'issue_supervision' : 'dashboard');
    }
  };

  const navigateToProjects = (tab: ProjectMgmtTab = 'library') => {
    setPlatformModeState('project');
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setFocusIntent(null);
    setProjectListPresetFilter(null);
    setProjectMgmtTab(tab);
    setActiveNav('project_management');
  };

  const openProjectListWithFilter = (filter: ProjectListPresetFilter) => {
    setPlatformModeState('project');
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setFocusIntent(null);
    setProjectMgmtTab('library');
    setProjectListPresetFilter(filter);
    setActiveNav('project_management');
  };

  const clearProjectListPresetFilter = () => {
    setProjectListPresetFilter(null);
  };

  const navigateToLeads = (tab: LeadsTab = 'pool') => {
    if (role === 'leader' || role === 'collaborator') return;
    setPlatformModeState('leads');
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setFocusIntent(null);
    setLeadsTab(tab);
    setActiveNav('leads');
  };

  const openEnterpriseProfile = (leadId: string) => {
    setReturnOrigin(captureCurrentOrigin());
    setSelectedLeadId(leadId);
    setActiveNav('enterprise_profile');
  };

  const openProjectResearch = (projectId: string) => {
    setReturnOrigin(captureCurrentOrigin());
    setSelectedLeadId(`proj:${projectId}`);
    setActiveNav('enterprise_profile');
  };

  const openProjectReport = (opts?: { fromLeadId?: string; rejectedProjectId?: string }) => {
    setReturnOrigin(captureCurrentOrigin());
    setDraftFromLeadId(opts?.fromLeadId ?? null);
    setEditingRejectedProjectId(opts?.rejectedProjectId ?? null);
    setSelectedProjectId(null);
    setActiveNav('project_report');
  };

  const goBackFromSecondary = () => {
    setDraftFromLeadId(null);
    setEditingRejectedProjectId(null);
    if (returnOrigin.nav === 'leads' && returnOrigin.leadsTab) {
      setLeadsTab(returnOrigin.leadsTab);
    }
    if (returnOrigin.nav === 'project_management' && returnOrigin.projectTab) {
      setProjectMgmtTab(returnOrigin.projectTab);
    }
    setActiveNav(returnOrigin.nav);
  };

  const openProjectDetail = (projectId: string) => {
    setSelectedIssueId(null);
    setFocusIntent(null);
    setProjectMgmtTab('library');
    setSelectedProjectId(projectId);
    setActiveNav('project_management');
  };

  const openAuditProject = (projectId: string) => {
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setProjectMgmtTab('pending_audit');
    setFocusIntent({ type: 'audit_project', projectId });
    setActiveNav('project_management');
  };

  const openIssueAction = (
    issueId: string,
    mode: 'assign' | 'urge' | 'confirm' | 'feedback' | 'detail'
  ) => {
    setSelectedProjectId(null);
    setActiveNav('issue_supervision');
    if (mode === 'detail') {
      setFocusIntent({ type: 'open_issue', issueId });
      setSelectedIssueId(issueId);
    } else if (mode === 'assign') {
      setSelectedIssueId(null);
      setFocusIntent({ type: 'assign_issue', issueId });
    } else if (mode === 'urge') {
      setSelectedIssueId(null);
      setFocusIntent({ type: 'urge_issue', issueId });
    } else if (mode === 'confirm') {
      setSelectedIssueId(null);
      setFocusIntent({ type: 'confirm_issue', issueId });
    } else if (mode === 'feedback') {
      setSelectedIssueId(null);
      setFocusIntent({ type: 'feedback_issue', issueId });
    }
  };

  const openNotificationTarget = (noti: NotificationItem) => {
    markNotificationRead(noti.id);
    const rid = noti.relatedId;

    if (noti.navTarget === 'issue_supervision' && rid) {
      const iss = issues.find((i) => i.id === rid);
      if (iss) {
        if (role === 'admin' && iss.status === '待分派') {
          openIssueAction(iss.id, 'assign');
          return;
        }
        if (role === 'collaborator' && iss.status === '办理中') {
          openIssueAction(iss.id, 'feedback');
          return;
        }
        if (iss.status === '待提交人确认' && (role === 'investment' || role === 'admin')) {
          openIssueAction(iss.id, 'confirm');
          return;
        }
        openIssueAction(iss.id, 'detail');
        return;
      }
    }

    if (noti.navTarget === 'project_management') {
      const proj = rid ? projects.find((p) => p.id === rid) : undefined;
      if (proj) {
        if (proj.auditStatus === '待审核') {
          openAuditProject(proj.id);
          return;
        }
        if (proj.auditStatus === '已驳回') {
          openProjectReport({ rejectedProjectId: proj.id });
          return;
        }
        openProjectDetail(proj.id);
        return;
      }
      if (rid === 'pending_audit' || rid === 'rejected' || rid === 'library') {
        navigateToProjects(rid);
        return;
      }
    }

    if (noti.navTarget === 'leads') {
      setLeadsTab('pool');
      if (rid) {
        setFocusIntent({ type: 'highlight_lead', leadId: rid });
      }
      setActiveNav('leads');
      return;
    }

    setActiveNav(noti.navTarget);
  };

  const clearFocusIntent = () => setFocusIntent(null);

  const setRole = (nextRole: UserRole) => {
    setRoleState(nextRole);
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setDraftFromLeadId(null);
    setEditingRejectedProjectId(null);
    setFocusIntent(null);

    if (nextRole === 'collaborator') {
      // 协同单位仅可见派发给本单位的协办子任务单，彻底屏蔽全流程页面
      setPlatformModeState('project');
      setActiveNav('issue_supervision');
      setProjectMgmtTab('library');
      return;
    }
    if (nextRole === 'leader') {
      // 区领导可看主流程与企业研判，仅隐藏外部线索池与项目填报
      setPlatformModeState('project');
      if (['leads', 'project_report'].includes(activeNav)) {
        setActiveNav('dashboard');
      }
      setProjectMgmtTab('library');
      return;
    }
    if (activeNav === 'project_report') {
      setActiveNav('dashboard');
    }
  };

  const isAgentEnabled = (key: AiAgentKey) => Boolean(enabledAgents[key]);

  const toggleAgent = (key: AiAgentKey) => {
    setEnabledAgents((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllAgents = (enabled: boolean) => {
    const next = {} as Record<AiAgentKey, boolean>;
    ALL_AI_AGENTS.forEach((a) => {
      next[a.key] = enabled;
    });
    setEnabledAgents(next);
  };

  const pushLeadToDept = (leadId: string, department: string, owner: string) => {
    const target = leads.find((l) => l.id === leadId);
    if (!target) return;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status: '已推送待跟进',
              assignedDepartment: department,
              assignedOwner: owner,
              pushedAt: getNowTimestamp(),
            }
          : l
      )
    );
    pushNotification({
      targetRole: 'investment',
      targetDept: department,
      title: `新推送潜在投资企业：${target.companyName}`,
      content: `管理员将「${target.companyName}」（拟投资${target.estimatedInvestment}亿元，匹配度${target.matchScore}分）推送至${department}，请及时跟进。`,
      navTarget: 'leads',
      relatedId: leadId,
      level: 'info',
    });
    showToast(`已推送至 ${department}（${owner}）`);
  };

  const addLeadFollowUp = (leadId: string, content: string, result: LeadFollowUp['result']) => {
    const entry: LeadFollowUp = {
      id: `fu-${Date.now()}`,
      date: DEMO_TODAY,
      operator: profile.name,
      content,
      result,
    };
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status: result === '暂缓' ? '暂缓跟进' : '跟进中',
              followUps: [entry, ...l.followUps],
            }
          : l
      )
    );
    showToast('已记录跟进进展');
  };

  const startConvertLeadToProject = (leadId: string) => {
    openProjectReport({ fromLeadId: leadId });
  };

  const submitNewProject: DemoContextValue['submitNewProject'] = (data) => {
    const { editingProjectId, ...payload } = data;
    if (editingProjectId) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingProjectId
            ? {
                ...p,
                ...payload,
                auditStatus: '待审核',
                rejectReason: undefined,
                submittedAt: DEMO_TODAY,
                timeline: [
                  ...p.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    date: DEMO_TODAY,
                    stage: payload.stage,
                    title: '按驳回理由修改并重新提交审核',
                    description: `${profile.name}完成资料修订，重新提交招商管理部门审核。`,
                    operator: profile.name,
                    attachments: [],
                  },
                ],
              }
            : p
        )
      );
      pushNotification({
        targetRole: 'admin',
        title: `驳回项目已修改重提：${payload.projectName}`,
        content: `${payload.department}（${payload.owner}）已按驳回理由完善资料并重新提交，请复核入库。`,
        navTarget: 'project_management',
        relatedId: editingProjectId,
        level: 'info',
      });
      setEditingRejectedProjectId(null);
      setProjectMgmtTab('pending_audit');
      setActiveNav('project_management');
      showToast('已修改并重新提交审核');
      return;
    }

    const newId = `proj-${Date.now()}`;
    const nextCode = `ZS-2026-${String(projects.length + 1).padStart(3, '0')}`;
    const newProject: ProjectRecord = {
      ...payload,
      id: newId,
      code: nextCode,
      auditStatus: '待审核',
      submittedAt: DEMO_TODAY,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: DEMO_TODAY,
          stage: payload.stage,
          title: payload.fromLeadId ? '由线索转化并提交审核' : '填报在谈项目并提交审核',
          description: `${payload.department}（${payload.owner}）完成企业、项目及选址信息填报，进入待审核状态。`,
          operator: profile.name,
          attachments: payload.sitePhotos.map((ph) => ({
            name: ph.name,
            type: 'photo' as const,
            size: '1.8MB',
          })),
        },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);

    if (payload.fromLeadId) {
      setLeads((prev) =>
        prev.map((l) =>
          l.id === payload.fromLeadId
            ? { ...l, status: '已转在谈项目', convertedProjectId: newId }
            : l
        )
      );
      setDraftFromLeadId(null);
    }

    if (payload.initialIssueNote && payload.initialIssueNote.trim()) {
      const issueId = `iss-${Date.now()}`;
      const newIssue: ProjectIssue = {
        id: issueId,
        code: `DB-2026-${String(issues.length + 18).padStart(3, '0')}`,
        projectId: newId,
        projectName: payload.projectName,
        projectDepartment: payload.department,
        title: payload.initialIssueNote.slice(0, 28) + (payload.initialIssueNote.length > 28 ? '...' : ''),
        category: '规划审批',
        description: `${payload.initialIssueNote}${payload.initialCoordDept ? `（建议协调部门：${payload.initialCoordDept}）` : ''}`,
        evidenceFiles: payload.sitePhotos.map((s) => s.name),
        reporter: payload.owner,
        reporterDept: payload.department,
        reportedAt: getNowTimestamp(),
        status: '待分派',
        urgeCount: 0,
        logs: [
          {
            id: `il-${Date.now()}`,
            time: getNowTimestamp(),
            actor: payload.owner,
            roleLabel: '招商部门·提交人',
            action: '随项目上报登记初始卡点',
            content: payload.initialIssueNote,
          },
        ],
      };
      setIssues((prev) => [newIssue, ...prev]);
    }

    pushNotification({
      targetRole: 'admin',
      title: `新在谈项目待审核：${payload.projectName}`,
      content: `${payload.department}（${payload.owner}）提交了拟投资${payload.investmentAmount}亿元的新项目，请及时审核入库。`,
      navTarget: 'project_management',
      relatedId: newId,
      level: 'info',
    });

    setProjectMgmtTab('pending_audit');
    setActiveNav('project_management');
    showToast('在谈项目已提交待审核');
  };

  const approveProject = (projectId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              auditStatus: '已入库',
              auditedAt: DEMO_TODAY,
              auditor: profile.name,
              rejectReason: undefined,
              timeline: [
                ...p.timeline,
                {
                  id: `tl-${Date.now()}`,
                  date: DEMO_TODAY,
                  stage: p.stage,
                  title: '管理员审核通过，正式入库',
                  description: `${profile.name}审核通过，项目正式进入全区招商项目库。`,
                  operator: profile.name,
                  attachments: [],
                },
              ],
            }
          : p
      )
    );
    pushNotification({
      targetRole: 'investment',
      targetDept: proj.department,
      title: `审核通过已入库：${proj.projectName}`,
      content: `管理员${profile.name}已审核通过您的上报项目，现可在项目库中持续追加推进时间轴。`,
      navTarget: 'project_management',
      relatedId: projectId,
      level: 'success',
    });
    showToast(`「${proj.projectName}」已审核入库`);
  };

  const rejectProject = (projectId: string, reason: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              auditStatus: '已驳回',
              auditedAt: DEMO_TODAY,
              auditor: profile.name,
              rejectReason: reason,
              timeline: [
                ...p.timeline,
                {
                  id: `tl-${Date.now()}`,
                  date: DEMO_TODAY,
                  stage: p.stage,
                  title: '审核驳回，退回修改',
                  description: `驳回理由：${reason}`,
                  operator: profile.name,
                  attachments: [],
                },
              ],
            }
          : p
      )
    );
    pushNotification({
      targetRole: 'investment',
      targetDept: proj.department,
      title: `项目审核被驳回：${proj.projectName}`,
      content: `驳回理由：${reason}。请修改后重新提交审核。`,
      navTarget: 'project_management',
      relatedId: projectId,
      level: 'warning',
    });
    showToast('已退回填报人修改', 'warning');
  };

  const addProjectTimeline = (
    projectId: string,
    entry: Omit<TimelineEntry, 'id' | 'operator'>,
    newListStatus?: ProjectRecord['listStatus']
  ) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              stage: entry.stage as ProjectStage,
              listStatus: newListStatus ?? p.listStatus,
              timeline: [
                ...p.timeline,
                {
                  ...entry,
                  id: `tl-${Date.now()}`,
                  operator: profile.name,
                },
              ],
            }
          : p
      )
    );
    showToast('已更新项目时间轴');
  };

  const createIssue: DemoContextValue['createIssue'] = (input) => {
    const proj = projects.find((p) => p.id === input.projectId);
    if (!proj) return;
    const isDirectlyAssigned = role === 'admin' && input.assignedDept && input.deadline;
    const issueId = `iss-${Date.now()}`;
    const newIssue: ProjectIssue = {
      id: issueId,
      code: `DB-2026-${String(issues.length + 18).padStart(3, '0')}`,
      projectId: proj.id,
      projectName: proj.projectName,
      projectDepartment: proj.department,
      title: input.title,
      category: input.category,
      description: input.description,
      evidenceFiles: input.evidenceFiles,
      reporter: profile.name,
      reporterDept: profile.department,
      reportedAt: getNowTimestamp(),
      assignedDept: isDirectlyAssigned ? input.assignedDept : undefined,
      assignedAt: isDirectlyAssigned ? getNowTimestamp() : undefined,
      deadline: isDirectlyAssigned ? input.deadline : undefined,
      status: isDirectlyAssigned ? '办理中' : '待分派',
      urgeCount: 0,
      logs: [
        {
          id: `il-${Date.now()}`,
          time: getNowTimestamp(),
          actor: profile.name,
          roleLabel: role === 'admin' ? '招商管理部门·管理员' : '招商部门·提交人',
          action: '登记落地卡点',
          content: input.description,
          attachments: input.evidenceFiles,
        },
        ...(isDirectlyAssigned
          ? [
              {
                id: `il-${Date.now() + 1}`,
                time: getNowTimestamp(),
                actor: profile.name,
                roleLabel: '招商管理部门·管理员',
                action: '直接指派责任单位',
                content: `指派责任单位：${input.assignedDept}，办理时限：${input.deadline}。`,
              },
            ]
          : []),
      ],
    };

    setIssues((prev) => [newIssue, ...prev]);

    if (isDirectlyAssigned) {
      pushNotification({
        targetRole: 'collaborator',
        targetDept: input.assignedDept,
        title: `【新分派问题】${input.title}`,
        content: `关联项目「${proj.projectName}」，办理时限 ${input.deadline}，请及时在线反馈办理情况。`,
        navTarget: 'issue_supervision',
        relatedId: issueId,
        level: 'warning',
      });
      showToast(`已登记并分派至 ${input.assignedDept}`);
    } else {
      pushNotification({
        targetRole: 'admin',
        title: `新落地卡点待分派：${input.title}`,
        content: `${profile.department}（${profile.name}）上报了「${proj.projectName}」的落地问题，请指派责任单位和时限。`,
        navTarget: 'issue_supervision',
        relatedId: issueId,
        level: 'warning',
      });
      showToast('落地问题已提交待分派');
    }
  };

  const assignIssue = (issueId: string, assignedDept: string, deadline: string) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              assignedDept,
              assignedAt: getNowTimestamp(),
              deadline,
              status: '办理中',
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: profile.name,
                  roleLabel: '招商管理部门·管理员',
                  action: '分派责任单位与时限',
                  content: `指派责任单位：${assignedDept}，设定办理时限：${deadline}。系统已发送站内提醒。`,
                },
              ],
            }
          : i
      )
    );
    pushNotification({
      targetRole: 'collaborator',
      targetDept: assignedDept,
      title: `【新分派协同问题】${iss.title}`,
      content: `管理员王明远将「${iss.projectName}」相关问题分派至贵单位，办理时限：${deadline}。`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'warning',
    });
    showToast(`已分派至 ${assignedDept}`);
  };

  const submitCollaboratorFeedback = (issueId: string, feedback: string, attachmentName?: string) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;
    const attachments = attachmentName ? [attachmentName] : [];
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              status: '待提交人确认',
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: `${profile.name}（${profile.department}）`,
                  roleLabel: '协同单位·责任部门',
                  action: '在线反馈办理情况',
                  content: feedback,
                  attachments,
                },
              ],
            }
          : i
      )
    );
    pushNotification({
      targetRole: 'investment',
      targetDept: iss.projectDepartment,
      title: `【待确认解决】${iss.title}`,
      content: `${profile.department}已在线反馈办理进展，请核验并确认是否闭环。`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'success',
    });
    pushNotification({
      targetRole: 'admin',
      title: `责任单位已反馈：${iss.title}`,
      content: `${profile.department}提交了办理回复，当前等待提交人确认闭环。`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'info',
    });
    showToast('办理反馈已提交，待提交人确认');
  };

  const confirmIssueAction = (
    issueId: string,
    action: 'resolve' | 'followup' | 'escalate',
    note: string
  ) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;

    const statusMap = {
      resolve: '已闭环' as const,
      followup: '办理中' as const,
      escalate: '已升级协调' as const,
    };
    const actionLabelMap = {
      resolve: '确认已解决 · 闭环归档',
      followup: '未解决 · 继续追问责任单位',
      escalate: '未解决 · 升级提请领导协调/上会研究',
    };

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              status: statusMap[action],
              escalationNote: action === 'escalate' ? note : i.escalationNote,
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: profile.name,
                  roleLabel: role === 'admin' ? '招商管理部门·管理员' : '招商部门·提交人',
                  action: actionLabelMap[action],
                  content: note,
                },
              ],
            }
          : i
      )
    );

    if (action === 'followup' && iss.assignedDept) {
      pushNotification({
        targetRole: 'collaborator',
        targetDept: iss.assignedDept,
        title: `【继续追问】${iss.title}`,
        content: `提交人反馈尚未完全解决并继续追问：${note}，请补充办理情况。`,
        navTarget: 'issue_supervision',
        relatedId: issueId,
        level: 'warning',
      });
      showToast('已退回责任单位补充反馈', 'warning');
    } else if (action === 'escalate') {
      pushNotification({
        targetRole: 'admin',
        title: `【升级协调申请】${iss.title}`,
        content: `提交人申请提请区领导协调或上会研究：${note}`,
        navTarget: 'issue_supervision',
        relatedId: issueId,
        level: 'danger',
      });
      showToast('已升级提请领导协调', 'warning');
    } else {
      showToast('问题已确认闭环归档');
    }
  };

  const urgeIssue = (issueId: string, customMsg?: string) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;
    const nextCount = iss.urgeCount + 1;
    const msg = customMsg?.trim() || '项目落地节点紧迫，请加快办理进度并尽快在线反馈阶段性结果！';

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              urgeCount: nextCount,
              lastUrgedAt: getNowTimestamp(),
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: profile.name,
                  roleLabel: '招商管理部门·管理员',
                  action: `第 ${nextCount} 次催办`,
                  content: msg,
                },
              ],
            }
          : i
      )
    );

    if (iss.assignedDept) {
      pushNotification({
        targetRole: 'collaborator',
        targetDept: iss.assignedDept,
        title: `【管理员催办 · 第${nextCount}次】${iss.title}`,
        content: `${profile.name}发起催办：${msg}`,
        navTarget: 'issue_supervision',
        relatedId: issueId,
        level: 'danger',
      });
    }
    showToast(`已催办 ${iss.assignedDept || '经办单位'}（第 ${nextCount} 次）`, 'warning');
  };

  const transferIssue = (issueId: string, targetDept: string, reason: string, deadline?: string) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;
    const prevDept = iss.assignedDept || '未分派';
    const note = reason.trim() || `涉及跨职能部门职责，由「${prevDept}」流转至「${targetDept}」继续办理`;

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              assignedDept: targetDept,
              assignedAt: getNowTimestamp(),
              deadline: deadline || i.deadline || '2026-12-05',
              status: '办理中',
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: `${profile.name}（${profile.department}）`,
                  roleLabel: role === 'collaborator' ? '协同单位·跨部门转办' : '统筹督办·跨部门流转',
                  action: `跨部门流转：${prevDept} → ${targetDept}`,
                  content: note,
                },
              ],
            }
          : i
      )
    );
    pushNotification({
      targetRole: 'collaborator',
      targetDept,
      title: `【跨部门流转督办】${iss.title}`,
      content: `${profile.name}将此卡点由「${prevDept}」流转至贵单位办理：${note}`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'warning',
    });
    showToast(`已流转至「${targetDept}」并同步提醒`);
  };

  const addProjectSitePhoto = (
    projectId: string,
    photo: SitePhoto,
    newAddress?: string,
    newCoords?: { lng: number; lat: number }
  ) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              location: {
                ...p.location,
                address: newAddress || p.location.address,
                lng: newCoords?.lng ?? p.location.lng,
                lat: newCoords?.lat ?? p.location.lat,
              },
              sitePhotos: [photo, ...p.sitePhotos],
            }
          : p
      )
    );
    showToast('选址实景图与定位已同步至全区平台');
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) =>
      prev.map((n) => (n.targetRole === role ? { ...n, read: true } : n))
    );
  };

  const submitInternalLead = (
    item: Omit<InternalLeadItem, 'id' | 'code' | 'submittedAt' | 'status'>
  ) => {
    const newItem: InternalLeadItem = {
      ...item,
      id: `ilead-${Date.now()}`,
      code: `NB-2026-${String(internalLeads.length + 22).padStart(3, '0')}`,
      submittedAt: DEMO_TODAY,
      status: '待投促分配',
    };
    setInternalLeads((prev) => [newItem, ...prev]);
    pushNotification({
      targetRole: 'admin',
      title: `【内部线索提报】${item.sourceUnit} 提交新线索`,
      content: `${item.projectName}（拟投 ${item.estimatedInvestment} 亿元），等待区投促中心评估分配。`,
      navTarget: 'internal_leads',
      level: 'info',
    });
    showToast(`内部线索已提交至区投促中心待分配`);
  };

  const assignInternalLead = (
    leadId: string,
    department: string,
    owner: string,
    decisionNote: string,
    convertNow = false
  ) => {
    const found = internalLeads.find((l) => l.id === leadId);
    if (!found) return;
    setInternalLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status: convertNow ? '已转项目推进' : '已同意实施',
              assignedDepartment: department,
              assignedOwner: owner,
              assignedAt: DEMO_TODAY,
              decisionNote: decisionNote.trim() || '经投促中心评估同意实施，已明确承接部门推进。',
            }
          : l
      )
    );
    if (convertNow) {
      const newProj: ProjectRecord = {
        id: `proj-il-${Date.now()}`,
        code: `ZS-2026-${String(projects.length + 11).padStart(3, '0')}`,
        auditStatus: '已入库',
        submittedAt: DEMO_TODAY,
        auditedAt: DEMO_TODAY,
        auditor: profile.name,
        companyName: found.companyName,
        creditCode: '91320100MA29NEW01X',
        legalPerson: '待补充',
        industry: found.industry,
        registeredCapital: '10,000万元人民币',
        contactName: found.submitter,
        contactPhone: '138-0000-8899',
        investorIntro: found.summary,
        source: `内部提报（${found.sourceUnit}）`,
        infoAcquiredDate: found.submittedAt,
        projectName: found.projectName,
        investmentAmount: found.estimatedInvestment,
        plannedLandArea: found.plannedLandArea,
        industryType: found.industry,
        constructionContent: found.summary,
        expectedStartDate: '2027-05-01',
        expectedProductionDate: '2028-04-30',
        utilitiesRequirement: { water: '待踏勘确认', electricity: '待踏勘确认', gas: '无特殊要求' },
        enterpriseDemands: '由区投促中心统筹分配实施，进入选址与协议磋商阶段。',
        stage: '在谈',
        listStatus: '正常',
        region: '高新东区·智造片区',
        department,
        owner,
        subjectType: found.sourceSubjectType,
        industryCategory: found.industryCategory,
        isCollaborative: found.isCollaborative,
        collaborativeUnits: found.isCollaborative ? [found.sourceUnit] : undefined,
        location: {
          address: '高新东区意向选址待现场打点',
          lng: 118.8426,
          lat: 32.0914,
          mapX: 66,
          mapY: 42,
        },
        sitePhotos: [],
        timeline: [
          {
            id: `tl-il-${Date.now()}`,
            date: DEMO_TODAY,
            stage: '在谈',
            title: `投促中心同意实施并分配至「${department}」推进`,
            description: decisionNote.trim() || `来源：${found.sourceUnit}，现正式转入在谈推进。`,
            operator: profile.name,
            attachments: [],
          },
        ],
      };
      setProjects((prev) => [newProj, ...prev]);
      showToast(`已同意实施并自动立项转入「${department}」项目库`);
    } else {
      showToast(`已分配至「${department} · ${owner}」跟进实施`);
    }
  };

  const dispatchSubTask = (
    issueId: string,
    input: {
      targetDept: string;
      title: string;
      requirement: string;
      deadline: string;
      technicalContext?: string;
    }
  ) => {
    const iss = issues.find((i) => i.id === issueId);
    if (!iss) return;
    const proj = projects.find((p) => p.id === iss.projectId);
    const existingCount = iss.subTasks?.length ?? 0;
    const sub: IssueSubTask = {
      id: `st-${Date.now()}`,
      code: `${iss.code.replace('DB', 'XB')}-${existingCount + 1}`,
      parentIssueId: issueId,
      targetDept: input.targetDept,
      title: input.title.trim(),
      requirement: input.requirement.trim() || input.title.trim(),
      deadline: input.deadline || '2026-12-02',
      status: '待办理',
      urgeCount: 0,
      createdAt: getNowTimestamp(),
      createdBy: `${profile.name}（${profile.department}）`,
      maskedProjectRef: proj
        ? `${proj.region} ${proj.location.parcelName || '重点产业地块'}配套协办`
        : '全区重点产业地块配套协办',
      technicalContext:
        input.technicalContext?.trim() ||
        (proj
          ? `用地约 ${proj.plannedLandArea} 亩；用电：${proj.utilitiesRequirement.electricity}；用水：${proj.utilitiesRequirement.water}`
          : '仅开放与本协办任务相关的必要技术参数'),
      locationSummary: proj
        ? `${proj.location.address}（${proj.location.lng.toFixed(4)}°E, ${proj.location.lat.toFixed(4)}°N）`
        : '详见地块坐标附件',
    };

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              status: i.status === '待分派' ? '办理中' : i.status,
              subTasks: [...(i.subTasks || []), sub],
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: `${profile.name}（${profile.department}）`,
                  roleLabel: '统筹督办·单子任务流转',
                  action: `拆分派发子任务 → ${input.targetDept}（保密隔离）`,
                  content: `子任务【${sub.code}】${sub.title}（限期 ${sub.deadline}，仅开放脱敏技术参数，不开放项目全流程权限）`,
                },
              ],
            }
          : i
      )
    );
    pushNotification({
      targetRole: 'collaborator',
      targetDept: input.targetDept,
      title: `【新协办子任务】${sub.title}`,
      content: `${profile.name}向贵单位派发单条协办子任务（限期 ${sub.deadline}），请及时在线回执。`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'warning',
    });
    showToast(`已派发脱敏子任务至「${input.targetDept}」（不开放项目全流程权限）`);
  };

  const urgeSubTask = (issueId: string, subTaskId: string, customMsg?: string) => {
    const iss = issues.find((i) => i.id === issueId);
    const st = iss?.subTasks?.find((t) => t.id === subTaskId);
    if (!iss || !st) return;
    const nextUrge = st.urgeCount + 1;
    const msg = customMsg?.trim() || '请加快办理此协办子任务并尽快提交意见回执！';
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              subTasks: (i.subTasks || []).map((t) =>
                t.id === subTaskId ? { ...t, urgeCount: nextUrge } : t
              ),
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: profile.name,
                  roleLabel: '统筹督办',
                  action: `催办子任务 [${st.targetDept}]（第 ${nextUrge} 次）`,
                  content: `${st.title}：${msg}`,
                },
              ],
            }
          : i
      )
    );
    showToast(`已定向催办「${st.targetDept}」子任务（第 ${nextUrge} 次）`, 'warning');
  };

  const replySubTask = (
    issueId: string,
    subTaskId: string,
    replyContent: string,
    attachmentName?: string
  ) => {
    const iss = issues.find((i) => i.id === issueId);
    const st = iss?.subTasks?.find((t) => t.id === subTaskId);
    if (!iss || !st) return;
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              subTasks: (i.subTasks || []).map((t) =>
                t.id === subTaskId
                  ? {
                      ...t,
                      status: '已回复',
                      replyContent: replyContent.trim(),
                      replyAttachment: attachmentName?.trim() || t.replyAttachment,
                      repliedAt: getNowTimestamp(),
                      repliedBy: `${profile.name}（${profile.department}）`,
                    }
                  : t
              ),
              logs: [
                ...i.logs,
                {
                  id: `il-${Date.now()}`,
                  time: getNowTimestamp(),
                  actor: `${profile.name}（${profile.department}）`,
                  roleLabel: '协同单位·子任务回执',
                  action: `子任务 [${st.code}] 已在线回执`,
                  content: replyContent.trim(),
                  attachments: attachmentName ? [attachmentName] : undefined,
                },
              ],
            }
          : i
      )
    );
    pushNotification({
      targetRole: 'admin',
      title: `【子任务已回执】${st.targetDept} 已回复`,
      content: `${st.title}：${replyContent.trim().slice(0, 48)}`,
      navTarget: 'issue_supervision',
      relatedId: issueId,
      level: 'success',
    });
    showToast('协办子任务回执已提交，已自动回传统筹平台');
  };

  const confirmSubTask = (issueId: string, subTaskId: string) => {
    const iss = issues.find((i) => i.id === issueId);
    const st = iss?.subTasks?.find((t) => t.id === subTaskId);
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issueId
          ? {
              ...i,
              subTasks: (i.subTasks || []).map((t) =>
                t.id === subTaskId ? { ...t, status: '已确认' } : t
              ),
              logs: st
                ? [
                    ...i.logs,
                    {
                      id: `il-${Date.now()}`,
                      time: getNowTimestamp(),
                      actor: profile.name,
                      roleLabel: '统筹督办·核验确认',
                      action: `确认子任务 [${st.code}] 已办结`,
                      content: `已核验「${st.targetDept}」回执意见，该协办子任务闭环确认。`,
                    },
                  ]
                : i.logs,
            }
          : i
      )
    );
    showToast('已确认该协办子任务办结');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLeads(INITIAL_LEADS);
    setInternalLeads(INITIAL_INTERNAL_LEADS);
    setProjects(INITIAL_PROJECTS);
    setIssues(INITIAL_ISSUES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setDraftFromLeadId(null);
    setEditingRejectedProjectId(null);
    setSelectedProjectId(null);
    setSelectedIssueId(null);
    setFocusIntent(null);
    setSelectedLeadId(INITIAL_LEADS[0]?.id ?? null);
    showToast('已重置为初始演示数据', 'info');
  };

  return (
    <DemoContext.Provider
      value={{
        role,
        profile,
        setRole,
        platformMode,
        setPlatformMode,
        activeNav,
        setActiveNav,
        leadsTab,
        setLeadsTab,
        projectMgmtTab,
        setProjectMgmtTab,
        navigateToProjects,
        navigateToLeads,
        projectListPresetFilter,
        openProjectListWithFilter,
        clearProjectListPresetFilter,
        returnOrigin,
        openEnterpriseProfile,
        openProjectResearch,
        openProjectReport,
        goBackFromSecondary,
        openProjectDetail,
        openAuditProject,
        openIssueAction,
        openNotificationTarget,
        focusIntent,
        clearFocusIntent,
        selectedLeadId,
        setSelectedLeadId,
        selectedProjectId,
        setSelectedProjectId,
        selectedIssueId,
        setSelectedIssueId,
        draftFromLeadId,
        setDraftFromLeadId,
        editingRejectedProjectId,
        setEditingRejectedProjectId,
        enabledAgents,
        isAgentEnabled,
        toggleAgent,
        setAllAgents,
        leads,
        internalLeads,
        projects,
        issues,
        notifications,
        toasts,
        showToast,
        submitInternalLead,
        assignInternalLead,
        pushLeadToDept,
        addLeadFollowUp,
        startConvertLeadToProject,
        submitNewProject,
        approveProject,
        rejectProject,
        addProjectTimeline,
        addProjectSitePhoto,
        createIssue,
        assignIssue,
        transferIssue,
        dispatchSubTask,
        urgeSubTask,
        replySubTask,
        confirmSubTask,
        submitCollaboratorFeedback,
        confirmIssueAction,
        urgeIssue,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
};

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider');
  return ctx;
}
