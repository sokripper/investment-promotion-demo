import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  BellRing,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Lock,
  MapPin,
  MoreHorizontal,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import {
  COLLABORATOR_DEPARTMENTS,
  DEMO_TODAY,
  ROLE_PROFILES,
  SUBJECT_TARGETS,
} from '../data/mockData';
import {
  ALL_PROJECT_STAGES,
  IssueSubTask,
  ProjectIssue,
  ProjectRecord,
  ProjectStage,
  UserRole,
} from '../types';
import {
  daysBetween,
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleIssues,
  getVisibleProjects,
  sortIssueLogsNewestFirst,
  sortSubTasksNewestFirst,
} from '../utils/helpers';
import { ProjectLevelBadge, StageBadge } from '../components/StatusBadges';
import { getProjectResearchSummary } from '../utils/aiEngine';

type MobileTab = 'progress' | 'alerts' | 'field' | 'brief';
type ProgressFilter = 'recent' | 'all' | 'key' | 'payout' | 'alert';

type MobileSubPage =
  | { kind: 'project'; projectId: string }
  | { kind: 'urge'; issueId: string }
  | { kind: 'dispatch_subtask'; issueId: string }
  | { kind: 'collab_subtask'; issueId: string; subTaskId: string }
  | null;

interface MobileMiniProgramProps {
  standalone?: boolean;
  onClose?: () => void;
  onSwitchToDesktop?: () => void;
}

const PHOTO_GRADIENT: Record<string, string> = {
  blue: 'from-sky-500 via-blue-600 to-indigo-700',
  emerald: 'from-emerald-500 via-teal-600 to-cyan-700',
  amber: 'from-amber-500 via-orange-500 to-rose-600',
  indigo: 'from-indigo-500 via-blue-600 to-slate-800',
  teal: 'from-teal-500 via-emerald-600 to-sky-700',
};

const QUICK_URGE_PRESETS = [
  '请今日下班前在线反馈办理最新进展',
  '项目开工节点紧迫，请优先协调办结',
  '已超期较久，提请分管领导重点关注督办',
];

const QUICK_SUBTASK_TEMPLATES = [
  {
    dept: '区住房和城乡建设局',
    title: '核定施工临时通道与市政管网避让方案',
    req: '请于限期内出具临时通道开口与管网迁改复核意见。',
  },
  {
    dept: '区生态环境分局',
    title: '预审项目特征污染物排放与纳管标准',
    req: '请依据脱敏工艺参数提前出具环保预审指导意见。',
  },
  {
    dept: '国网高新区供电公司',
    title: '核定双电源变电站接驳间隔与供电方案',
    req: '请核实变电站负荷容量与接入路由周期并回执。',
  },
];

