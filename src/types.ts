export type UserRole = 'leader' | 'admin' | 'investment' | 'collaborator';
export type PlatformMode = 'project' | 'leads';

export interface RoleProfile {
  role: UserRole;
  name: string;
  title: string;
  department: string;
  badge: string;
  description: string;
  scopeNote: string;
}

export type NavKey =
  | 'dashboard'
  | 'internal_leads'
  | 'leads'
  | 'enterprise_profile'
  | 'project_management'
  | 'project_report'
  | 'issue_supervision'
  | 'data_atlas'
  | 'permissions';

export type LeadsTab = 'pool' | 'analytics';
export type ProjectMgmtTab = 'library' | 'pending_audit' | 'rejected';

export type AiAgentKey =
  | 'lead_radar'
  | 'research_report'
  | 'smart_fill'
  | 'site_recommend'
  | 'audit_precheck'
  | 'stagnation_alert'
  | 'issue_dispatch'
  | 'data_copilot';

export interface ReturnOrigin {
  nav: NavKey;
  label: string;
  leadsTab?: LeadsTab;
  projectTab?: ProjectMgmtTab;
}

export type FocusIntent =
  | { type: 'audit_project'; projectId: string }
  | { type: 'highlight_lead'; leadId: string }
  | { type: 'assign_issue'; issueId: string }
  | { type: 'urge_issue'; issueId: string }
  | { type: 'confirm_issue'; issueId: string }
  | { type: 'feedback_issue'; issueId: string }
  | { type: 'open_issue'; issueId: string };

export type SignalType = '对外投资' | '新设子公司' | '增资扩股' | '产能扩张' | '总部搬迁';
export type LeadStatus = '待推送' | '已推送待跟进' | '跟进中' | '已转在谈项目' | '暂缓跟进';

export interface LeadFollowUp {
  id: string;
  date: string;
  operator: string;
  content: string;
  result: '意向明确' | '持续接触' | '需进一步研判' | '暂缓';
}

export interface LeadEnterprise {
  id: string;
  companyName: string;
  creditCode: string;
  legalPerson: string;
  industry: string;
  registeredCapital: string;
  headquarters: string;
  establishedDate: string;
  signalType: SignalType;
  signalDate: string;
  signalSummary: string;
  sourceChannel: string;
  estimatedInvestment: number; // 亿元
  matchScore: number; // 0-100
  status: LeadStatus;
  assignedDepartment?: string;
  assignedOwner?: string;
  pushedAt?: string;
  convertedProjectId?: string;
  // 多源画像信息
  qccInfo: {
    financingRound: string;
    patentsCount: number;
    riskLevel: '低风险' | '中风险';
    revenueScale: string;
    subsidiariesCount: number;
    shareholders: string[];
  };
  websiteInfo: {
    url: string;
    latestNews: string;
    coreProducts: string[];
  };
  industryAnalysis: {
    sectorTrend: string;
    chainPosition: string;
    localGapMatch: string;
    scores: {
      subject: string;
      score: number;
      fullMark: number;
    }[];
  };
  policyOrientation: {
    nationalPolicies: string[];
    localIncentives: string[];
    complianceNote: string;
  };
  followUps: LeadFollowUp[];
}

export type ProjectStage = '在谈' | '签约' | '开工' | '施工' | '投产' | '政策兑现';
export const ALL_PROJECT_STAGES: ProjectStage[] = ['在谈', '签约', '开工', '施工', '投产', '政策兑现'];
export type ProjectLevel = '重点项目' | '一般项目';
export type IndustryCategory = '工业' | '服务业';
export type SubjectUnitType = '街道' | '产业办' | '平台' | '驻点';

export interface ProjectListPresetFilter {
  level?: ProjectLevel | '全部';
  indicator?: IssueIndicator | '全部' | '异常';
  stage?: ProjectStage | '全部';
  label?: string;
}

export interface SitePhoto {
  name: string;
  caption: string;
  date: string;
  colorTag: string;
  gps?: string;
  imageUrl?: string;
}

export interface PolicyPayoutInfo {
  applying: boolean;
  amountWan: number; // 申报政策兑现资金（万元）
  policyName: string;
  status: '未申报' | '初审中' | '财务核验中' | '待拨付' | '已兑现';
}

export interface SubjectTargetRecord {
  subjectType: SubjectUnitType;
  unitName: string;
  quarterTarget: number;
  signedCount: number;
  industrialCount: number;
  serviceCount: number;
  collaborativeCount: number;
}
export type ListStatus = '正常' | '滞后' | '办结';
export type IssueIndicator = '正常推进' | '存在问题' | '问题超期';
export type AuditStatus = '待审核' | '已入库' | '已驳回';

export interface TimelineEntry {
  id: string;
  date: string;
  stage: ProjectStage;
  title: string;
  description: string;
  operator: string;
  attachments: { name: string; type: 'photo' | 'protocol' | 'doc'; size: string }[];
}