export const MobileMiniProgram: React.FC<MobileMiniProgramProps> = ({
  standalone = false,
  onClose,
  onSwitchToDesktop,
}) => {
  const {
    role,
    profile,
    setRole,
    projects,
    issues,
    urgeIssue,
    dispatchSubTask,
    urgeSubTask,
    replySubTask,
    addProjectSitePhoto,
    addProjectTimeline,
    showToast,
  } = useDemo();

  const [tab, setTab] = useState<MobileTab>('progress');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('recent');
  const [briefPieScope, setBriefPieScope] = useState<'all' | 'key'>('all');
  const [alertFilter, setAlertFilter] = useState<'all' | 'overdue' | 'unassigned'>('all');
  const [subPage, setSubPage] = useState<MobileSubPage>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{
    name: string;
    caption: string;
    date: string;
    gps?: string;
    imageUrl?: string;
    colorTag: string;
  } | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [tab, subPage, role]);

  // Sub-page form states (all rendered as full-screen secondary sub-pages — ZERO bottom drawers!)
  const [urgeMsg, setUrgeMsg] = useState(QUICK_URGE_PRESETS[0]);
  const [subDept, setSubDept] = useState(COLLABORATOR_DEPARTMENTS[1]);
  const [subTitle, setSubTitle] = useState(QUICK_SUBTASK_TEMPLATES[0].title);
  const [subReq, setSubReq] = useState(QUICK_SUBTASK_TEMPLATES[0].req);
  const [subDeadline, setSubDeadline] = useState('2026-12-02');
  const [collabReply, setCollabReply] = useState('');

  // Field capture state
  const visibleProjects = useMemo(
    () =>
      getVisibleProjects(projects, issues, role, profile.department).filter(
        (p) => p.auditStatus === '已入库'
      ),
    [projects, issues, role, profile.department]
  );

  const [fieldProjectId, setFieldProjectId] = useState<string>(visibleProjects[0]?.id ?? 'proj-1');
  const [fieldGps, setFieldGps] = useState<string>('');
  const [fieldAddress, setFieldAddress] = useState<string>('');
  const [fieldCaption, setFieldCaption] = useState<string>('');
  const [fieldPhotoName, setFieldPhotoName] = useState<string>('');
  const [fieldPhotoUrl, setFieldPhotoUrl] = useState<string>('');
  const [fieldProgressNote, setFieldProgressNote] = useState<string>('');
  const [fieldStage, setFieldStage] = useState<ProjectStage | ''>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Collaborator isolated sub-tasks (newest first)
  const myCollabSubTasks = useMemo(() => {
    const list: { issueId: string; subTask: IssueSubTask }[] = [];
    issues.forEach((iss) => {
      (iss.subTasks || []).forEach((st) => {
        if (st.targetDept === profile.department) {
          list.push({ issueId: iss.id, subTask: st });
        }
      });
    });
    return list.sort((a, b) =>
      a.subTask.createdAt > b.subTask.createdAt ? -1 : a.subTask.createdAt < b.subTask.createdAt ? 1 : 0
    );
  }, [issues, profile.department]);

  const visibleIssues = useMemo(
    () => getVisibleIssues(issues, role, profile.department),
    [issues, role, profile.department]
  );

  const activeIssues = useMemo(
    () => visibleIssues.filter((i) => i.status !== '已闭环'),
    [visibleIssues]
  );

  const overdueIssues = useMemo(
    () => activeIssues.filter((i) => getIssueDeadlineInfo(i).state === 'overdue'),
    [activeIssues]
  );

  const recentProjects = useMemo(
    () => visibleProjects.filter((p) => getProjectRecentProgressInfo(p).isRecent),
    [visibleProjects]
  );

  const payoutProjects = useMemo(
    () => visibleProjects.filter((p) => p.policyPayout?.applying),
    [visibleProjects]
  );

  const totalPayoutWan = useMemo(
    () => payoutProjects.reduce((sum, p) => sum + (p.policyPayout?.amountWan ?? 0), 0),
    [payoutProjects]
  );

  const alertProjects = useMemo(
    () =>
      visibleProjects.filter(
        (p) => getProjectIssueIndicator(p.id, issues).indicator !== '正常推进'
      ),
    [visibleProjects, issues]
  );

  const displayedProjects = useMemo(() => {
    const keyProjects = visibleProjects.filter(
      (p) => (p.projectLevel || (p.investmentAmount >= 15 ? '重点项目' : '一般项目')) === '重点项目'
    );
    const base =
      progressFilter === 'recent'
        ? recentProjects
        : progressFilter === 'key'
        ? keyProjects
        : progressFilter === 'payout'
        ? payoutProjects
        : progressFilter === 'alert'
        ? alertProjects
        : visibleProjects;

    return [...base].sort((a, b) => {
      const ra = getProjectRecentProgressInfo(a);
      const rb = getProjectRecentProgressInfo(b);
      if (ra.isRecent !== rb.isRecent) return ra.isRecent ? -1 : 1;
      return ra.daysAgo - rb.daysAgo;
    });
  }, [progressFilter, recentProjects, payoutProjects, alertProjects, visibleProjects]);

  const keyOnlyProjects = useMemo(
    () =>
      visibleProjects.filter(
        (p) => (p.projectLevel || (p.investmentAmount >= 15 ? '重点项目' : '一般项目')) === '重点项目'
      ),
    [visibleProjects]
  );

  const briefHealthData = useMemo(() => {
    const scopeList = briefPieScope === 'key' ? keyOnlyProjects : visibleProjects;
    const total = scopeList.length;
    const defs = [
      { key: '正常推进' as const, label: '进度正常', color: '#10b981', targetFilter: (briefPieScope === 'key' ? 'key' : 'all') as ProgressFilter },
      { key: '存在问题' as const, label: '存在问题', color: '#f59e0b', targetFilter: 'alert' as ProgressFilter },
      { key: '问题超期' as const, label: '问题超期', color: '#e11d48', targetFilter: 'alert' as ProgressFilter },
    ];
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    let accRatio = 0;
    const items = defs.map((d) => {
      const count = scopeList.filter((p) => getProjectIssueIndicator(p.id, issues).indicator === d.key).length;
      const ratio = total > 0 ? count / total : 0;
      const dashLen = ratio * circumference;
      const dashOffset = -accRatio * circumference;
      accRatio += ratio;
      return {
        ...d,
        count,
        pct: total > 0 ? Math.round(ratio * 100) : 0,
        dashLen,
        dashOffset,
      };
    });
    return { total, radius, circumference, items };
  }, [briefPieScope, keyOnlyProjects, visibleProjects, issues]);

  const displayedAlerts = useMemo(() => {
    const list =
      alertFilter === 'overdue'
        ? overdueIssues
        : alertFilter === 'unassigned'
        ? activeIssues.filter((i) => i.status === '待分派')
        : activeIssues;
    return [...list].sort((a, b) => {
      const sa = getIssueDeadlineInfo(a).state === 'overdue' ? 0 : 1;
      const sb = getIssueDeadlineInfo(b).state === 'overdue' ? 0 : 1;
      return sa - sb;
    });
  }, [alertFilter, activeIssues, overdueIssues]);

  const stageSummary = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...ALL_PROJECT_STAGES.map(
        (st) => visibleProjects.filter((p) => p.stage === st).length
      )
    );
    return ALL_PROJECT_STAGES.map((stage) => {
      const list = visibleProjects.filter((p) => p.stage === stage);
      const invest = list.reduce((s, p) => s + p.investmentAmount, 0);
      return {
        stage,
        count: list.length,
        invest: Number(invest.toFixed(1)),
        widthPct: Math.max(8, Math.round((list.length / maxCount) * 100)),
      };
    });
  }, [visibleProjects]);

  const handleSimulateGps = () => {
    const target = visibleProjects.find((p) => p.id === fieldProjectId) ?? visibleProjects[0];
    if (target) {
      setFieldGps(`${target.location.lng.toFixed(4)}°E, ${target.location.lat.toFixed(4)}°N`);
      setFieldAddress(target.location.address);
      showToast('已锁定当前地块 GPS 坐标');
    } else {
      setFieldGps('118.8426°E, 32.0914°N');
      setFieldAddress('高新东区智造大道188号（A-03地块）');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFieldPhotoName(file.name);
    setFieldPhotoUrl(URL.createObjectURL(file));
    if (!fieldCaption) {
      setFieldCaption('现场选址与周边道路管网实景勘察');
    }
  };

  const handleUseSamplePhoto = () => {
    setFieldPhotoName(`现场选址周边实景_${DEMO_TODAY.slice(5)}.jpg`);
    setFieldPhotoUrl('');
    setFieldCaption('地块北侧主干道已贯通，周边供电廊道具备接入条件');
    if (!fieldGps) handleSimulateGps();
  };

  const handleFieldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = visibleProjects.find((p) => p.id === fieldProjectId) ?? visibleProjects[0];
    if (!target) return;

    if (!fieldPhotoName && !fieldProgressNote.trim()) {
      showToast('请先拍图/上传实景或填写一条进展说明', 'warning');
      return;
    }

    if (fieldPhotoName) {
      addProjectSitePhoto(
        target.id,
        {
          name: fieldPhotoName,
          caption: fieldCaption.trim() || '手机端外勤选址现场实拍',
          date: DEMO_TODAY,
          colorTag: 'blue',
          gps: fieldGps || `${target.location.lng}°E, ${target.location.lat}°N`,
          imageUrl: fieldPhotoUrl || undefined,
        },
        fieldAddress || undefined
      );
    }

    if (fieldProgressNote.trim()) {
      addProjectTimeline(target.id, {
        date: DEMO_TODAY,
        stage: (fieldStage || target.stage) as ProjectStage,
        title: fieldProgressNote.trim().slice(0, 28),
        description: `${fieldProgressNote.trim()}${fieldGps ? `（现场定位：${fieldGps}）` : ''}`,
        attachments: fieldPhotoName
          ? [{ name: fieldPhotoName, type: 'photo', size: '1.6MB' }]
          : [],
      });
    }

    setFieldPhotoName('');
    setFieldPhotoUrl('');
    setFieldCaption('');
    setFieldProgressNote('');
    setFieldStage('');
    setTab('progress');
    setProgressFilter('recent');
    setSubPage({ kind: 'project', projectId: target.id });
  };

  const rolePills: { key: UserRole; label: string }[] = [
    { key: 'leader', label: '区领导' },
    { key: 'admin', label: '投促统筹' },
    { key: 'investment', label: '招商外勤' },
    { key: 'collaborator', label: '协同(单任务)' },
  ];

  const subPageTitle = useMemo(() => {
    if (!subPage) return role === 'collaborator' ? '我的协办子任务' : '智招通 · 招商助手';
    if (subPage.kind === 'project') return '项目详情与实景';
    if (subPage.kind === 'urge') return '发起督办催办';
    if (subPage.kind === 'dispatch_subtask') return '拆分派发脱敏子任务';
    return '协办子任务回执';
  }, [subPage, role]);

  const activeDetailProject: ProjectRecord | undefined =
    subPage?.kind === 'project'
      ? visibleProjects.find((p) => p.id === subPage.projectId)
      : undefined;

  const activeUrgeIssue: ProjectIssue | undefined =
    subPage?.kind === 'urge' || subPage?.kind === 'dispatch_subtask'
      ? issues.find((i) => i.id === subPage.issueId)
      : undefined;

  const activeCollabPair =
    subPage?.kind === 'collab_subtask'
      ? myCollabSubTasks.find(
          (x) => x.issueId === subPage.issueId && x.subTask.id === subPage.subTaskId
        )
      : undefined;

  const phoneContent = (
    <div className="flex flex-col h-full bg-[#F5F7FA] text-slate-900 relative overflow-hidden select-none">
      {/* Authentic WeChat Mini-Program Top Bar */}
      <div className="bg-white border-b border-slate-200/80 shrink-0 z-20">
        <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[11px] font-semibold text-slate-800">
          <span>09:41</span>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
            <span>5G</span>
            <span className="inline-block w-5 h-2.5 rounded-xs border border-slate-700 p-[1px]">
              <span className="block h-full w-4/5 bg-slate-800 rounded-[1px]" />
            </span>
          </div>
        </div>

        <div className="px-3.5 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            {subPage ? (
              <button
                onClick={() => setSubPage(null)}
                className="p-1 -ml-1 rounded-full hover:bg-slate-100 text-slate-700 flex items-center gap-0.5 text-xs font-semibold"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : (
              <span className="w-6 h-6 rounded-md bg-gov-600 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-3.5 h-3.5" />
              </span>
            )}
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-slate-900 truncate leading-tight">
                {subPageTitle}
              </div>
              {!subPage && (
                <div className="text-[10px] text-slate-400 truncate">
                  微信小程序 · {ROLE_PROFILES[role].name}（{ROLE_PROFILES[role].badge}）
                </div>
              )}
            </div>
          </div>

          <div className="inline-flex items-center h-7 px-2 rounded-full border border-slate-200 bg-slate-50/90 divide-x divide-slate-200 shrink-0">
            <span className="pr-2 text-slate-700 flex items-center">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </span>
            <button
              onClick={onClose || onSwitchToDesktop}
              title={onClose ? '关闭预览' : '切换到 PC 网页版'}
              className="pl-2 text-slate-700 flex items-center hover:text-gov-700"
            >
              <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-slate-700 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
              </span>
            </button>
          </div>
        </div>

        {!subPage && (
          <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {rolePills.map((rp) => {
              const active = role === rp.key;
              return (
                <button
                  key={rp.key}
                  onClick={() => {
                    setRole(rp.key);
                    setSubPage(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all focus:outline-none ${
                    active
                      ? 'bg-gov-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {rp.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Scrollable Viewport */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {/* ================= FULL-SCREEN SECONDARY SUB-PAGE 1: PROJECT DETAIL ================= */}
        {subPage?.kind === 'project' && activeDetailProject && (
          <div className="space-y-3 pb-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <StageBadge stage={activeDetailProject.stage} />
                  {getProjectRecentProgressInfo(activeDetailProject).isRecent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-gov-700 text-[10px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-gov-600 animate-pulse" />
                      本周新进展
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400">{activeDetailProject.code}</span>
              </div>

              <h2 className="text-[15px] font-bold text-slate-900 leading-snug">
                {activeDetailProject.projectName}
              </h2>
              <div className="text-xs text-slate-500">
                {activeDetailProject.companyName} · {activeDetailProject.department}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">计划总投资</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {activeDetailProject.investmentAmount} 亿
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">拟用地面积</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {activeDetailProject.plannedLandArea} 亩
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">预计开工</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {activeDetailProject.expectedStartDate.slice(2, 7)}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-[10px] font-semibold text-slate-400 mb-2">全周期 6 阶段进度</div>
                <div className="flex items-center justify-between gap-1">
                  {ALL_PROJECT_STAGES.map((st, idx) => {
                    const currentIdx = ALL_PROJECT_STAGES.indexOf(activeDetailProject.stage);
                    const done = idx < currentIdx;
                    const active = idx === currentIdx;
                    return (
                      <div key={st} className="flex-1 flex flex-col items-center">
                        <div
                          className={`w-full h-1.5 rounded-full ${
                            active ? 'bg-gov-600' : done ? 'bg-emerald-500' : 'bg-slate-200'
                          }`}
                        />
                        <span
                          className={`text-[10px] mt-1 whitespace-nowrap ${
                            active
                              ? 'font-bold text-gov-700'
                              : done
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-400'
                          }`}
                        >
                          {st === '政策兑现' ? '兑现' : st}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* AI 企业研判摘要卡片 */}
            {(() => {
              const summary = getProjectResearchSummary(activeDetailProject);
              return (
                <div className="bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/60 border border-indigo-200/80 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      AI 企业研判摘要
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      匹配度 {summary.score} 分 · {summary.verdict}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-700 leading-relaxed">
                    <span className="font-semibold text-emerald-700">亮点：</span>
                    {summary.highlights.join('；')}
                  </div>
                  <div className="text-[11px] text-amber-800 bg-amber-50/90 border border-amber-200/60 rounded-xl px-2.5 py-1.5 leading-snug">
                    <span className="font-semibold">关注点：</span>
                    {summary.riskAlert}
                  </div>
                </div>
              );
            })()}

            {activeDetailProject.policyPayout?.applying && (
              <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    政策兑现申报中
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900 text-[10px] font-semibold">
                    {activeDetailProject.policyPayout.status}
                  </span>
                </div>
                <div className="text-xs text-amber-800">{activeDetailProject.policyPayout.policyName}</div>
                <div className="text-sm font-bold text-amber-900">
                  拟兑现资金：{activeDetailProject.policyPayout.amountWan.toLocaleString()} 万元
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gov-600" />
                推进动态（{activeDetailProject.timeline.length} 条）
              </div>
              <div className="space-y-2">
                {[...activeDetailProject.timeline].reverse().map((tl, idx) => (
                  <div
                    key={tl.id}
                    className={`rounded-xl p-3 border ${
                      idx === 0 ? 'bg-blue-50/60 border-blue-200/80' : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{tl.title}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{tl.date}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{tl.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Site Location + Photos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gov-600" />
                  选址定位与周边实景
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {activeDetailProject.location.lng.toFixed(3)}°E, {activeDetailProject.location.lat.toFixed(3)}°N
                </span>
              </div>
              <div className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                {activeDetailProject.location.address}
              </div>
              {activeDetailProject.sitePhotos.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {activeDetailProject.sitePhotos.map((ph, i) => (
                    <div
                      key={i}
                      onClick={() => setPreviewPhoto(ph)}
                      className="w-44 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer"
                    >
                      {ph.imageUrl ? (
                        <img src={ph.imageUrl} alt={ph.name} className="w-full h-24 object-cover" />
                      ) : (
                        <div
                          className={`w-full h-24 bg-gradient-to-br ${
                            PHOTO_GRADIENT[ph.colorTag] || PHOTO_GRADIENT.blue
                          } p-2.5 flex flex-col justify-between text-white`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/25">现场实景</span>
                            <ImageIcon className="w-3.5 h-3.5 text-white/80" />
                          </div>
                          <div className="text-[10px] font-semibold line-clamp-1">{ph.name}</div>
                        </div>
                      )}
                      <div className="p-2">
                        <div className="text-[11px] font-medium text-slate-800 line-clamp-1">{ph.caption}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{ph.date}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= FULL-SCREEN SECONDARY SUB-PAGE 2: URGE ================= */}
        {subPage?.kind === 'urge' && activeUrgeIssue && (
          <div className="space-y-3 pb-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] font-mono text-slate-400">{activeUrgeIssue.code}</span>
              <div className="text-sm font-bold text-slate-900">{activeUrgeIssue.title}</div>
              <div className="text-xs text-slate-500">
                主责单位：{activeUrgeIssue.assignedDept || '待分派'} · 已催办 {activeUrgeIssue.urgeCount} 次
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="text-xs font-bold text-slate-900">点选快捷催办话术（免打字）</div>
              <div className="space-y-2">
                {QUICK_URGE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setUrgeMsg(preset)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs border transition-colors ${
                      urgeMsg === preset
                        ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={urgeMsg}
                onChange={(e) => setUrgeMsg(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <button
                onClick={() => {
                  urgeIssue(activeUrgeIssue.id, urgeMsg);
                  setSubPage(null);
                }}
                className="w-full py-3 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                发送催办提醒并记录留痕
              </button>
            </div>

            {/* Per-subtask targeted urge (newest first) */}
            {(activeUrgeIssue.subTasks || []).length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  或定向催办已拆分的单条协办子任务
                </div>
                {sortSubTasksNewestFirst(activeUrgeIssue.subTasks).map((st) => (
                  <div
                    key={st.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-indigo-800">{st.targetDept}</div>
                      <div className="text-xs text-slate-800 truncate">{st.title}</div>
                      <div className="text-[10px] text-slate-400">
                        {st.status} · 限期 {st.deadline}
                      </div>
                    </div>
                    {st.status === '待办理' && (
                      <button
                        onClick={() => urgeSubTask(activeUrgeIssue.id, st.id, urgeMsg)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold shrink-0"
                      >
                        催办
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Urge & Routing Trail (newest first) */}
            {activeUrgeIssue.logs.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-gov-600" />
                    催办与流转留痕（{activeUrgeIssue.logs.length}）
                  </span>
                  <span className="text-[10px] text-slate-400">最新置顶</span>
                </div>
                <div className="space-y-2">
                  {sortIssueLogsNewestFirst(activeUrgeIssue.logs).map((log, idx) => (
                    <div
                      key={log.id}
                      className={`rounded-xl p-2.5 border text-[11px] ${
                        idx === 0
                          ? 'bg-blue-50/60 border-blue-200/80'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1 min-w-0">
                          {idx === 0 && (
                            <span className="px-1 py-0.5 rounded bg-gov-600 text-white text-[9px] shrink-0">
                              最新
                            </span>
                          )}
                          <span className="truncate">{log.action}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{log.time}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {log.actor} · {log.roleLabel}
                      </div>
                      <p className="text-slate-600 mt-1 leading-relaxed">{log.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= FULL-SCREEN SECONDARY SUB-PAGE 3: DISPATCH SINGLE SUB-TASK ================= */}
        {subPage?.kind === 'dispatch_subtask' && activeUrgeIssue && (
          <div className="space-y-3 pb-4">
            <div className="rounded-2xl bg-slate-900 text-slate-100 p-3.5 flex items-start gap-2.5 text-[11px]">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">单子任务保密流转</div>
                <p className="text-slate-300 mt-0.5 leading-relaxed">
                  仅向接收职能局开放办理本子任务必需的脱敏地块与技术参数，<strong>不开放项目全流程、投资协议与政策资金</strong>。
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3 text-xs">
              <div className="text-[11px] font-bold text-slate-500">快捷场景模板（一键填入）</div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {QUICK_SUBTASK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.dept}
                    type="button"
                    onClick={() => {
                      setSubDept(tpl.dept);
                      setSubTitle(tpl.title);
                      setSubReq(tpl.req);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold whitespace-nowrap border border-indigo-200"
                  >
                    {tpl.dept.replace(/^区/, '')}
                  </button>
                ))}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">接收职能单位</label>
                <select
                  value={subDept}
                  onChange={(e) => setSubDept(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                >
                  {COLLABORATOR_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">子任务标题 *</label>
                <input
                  type="text"
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">具体协办要求</label>
                <textarea
                  rows={3}
                  value={subReq}
                  onChange={(e) => setSubReq(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">办结限期</label>
                <input
                  type="date"
                  value={subDeadline}
                  onChange={(e) => setSubDeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>

              <button
                onClick={() => {
                  if (!subTitle.trim()) return;
                  dispatchSubTask(activeUrgeIssue.id, {
                    targetDept: subDept,
                    title: subTitle,
                    requirement: subReq,
                    deadline: subDeadline,
                  });
                  setSubPage(null);
                }}
                className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold"
              >
                派发脱敏子任务至「{subDept}」
              </button>
            </div>
          </div>
        )}

        {/* ================= FULL-SCREEN SECONDARY SUB-PAGE 4: COLLABORATOR SUB-TASK RECEIPT ================= */}
        {subPage?.kind === 'collab_subtask' && activeCollabPair && (
          <div className="space-y-3 pb-4">
            <div className="rounded-2xl bg-slate-900 text-slate-100 p-3.5 flex items-start gap-2 text-[11px]">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                保密隔离视图：仅开放办理本子任务所需地块与技术参数，项目全流程及商业协议已屏蔽。
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-slate-400">
                  {activeCollabPair.subTask.code}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold text-[10px]">
                  限期 {activeCollabPair.subTask.deadline}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900">{activeCollabPair.subTask.title}</div>
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-slate-700 leading-relaxed">
                {activeCollabPair.subTask.requirement}
              </div>
              <div className="p-3 rounded-xl bg-slate-50 space-y-1 text-[11px]">
                <div className="font-bold text-slate-800">
                  脱敏代号：{activeCollabPair.subTask.maskedProjectRef}
                </div>
                <div className="text-slate-600">位置：{activeCollabPair.subTask.locationSummary}</div>
                <div className="text-slate-600">
                  技术参数：{activeCollabPair.subTask.technicalContext}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
              <div className="font-bold text-slate-900">填写办理意见回执</div>
              {activeCollabPair.subTask.replyContent && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px]">
                  已提交：{activeCollabPair.subTask.replyContent}
                </div>
              )}
              <textarea
                rows={4}
                value={collabReply}
                onChange={(e) => setCollabReply(e.target.value)}
                placeholder="输入核查结论、预计办结日期或需配合事项..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none"
              />
              <button
                onClick={() => {
                  replySubTask(
                    activeCollabPair.issueId,
                    activeCollabPair.subTask.id,
                    collabReply.trim() || '已现场复核红线，预计3个工作日内出具正式办结复函。',
                    '手机端现场核查回执.jpg'
                  );
                  setCollabReply('');
                  setSubPage(null);
                }}
                className="w-full py-3 rounded-xl bg-gov-600 text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                提交单任务回执
              </button>
            </div>
          </div>
        )}

        {/* ================= MAIN LANDING FOR COLLABORATOR (ISOLATED SUB-TASK LIST ONLY!) ================= */}
        {!subPage && role === 'collaborator' && (
          <div className="space-y-3 pb-4">
            <div className="rounded-2xl bg-slate-900 text-white p-3.5 space-y-1">
              <div className="text-xs font-bold flex items-center gap-1.5 text-amber-300">
                <ShieldCheck className="w-4 h-4" />
                保密最小化授权 · {profile.department}
              </div>
              <div className="text-[11px] text-slate-300 leading-relaxed">
                仅接收派发至本单位的单个协办子任务单，不开放全区项目库与全流程视角。
              </div>
            </div>

            {myCollabSubTasks.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400">
                当前暂无派发给贵单位的协办子任务
              </div>
            ) : (
              myCollabSubTasks.map(({ issueId, subTask }) => {
                const diff = daysBetween(DEMO_TODAY, subTask.deadline);
                const overdue = subTask.status === '待办理' && diff < 0;
                return (
                  <div
                    key={subTask.id}
                    onClick={() =>
                      setSubPage({ kind: 'collab_subtask', issueId, subTaskId: subTask.id })
                    }
                    className={`bg-white rounded-2xl p-3.5 border cursor-pointer space-y-2 ${
                      overdue
                        ? 'border-rose-200 border-l-4 border-l-rose-500'
                        : 'border-slate-200/80 border-l-4 border-l-gov-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-mono text-slate-400">{subTask.code}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          subTask.status === '待办理'
                            ? overdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {subTask.status}
                        {overdue ? ` · 超期${Math.abs(diff)}天` : ''}
                      </span>
                    </div>
                    <div className="text-[13px] font-bold text-slate-900 leading-snug">
                      {subTask.title}
                    </div>
                    <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5">
                      脱敏代号：{subTask.maskedProjectRef}
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                      <span className="text-slate-400">限期 {subTask.deadline}</span>
                      <span className="text-gov-600 font-semibold">进入办理回执 ›</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= MAIN 4 TABS FOR LEADER / ADMIN / INVESTMENT ================= */}
        {!subPage && role !== 'collaborator' && (
          <>
            {tab === 'progress' && (
              <div className="space-y-3 pb-3">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setProgressFilter('recent')}
                    className={`rounded-2xl p-2.5 text-left border transition-all ${
                      progressFilter === 'recent'
                        ? 'bg-gov-600 text-white border-gov-600 shadow-xs'
                        : 'bg-white text-slate-900 border-slate-200/80'
                    }`}
                  >
                    <div className={`text-[10px] ${progressFilter === 'recent' ? 'text-blue-100' : 'text-slate-400'}`}>
                      本周有进展
                    </div>
                    <div className="text-lg font-bold leading-tight mt-0.5">
                      {recentProjects.length}
                      <span className="text-[11px] font-normal opacity-80">/{visibleProjects.length}</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setTab('alerts')}
                    className="rounded-2xl p-2.5 text-left bg-rose-50/90 border border-rose-200/90"
                  >
                    <div className="text-[10px] text-rose-600 font-medium">超期预警</div>
                    <div className="text-lg font-bold text-rose-700 leading-tight mt-0.5">
                      {overdueIssues.length}
                      <span className="text-[11px] font-normal ml-0.5">项</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setProgressFilter('payout')}
                    className={`rounded-2xl p-2.5 text-left border transition-all ${
                      progressFilter === 'payout'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-amber-50/70 text-amber-900 border-amber-200/80'
                    }`}
                  >
                    <div className={`text-[10px] ${progressFilter === 'payout' ? 'text-amber-50' : 'text-amber-700'}`}>
                      政策兑现申报
                    </div>
                    <div className="text-sm font-bold leading-tight mt-1">
                      {totalPayoutWan}
                      <span className="text-[10px] font-normal ml-0.5">万</span>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { key: 'recent' as const, label: `仅看本周有进展 (${recentProjects.length})` },
                    { key: 'all' as const, label: `全部 (${visibleProjects.length})` },
                    { key: 'key' as const, label: `重点项目 (${keyOnlyProjects.length})` },
                    { key: 'alert' as const, label: `异常 (${alertProjects.length})` },
                    { key: 'payout' as const, label: `兑现 (${payoutProjects.length})` },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setProgressFilter(f.key)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                        progressFilter === f.key
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {displayedProjects.map((p) => {
                    const recent = getProjectRecentProgressInfo(p);
                    const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSubPage({ kind: 'project', projectId: p.id })}
                        className={`bg-white rounded-2xl p-3.5 border cursor-pointer space-y-2 ${
                          indicator === '问题超期'
                            ? 'border-rose-200/90'
                            : recent.isRecent
                            ? 'border-blue-200/80'
                            : 'border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <ProjectLevelBadge level={p.projectLevel} />
                            <StageBadge stage={p.stage} />
                            {recent.isRecent && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-gov-700 text-[10px] font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-gov-600" />
                                本周更新
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-slate-800">{p.investmentAmount}亿</span>
                        </div>
                        <div className="text-[14px] font-bold text-slate-900 leading-snug">{p.projectName}</div>
                        {recent.latestEntry && (
                          <div
                            className={`rounded-xl px-2.5 py-2 text-[11px] leading-relaxed ${
                              recent.isRecent
                                ? 'bg-blue-50/75 text-slate-800 border border-blue-100'
                                : 'bg-slate-50 text-slate-500'
                            }`}
                          >
                            <span className="font-semibold text-gov-700 mr-1">
                              {recent.latestEntry.date.slice(5)}
                            </span>
                            {recent.latestEntry.title}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[11px]">
                          <span
                            className={
                              indicator === '问题超期'
                                ? 'text-rose-600 font-semibold'
                                : indicator === '存在问题'
                                ? 'text-amber-700 font-medium'
                                : 'text-emerald-700'
                            }
                          >
                            {indicator === '正常推进' ? '● 推进健康' : `● ${indicator} (${activeCount})`}
                          </span>
                          <span className="text-gov-600 font-medium flex items-center">
                            进详情页 <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'alerts' && (
              <div className="space-y-3 pb-3">
                <div className="bg-gradient-to-r from-slate-900 to-gov-900 rounded-2xl p-3.5 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <BellRing className="w-3.5 h-3.5 text-rose-400" />
                      预警催办与单子任务流转
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      支持拆出单个脱敏子任务流转至其他职能局（不开放全流程）
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-rose-400 leading-none">{overdueIssues.length}</div>
                    <div className="text-[10px] text-slate-300 mt-0.5">项已超期</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'all' as const, label: `全部在办 (${activeIssues.length})` },
                    { key: 'overdue' as const, label: `红牌超期 (${overdueIssues.length})` },
                    {
                      key: 'unassigned' as const,
                      label: `待分派 (${activeIssues.filter((i) => i.status === '待分派').length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setAlertFilter(f.key)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold ${
                        alertFilter === f.key
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {displayedAlerts.map((iss) => {
                    const dl = getIssueDeadlineInfo(iss);
                    const subs = sortSubTasksNewestFirst(iss.subTasks);
                    const latestLog = sortIssueLogsNewestFirst(iss.logs)[0];
                    return (
                      <div
                        key={iss.id}
                        className={`bg-white rounded-2xl p-3.5 border space-y-2.5 ${
                          dl.state === 'overdue'
                            ? 'border-rose-200 border-l-4 border-l-rose-500'
                            : 'border-slate-200/80 border-l-4 border-l-amber-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              dl.state === 'overdue'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {dl.label}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            主责：{iss.assignedDept || '待分派'}
                          </span>
                        </div>
                        <div className="text-[13px] font-bold text-slate-900 leading-snug">{iss.title}</div>
                        <button
                          onClick={() => setSubPage({ kind: 'project', projectId: iss.projectId })}
                          className="text-[11px] text-gov-600 text-left"
                        >
                          所属项目：{iss.projectName} ›
                        </button>

                        {latestLog && (
                          <div className="bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-2 text-[11px] text-slate-600">
                            <span className="font-semibold text-gov-700">最新留痕</span>
                            <span className="text-slate-400 mx-1">· {latestLog.time.slice(5)}</span>
                            <span className="text-slate-800 font-medium">{latestLog.action}</span>
                          </div>
                        )}

                        {subs.length > 0 && (
                          <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-2.5 space-y-1">
                            <div className="text-[10px] font-bold text-indigo-800 flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" />
                              已派脱敏协办子任务 ({subs.length})
                            </div>
                            {subs.map((st) => (
                              <div key={st.id} className="text-[11px] text-slate-700 flex justify-between">
                                <span className="truncate pr-2">
                                  • {st.targetDept.replace(/^区/, '')}：{st.title}
                                </span>
                                <span className="font-semibold text-indigo-700 shrink-0">{st.status}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            onClick={() => {
                              setUrgeMsg(QUICK_URGE_PRESETS[0]);
                              setSubPage({ kind: 'urge', issueId: iss.id });
                            }}
                            className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            一键催办
                          </button>
                          <button
                            onClick={() => setSubPage({ kind: 'dispatch_subtask', issueId: iss.id })}
                            className="flex-1 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            拆分子任务
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'field' && (
              <form onSubmit={handleFieldSubmit} className="space-y-3 pb-4">
                <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-3 text-[11px] text-gov-800 leading-relaxed">
                  <strong>外勤轻量采集：</strong>
                  地块踏勘一键 GPS 定位 + 拍摄周边实景图，提交后实时点亮领导端「本周新进展」。
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                  <label className="text-xs font-bold text-slate-900 block">1. 选择项目</label>
                  <select
                    value={fieldProjectId}
                    onChange={(e) => setFieldProjectId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 font-medium"
                  >
                    {visibleProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.stage}] {p.projectName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">2. 现场 GPS 定位</span>
                    <button
                      type="button"
                      onClick={handleSimulateGps}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gov-600 text-white text-[11px] font-semibold"
                    >
                      <Compass className="w-3 h-3" />
                      一键定位
                    </button>
                  </div>
                  {fieldGps ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900">
                      <div className="font-semibold">{fieldAddress}</div>
                      <div className="font-mono text-[10px] text-emerald-700">{fieldGps}</div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 bg-slate-50 rounded-xl px-3 py-2">
                      点击右上角自动锁定当前选址坐标
                    </div>
                  )}
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">3. 地块周边实景图</span>
                    <button type="button" onClick={handleUseSamplePhoto} className="text-[11px] font-medium text-gov-600">
                      用示例实拍图
                    </button>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center gap-1 text-slate-500"
                  >
                    <Camera className="w-5 h-5 text-gov-600" />
                    <span className="text-xs font-semibold text-slate-700">
                      {fieldPhotoName || '拍摄或从相册选择现场照片'}
                    </span>
                  </button>
                  {fieldPhotoUrl && (
                    <img src={fieldPhotoUrl} alt="预览" className="w-full h-32 object-cover rounded-xl" />
                  )}
                  <input
                    type="text"
                    value={fieldCaption}
                    onChange={(e) => setFieldCaption(e.target.value)}
                    placeholder="实景备注（周边道路、管网现状等）"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">4. 顺便发一条进展（选填）</span>
                    <select
                      value={fieldStage}
                      onChange={(e) => setFieldStage(e.target.value as ProjectStage | '')}
                      className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <option value="">保持阶段</option>
                      {ALL_PROJECT_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={fieldProgressNote}
                    onChange={(e) => setFieldProgressNote(e.target.value)}
                    placeholder="一句话说明最新节点..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl resize-none"
                  />
                </div>
                <button type="submit" className="w-full py-3 rounded-2xl bg-gov-600 text-white text-xs font-bold">
                  提交并同步至全区平台
                </button>
              </form>
            )}

            {tab === 'brief' && (
              <div className="space-y-3 pb-4">
                {/* 1. 环形饼图：全区 / 重点项目进度健康度（点击直达明细） */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-gov-600" />
                      项目进度健康分布
                    </span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setBriefPieScope('all')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                          briefPieScope === 'all'
                            ? 'bg-white text-gov-700 font-bold shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        全区 ({visibleProjects.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBriefPieScope('key')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                          briefPieScope === 'key'
                            ? 'bg-white text-indigo-700 font-bold shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        重点 ({keyOnlyProjects.length})
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="relative w-24 h-24 shrink-0">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        <circle
                          cx="50"
                          cy="50"
                          r={briefHealthData.radius}
                          fill="none"
                          stroke="#f1f5f9"
                          strokeWidth="12"
                        />
                        {briefHealthData.items.map((seg) =>
                          seg.count > 0 ? (
                            <circle
                              key={seg.key}
                              cx="50"
                              cy="50"
                              r={briefHealthData.radius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="12"
                              strokeDasharray={`${Math.max(0, seg.dashLen - 2)} ${briefHealthData.circumference}`}
                              strokeDashoffset={seg.dashOffset}
                              strokeLinecap="butt"
                            />
                          ) : null
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-slate-900 leading-none">
                          {briefHealthData.total}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-0.5">
                          {briefPieScope === 'key' ? '重点项目' : '在库总数'}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-1.5">
                      {briefHealthData.items.map((seg) => (
                        <button
                          key={seg.key}
                          type="button"
                          onClick={() => {
                            setProgressFilter(seg.targetFilter);
                            setTab('progress');
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-slate-100 text-[11px] transition-colors"
                        >
                          <span className="flex items-center gap-1.5 font-medium text-slate-700">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            {seg.label}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <strong className="text-slate-900">{seg.count} 个</strong>
                            <span className="text-[10px] text-slate-400 w-7 text-right">
                              {seg.pct}%
                            </span>
                            <ChevronRight className="w-3 h-3 text-slate-300" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. 全周期 6 阶段分布：3×2 语义色瓷砖网格（告别千篇一律进度条） */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-gov-600" />
                      全周期 6 阶段分布
                    </span>
                    <span className="text-[10px] text-slate-400">共 {visibleProjects.length} 项</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {stageSummary.map((item) => {
                      const tileStyle: Record<
                        ProjectStage,
                        { bg: string; dot: string; text: string }
                      > = {
                        在谈: { bg: 'bg-slate-50 border-slate-200/80', dot: 'bg-slate-500', text: 'text-slate-700' },
                        签约: { bg: 'bg-sky-50/70 border-sky-200/70', dot: 'bg-sky-500', text: 'text-sky-800' },
                        开工: { bg: 'bg-blue-50/75 border-blue-200/70', dot: 'bg-gov-600', text: 'text-gov-800' },
                        施工: { bg: 'bg-indigo-50/70 border-indigo-200/70', dot: 'bg-indigo-600', text: 'text-indigo-800' },
                        投产: { bg: 'bg-emerald-50/70 border-emerald-200/70', dot: 'bg-emerald-500', text: 'text-emerald-800' },
                        政策兑现: { bg: 'bg-amber-50/75 border-amber-200/80', dot: 'bg-amber-500', text: 'text-amber-900' },
                      };
                      const st = tileStyle[item.stage];
                      return (
                        <button
                          key={item.stage}
                          type="button"
                          onClick={() => {
                            setProgressFilter(item.stage === '政策兑现' ? 'payout' : 'all');
                            setTab('progress');
                          }}
                          className={`rounded-xl border p-2.5 text-left transition-all active:scale-[0.98] ${st.bg}`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                            <span className={`text-[10px] font-semibold ${st.text}`}>
                              {item.stage === '政策兑现' ? '政策兑现' : item.stage}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-0.5">
                            <span className="text-lg font-bold text-slate-900 leading-none">
                              {item.count}
                            </span>
                            <span className="text-[10px] text-slate-500">个</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1 font-medium">
                            {item.invest} 亿元
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. 各招商主体一季度目标：2×2 圆形达成率仪表盘 */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-gov-600" />
                      各招商主体一季度达成率
                    </span>
                    <span className="text-[10px] text-slate-400">4 大主体考核</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {SUBJECT_TARGETS.map((st) => {
                      const pct = Math.min(100, Math.round((st.signedCount / st.quarterTarget) * 100));
                      const ringR = 20;
                      const ringC = 2 * Math.PI * ringR;
                      const ringOffset = ringC * (1 - pct / 100);
                      const ringColor =
                        pct >= 85 ? '#10b981' : pct >= 75 ? '#2563eb' : '#f59e0b';
                      const pctTextColor =
                        pct >= 85
                          ? 'text-emerald-700'
                          : pct >= 75
                          ? 'text-gov-700'
                          : 'text-amber-700';

                      return (
                        <div
                          key={st.subjectType}
                          className="rounded-xl bg-slate-50/80 p-3 border border-slate-200/70 flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900">{st.subjectType}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                                {st.signedCount}/{st.quarterTarget} 项
                              </div>
                            </div>
                            <div className="relative w-12 h-12 shrink-0">
                              <svg viewBox="0 0 50 50" className="w-full h-full -rotate-90">
                                <circle
                                  cx="25"
                                  cy="25"
                                  r={ringR}
                                  fill="none"
                                  stroke="#e2e8f0"
                                  strokeWidth="5"
                                />
                                <circle
                                  cx="25"
                                  cy="25"
                                  r={ringR}
                                  fill="none"
                                  stroke={ringColor}
                                  strokeWidth="5"
                                  strokeDasharray={ringC}
                                  strokeDashoffset={ringOffset}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className={`text-[10px] font-bold ${pctTextColor}`}>
                                  {pct}%
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-[10px] text-slate-500">
                            <span>工{st.industrialCount} · 服{st.serviceCount}</span>
                            <span className="text-indigo-700 font-semibold flex items-center gap-0.5">
                              <Users className="w-2.5 h-2.5" />
                              协{st.collaborativeCount}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. 全区政策兑现申报总览（底部暖色高亮收尾） */}
                <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 text-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Coins className="w-4 h-4" />
                      全区政策兑现申报总览
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20">实时汇总</span>
                  </div>
                  <div className="text-2xl font-bold leading-none">
                    {totalPayoutWan.toLocaleString()}
                    <span className="text-xs font-normal ml-1">万元（{payoutProjects.length} 项在申报）</span>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-white/20">
                    {payoutProjects.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setSubPage({ kind: 'project', projectId: p.id })}
                        className="flex items-center justify-between text-[11px] bg-black/15 rounded-lg px-2.5 py-1.5 cursor-pointer"
                      >
                        <span className="truncate pr-2">{p.projectName}</span>
                        <span className="font-bold shrink-0">
                          {p.policyPayout?.amountWan}万 · {p.policyPayout?.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Tab Bar (hidden on secondary sub-pages & for collaborator single-task mode) */}
      {!subPage && role !== 'collaborator' && (
        <div className="bg-white border-t border-slate-200/90 px-2 pt-1.5 pb-2.5 grid grid-cols-4 shrink-0 z-20">
          {[
            { key: 'progress' as const, label: '进展', icon: TrendingUp, badge: recentProjects.length },
            {
              key: 'alerts' as const,
              label: '预警催办',
              icon: AlertTriangle,
              badge: overdueIssues.length,
              danger: true,
            },
            { key: 'field' as const, label: '现场拍图', icon: Camera },
            { key: 'brief' as const, label: '全区简报', icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors focus:outline-none ${
                  active ? 'text-gov-600' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`absolute -top-1 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold text-white flex items-center justify-center ${
                        item.danger ? 'bg-rose-500' : 'bg-gov-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Photo Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="absolute inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4 text-white"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-slate-900 rounded-2xl overflow-hidden border border-white/15"
          >
            {previewPhoto.imageUrl ? (
              <img src={previewPhoto.imageUrl} alt={previewPhoto.name} className="w-full max-h-72 object-cover" />
            ) : (
              <div
                className={`w-full h-56 bg-gradient-to-br ${
                  PHOTO_GRADIENT[previewPhoto.colorTag] || PHOTO_GRADIENT.blue
                } p-5 flex flex-col justify-between`}
              >
                <span className="text-xs px-2 py-0.5 rounded bg-black/30 self-start">选址现场实景照片</span>
                <div>
                  <div className="text-base font-bold">{previewPhoto.name}</div>
                  {previewPhoto.gps && (
                    <div className="text-xs text-white/80 font-mono mt-1">GPS：{previewPhoto.gps}</div>
                  )}
                </div>
              </div>
            )}
            <div className="p-3.5 text-xs flex items-center justify-between">
              <span>{previewPhoto.caption}</span>
              <button onClick={() => setPreviewPhoto(null)} className="text-blue-300 font-semibold ml-2">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (standalone) {
    return (
      <div className="h-screen overflow-hidden bg-slate-950 sm:bg-gradient-to-br sm:from-slate-900 sm:via-slate-800 sm:to-gov-900 flex items-center justify-center sm:p-4">
        <div className="w-full h-full sm:h-[min(780px,calc(100vh-32px))] sm:w-[392px] sm:rounded-[40px] sm:border-[8px] sm:border-slate-900 sm:shadow-2xl overflow-hidden bg-white">
          {phoneContent}
        </div>
        {onSwitchToDesktop && (
          <button
            onClick={onSwitchToDesktop}
            className="hidden sm:inline-flex fixed top-5 right-5 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-medium backdrop-blur"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            返回 PC 全量平台
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="flex items-center gap-6 max-w-4xl w-full justify-center">
        <div className="w-[388px] h-[min(760px,90vh)] rounded-[42px] border-[9px] border-slate-900 shadow-2xl overflow-hidden bg-white shrink-0 ring-1 ring-white/20">
          {phoneContent}
        </div>

        <div className="hidden lg:flex flex-col w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                <Smartphone className="w-3 h-3" />
                微信小程序 · 全二级页面版
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-1.5">按设备便利性重构移动端</h3>
            </div>
            {onClose && (
              <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100">
              <div className="font-bold text-slate-900">1. 全二级子页面（告别抽屉）</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                项目详情、催办、拆分子任务与协办回执均为全屏二级页，阅读清爽无遮挡。
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
              <div className="font-bold text-slate-900">2. 单子任务保密流转</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                切至「协同(单任务)」体验：仅能看到派发给本局的脱敏任务单，彻底屏蔽项目全流程。
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="font-bold text-slate-900">3. 外勤 GPS 拍图 + 政策简报</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                地块踏勘实时同步 PC 端，领导随时查看本周增量进展与政策兑现资金总额。
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              window.location.hash = '#/mobile';
              if (onClose) onClose();
            }}
            className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            进入独立手机端全屏链接 (#/mobile)
          </button>
        </div>
      </div>
    </div>
  );
};