export interface LandParcel {
  id: string;
  code: string;
  name: string;
  zone: string;
  areaMu: number;
  usage: string;
  status: '可出让' | '意向锁定' | '已供地';
  x: number; // percentage on map (0-100)
  y: number; // percentage on map (0-100)
  lng: number;
  lat: number;
}

export interface ProjectRecord {
  id: string;
  code: string;
  fromLeadId?: string;
  // 审核状态
  auditStatus: AuditStatus;
  rejectReason?: string;
  submittedAt: string;
  auditedAt?: string;
  auditor?: string;
  // 企业信息
  companyName: string;
  creditCode: string;
  legalPerson: string;
  industry: string;
  registeredCapital: string;
  contactName: string;
  contactPhone: string;
  investorIntro: string;
  // 项目信息
  source: string;
  infoAcquiredDate: string;
  projectName: string;
  projectLevel?: ProjectLevel;
  investmentAmount: number; // 亿元
  plannedLandArea: number; // 亩
  industryType: string;
  constructionContent: string;
  expectedStartDate: string;
  expectedProductionDate: string;
  utilitiesRequirement: {
    water: string;
    electricity: string;
    gas: string;
  };
  enterpriseDemands: string;
  // 三种状态口径（严格对应业务流程图 P5）
  stage: ProjectStage;
  listStatus: ListStatus;
  // 责任归属与区域
  region: string;
  department: string;
  owner: string;
  subjectType?: SubjectUnitType;
  industryCategory?: IndustryCategory;
  isCollaborative?: boolean;
  collaborativeUnits?: string[];
  policyPayout?: PolicyPayoutInfo;
  // 选址信息
  location: {
    address: string;
    lng: number;
    lat: number;
    mapX: number;
    mapY: number;
    parcelId?: string;
    parcelName?: string;
  };
  // 初始填报的落地问题与现场照片
  initialIssueNote?: string;
  initialCoordDept?: string;
  sitePhotos: SitePhoto[];
  // 时间轴
  timeline: TimelineEntry[];
}

export type IssueWorkflowStatus =
  | '待分派'
  | '办理中'
  | '待提交人确认'
  | '已闭环'
  | '已升级协调';

export interface IssueLog {
  id: string;
  time: string;
  actor: string;
  roleLabel: string;
  action: string;
  content: string;
  attachments?: string[];
}

export type SubTaskStatus = '待办理' | '已回复' | '已确认';

export interface IssueSubTask {
  id: string;
  code: string;
  parentIssueId: string;
  targetDept: string;
  title: string;
  requirement: string;
  deadline: string;
  status: SubTaskStatus;
  urgeCount: number;
  createdAt: string;
  createdBy: string;
  /** 脱敏项目代号（对协同单位隐藏真实企业、投资额与协议） */
  maskedProjectRef: string;
  /** 仅开放办理此子任务必需的技术/地块参数 */
  technicalContext: string;
  locationSummary: string;
  replyContent?: string;
  replyAttachment?: string;
  repliedAt?: string;
  repliedBy?: string;
}

export type InternalLeadStatus = '待投促分配' | '已同意实施' | '已转项目推进' | '暂缓';

export interface InternalLeadItem {
  id: string;
  code: string;
  companyName: string;
  projectName: string;
  industry: string;
  industryCategory: IndustryCategory;
  estimatedInvestment: number; // 亿元
  plannedLandArea: number; // 亩
  sourceSubjectType: SubjectUnitType;
  sourceUnit: string;
  submitter: string;
  submittedAt: string;
  summary: string;
  isCollaborative?: boolean;
  status: InternalLeadStatus;
  assignedDepartment?: string;
  assignedOwner?: string;
  assignedAt?: string;
  decisionNote?: string;
}

export interface ProjectIssue {
  id: string;
  code: string;
  projectId: string;
  projectName: string;
  projectDepartment: string;
  title: string;
  category: '征地拆迁' | '规划审批' | '水电气配套' | '环评能评' | '政策兑现' | '融资用地';
  description: string;
  evidenceFiles: string[];
  reporter: string;
  reporterDept: string;
  reportedAt: string;
  // 分派信息
  assignedDept?: string;
  assignedAt?: string;
  deadline?: string; // YYYY-MM-DD
  status: IssueWorkflowStatus;
  urgeCount: number;
  lastUrgedAt?: string;
  escalationNote?: string;
  // 独立拆分的协办子任务（单任务流转，不向协办单位开放项目全流程）
  subTasks?: IssueSubTask[];
  // 全程流转记录
  logs: IssueLog[];
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole;
  targetDept?: string;
  title: string;
  content: string;
  time: string;
  read: boolean;
  navTarget: NavKey;
  relatedId?: string;
  level: 'info' | 'warning' | 'danger' | 'success';
}

export interface QccDirectoryItem {
  companyName: string;
  creditCode: string;
  legalPerson: string;
  industry: string;
  registeredCapital: string;
  intro: string;
}
