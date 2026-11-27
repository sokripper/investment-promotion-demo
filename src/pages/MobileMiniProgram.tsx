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
  MapPin,
  MoreHorizontal,
  Send,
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
  ProjectIssue,
  ProjectRecord,
  ProjectStage,
  UserRole,
} from '../types';
import {
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import { StageBadge } from '../components/StatusBadges';

type MobileTab = 'progress' | 'alerts' | 'field' | 'brief';
type ProgressFilter = 'recent' | 'all' | 'payout' | 'alert';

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

const QUICK_TRANSFER_REASONS = [
  '涉及市政配套与规划验收，需住建局接力办理',
  '涉及环评排放指标核定，转生态环境分局协办',
  '涉及双电源专线增容路由，转国网供电公司落实',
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
    transferIssue,
    submitCollaboratorFeedback,
    addProjectSitePhoto,
    addProjectTimeline,
    showToast,
  } = useDemo();

  const [tab, setTab] = useState<MobileTab>('progress');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('recent');
  const [alertFilter, setAlertFilter] = useState<'all' | 'overdue' | 'unassigned'>('all');
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [tab, detailProjectId]);
  const [previewPhoto, setPreviewPhoto] = useState<{
    name: string;
    caption: string;
    date: string;
    gps?: string;
    imageUrl?: string;
    colorTag: string;
  } | null>(null);

  // Action bottom sheets (urge / transfer / feedback)
  const [urgeTarget, setUrgeTarget] = useState<ProjectIssue | null>(null);
  const [urgeMsg, setUrgeMsg] = useState(QUICK_URGE_PRESETS[0]);

  const [transferTarget, setTransferTarget] = useState<ProjectIssue | null>(null);
  const [transferDept, setTransferDept] = useState(COLLABORATOR_DEPARTMENTS[1]);
  const [transferReason, setTransferReason] = useState(QUICK_TRANSFER_REASONS[0]);

  const [feedbackTarget, setFeedbackTarget] = useState<ProjectIssue | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  // Field capture tab state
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
    const base =
      progressFilter === 'recent'
        ? recentProjects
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

  const detailProject: ProjectRecord | undefined = useMemo(
    () => visibleProjects.find((p) => p.id === detailProjectId),
    [visibleProjects, detailProjectId]
  );

  const detailIssues = useMemo(
    () => (detailProject ? issues.filter((i) => i.projectId === detailProject.id) : []),
    [detailProject, issues]
  );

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
    setDetailProjectId(target.id);
  };

  const rolePills: { key: UserRole; label: string }[] = [
    { key: 'leader', label: '区领导' },
    { key: 'admin', label: '投促统筹' },
    { key: 'investment', label: '招商外勤' },
    { key: 'collaborator', label: '协同部门' },
  ];

  // Core phone viewport content (shared by both standalone #/mobile and desktop preview modal)
  const phoneContent = (
    <div className="flex flex-col h-full bg-[#F5F7FA] text-slate-900 relative overflow-hidden select-none">
      {/* Authentic WeChat Mini-Program Status & Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80 shrink-0 z-20">
        {/* Status Bar (mocked nicely on desktop preview) */}
        <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[11px] font-semibold text-slate-800">
          <span>09:41</span>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
            <span>5G</span>
            <span className="inline-block w-5 h-2.5 rounded-xs border border-slate-700 p-[1px]">
              <span className="block h-full w-4/5 bg-slate-800 rounded-[1px]" />
            </span>
          </div>
        </div>

        {/* WeChat Nav Row + Capsule */}
        <div className="px-3.5 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            {detailProject ? (
              <button
                onClick={() => setDetailProjectId(null)}
                className="p-1 -ml-1 rounded-full hover:bg-slate-100 text-slate-700"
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
                {detailProject ? '项目详情与实景' : '智招通 · 招商助手'}
              </div>
              {!detailProject && (
                <div className="text-[10px] text-slate-400 truncate">
                  微信小程序 · {ROLE_PROFILES[role].name}（{ROLE_PROFILES[role].badge}）
                </div>
              )}
            </div>
          </div>

          {/* Authentic WeChat Mini-Program Capsule */}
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

        {/* Role Quick Switcher Strip (clean, unobtrusive) */}
        {!detailProject && (
          <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {rolePills.map((rp) => {
              const active = role === rp.key;
              return (
                <button
                  key={rp.key}
                  onClick={() => {
                    setRole(rp.key);
                    setDetailProjectId(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all ${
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

      {/* Scrollable Main Content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {/* ================= PROJECT DETAIL SHEET ================= */}
        {detailProject ? (
          <div className="space-y-3 pb-4">
            {/* Hero Summary Card */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <StageBadge stage={detailProject.stage} />
                  {getProjectRecentProgressInfo(detailProject).isRecent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-gov-700 text-[10px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-gov-600 animate-pulse" />
                      本周新进展
                    </span>
                  )}
                  {detailProject.industryCategory && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                      {detailProject.industryCategory}
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400">{detailProject.code}</span>
              </div>

              <h2 className="text-[15px] font-bold text-slate-900 leading-snug">
                {detailProject.projectName}
              </h2>
              <div className="text-xs text-slate-500">
                {detailProject.companyName} · {detailProject.department}（{detailProject.owner}）
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">计划总投资</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {detailProject.investmentAmount} 亿
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">拟用地面积</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {detailProject.plannedLandArea} 亩
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl py-2">
                  <div className="text-[10px] text-slate-400">预计开工</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {detailProject.expectedStartDate.slice(2, 7)}
                  </div>
                </div>
              </div>

              {/* 6-Stage Compact Lifecycle Stepper */}
              <div className="pt-2 border-t border-slate-100">
                <div className="text-[10px] font-semibold text-slate-400 mb-2">全周期推进阶段</div>
                <div className="flex items-center justify-between gap-1">
                  {ALL_PROJECT_STAGES.map((st, idx) => {
                    const currentIdx = ALL_PROJECT_STAGES.indexOf(detailProject.stage);
                    const done = idx < currentIdx;
                    const active = idx === currentIdx;
                    return (
                      <div key={st} className="flex-1 flex flex-col items-center">
                        <div
                          className={`w-full h-1.5 rounded-full ${
                            active
                              ? 'bg-gov-600'
                              : done
                              ? 'bg-emerald-500'
                              : 'bg-slate-200'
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

            {/* Policy Payout Card if Applying */}
            {detailProject.policyPayout?.applying && (
              <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    政策兑现申报中
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900 text-[10px] font-semibold">
                    {detailProject.policyPayout.status}
                  </span>
                </div>
                <div className="text-xs text-amber-800">{detailProject.policyPayout.policyName}</div>
                <div className="text-sm font-bold text-amber-900">
                  拟兑现资金：{detailProject.policyPayout.amountWan.toLocaleString()} 万元
                </div>
              </div>
            )}

            {/* Latest Progress Highlight */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gov-600" />
                  推进动态（最近 {detailProject.timeline.length} 条）
                </span>
              </div>
              <div className="space-y-2.5">
                {[...detailProject.timeline].reverse().map((tl, idx) => (
                  <div
                    key={tl.id}
                    className={`rounded-xl p-3 border ${
                      idx === 0
                        ? 'bg-blue-50/60 border-blue-200/80'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{tl.title}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{tl.date}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {tl.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Site Location + Real Surrounding Photos Gallery */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gov-600" />
                  选址定位与周边实景
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {detailProject.location.lng.toFixed(3)}°E, {detailProject.location.lat.toFixed(3)}°N
                </span>
              </div>
              <div className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                {detailProject.location.address}
              </div>

              {detailProject.sitePhotos.length === 0 ? (
                <div className="text-center py-4 text-[11px] text-slate-400 bg-slate-50 rounded-xl">
                  暂未上传现场实景图 · 可在「现场拍图」补充上传
                </div>
              ) : (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {detailProject.sitePhotos.map((ph, i) => (
                    <div
                      key={i}
                      onClick={() => setPreviewPhoto(ph)}
                      className="w-44 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer active:scale-[0.98] transition-transform"
                    >
                      {ph.imageUrl ? (
                        <img
                          src={ph.imageUrl}
                          alt={ph.name}
                          className="w-full h-24 object-cover"
                        />
                      ) : (
                        <div
                          className={`w-full h-24 bg-gradient-to-br ${
                            PHOTO_GRADIENT[ph.colorTag] || PHOTO_GRADIENT.blue
                          } p-2.5 flex flex-col justify-between text-white`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/25 backdrop-blur-xs">
                              现场实景
                            </span>
                            <ImageIcon className="w-3.5 h-3.5 text-white/80" />
                          </div>
                          <div className="text-[10px] font-semibold line-clamp-1">{ph.name}</div>
                        </div>
                      )}
                      <div className="p-2">
                        <div className="text-[11px] font-medium text-slate-800 line-clamp-1">
                          {ph.caption}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-between">
                          <span>{ph.date}</span>
                          <span className="text-gov-600">放大 ›</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Blockers on this Project */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="text-xs font-bold text-slate-900">
                关联卡点与协同（{detailIssues.length}）
              </div>
              {detailIssues.length === 0 ? (
                <div className="text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  当前推进健康，无未闭环卡点
                </div>
              ) : (
                <div className="space-y-2">
                  {detailIssues.map((iss) => {
                    const dl = getIssueDeadlineInfo(iss);
                    return (
                      <div
                        key={iss.id}
                        className={`rounded-xl p-3 border ${
                          dl.state === 'overdue'
                            ? 'bg-rose-50/60 border-rose-200'
                            : 'bg-slate-50 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 leading-snug">
                            {iss.title}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                              dl.state === 'overdue'
                                ? 'bg-rose-100 text-rose-700'
                                : dl.state === 'closed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {dl.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          责任单位：{iss.assignedDept || '待分派'} · 已催办 {iss.urgeCount} 次
                        </div>
                        {iss.status !== '已闭环' && (
                          <div className="flex items-center gap-2 mt-2.5">
                            {(role === 'leader' || role === 'admin') && (
                              <>
                                <button
                                  onClick={() => {
                                    setUrgeTarget(iss);
                                    setUrgeMsg(QUICK_URGE_PRESETS[0]);
                                  }}
                                  className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                                >
                                  一键催办
                                </button>
                                <button
                                  onClick={() => {
                                    setTransferTarget(iss);
                                    setTransferDept(
                                      COLLABORATOR_DEPARTMENTS.find((d) => d !== iss.assignedDept) ||
                                        COLLABORATOR_DEPARTMENTS[1]
                                    );
                                  }}
                                  className="flex-1 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold"
                                >
                                  跨部门流转
                                </button>
                              </>
                            )}
                            {role === 'collaborator' && (
                              <button
                                onClick={() => {
                                  setFeedbackTarget(iss);
                                  setFeedbackText('');
                                }}
                                className="flex-1 py-1.5 rounded-lg bg-gov-600 text-white text-[11px] font-semibold"
                              >
                                在线回复办理意见
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* ================= TAB 1: 本周进展速览 ================= */}
            {tab === 'progress' && (
              <div className="space-y-3 pb-3">
                {/* Compact Executive Pulse Strip (3 High-Signal Numbers) */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setProgressFilter('recent')}
                    className={`rounded-2xl p-2.5 text-left border transition-all ${
                      progressFilter === 'recent'
                        ? 'bg-gov-600 text-white border-gov-600 shadow-xs'
                        : 'bg-white text-slate-900 border-slate-200/80'
                    }`}
                  >
                    <div
                      className={`text-[10px] ${
                        progressFilter === 'recent' ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      本周有进展
                    </div>
                    <div className="text-lg font-bold leading-tight mt-0.5">
                      {recentProjects.length}
                      <span className="text-[11px] font-normal opacity-80">
                        /{visibleProjects.length}
                      </span>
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
                    <div
                      className={`text-[10px] ${
                        progressFilter === 'payout' ? 'text-amber-50' : 'text-amber-700'
                      }`}
                    >
                      政策兑现申报
                    </div>
                    <div className="text-sm font-bold leading-tight mt-1">
                      {(totalPayoutWan / 100).toFixed(1)}
                      <span className="text-[10px] font-normal ml-0.5">百万</span>
                    </div>
                  </button>
                </div>

                {/* Horizontal Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { key: 'recent' as const, label: `仅看本周有进展 (${recentProjects.length})` },
                    { key: 'all' as const, label: `全部项目 (${visibleProjects.length})` },
                    { key: 'alert' as const, label: `有卡点 (${alertProjects.length})` },
                    { key: 'payout' as const, label: `政策兑现 (${payoutProjects.length})` },
                  ].map((f) => {
                    const active = progressFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        onClick={() => setProgressFilter(f.key)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                {/* Clean Readable Mobile Project Cards */}
                <div className="space-y-2.5">
                  {displayedProjects.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200/70">
                      当前筛选条件下暂无项目
                    </div>
                  ) : (
                    displayedProjects.map((p) => {
                      const recent = getProjectRecentProgressInfo(p);
                      const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                      return (
                        <div
                          key={p.id}
                          onClick={() => setDetailProjectId(p.id)}
                          className={`bg-white rounded-2xl p-3.5 border active:scale-[0.99] transition-all cursor-pointer space-y-2 ${
                            indicator === '问题超期'
                              ? 'border-rose-200/90 shadow-2xs'
                              : recent.isRecent
                              ? 'border-blue-200/80 shadow-2xs'
                              : 'border-slate-200/80'
                          }`}
                        >
                          {/* Top Row */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <StageBadge stage={p.stage} />
                              {recent.isRecent && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-gov-700 text-[10px] font-semibold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-gov-600" />
                                  本周更新
                                </span>
                              )}
                              {p.isCollaborative && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-medium">
                                  联合协同
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-bold text-slate-800 shrink-0">
                              {p.investmentAmount}亿
                            </span>
                          </div>

                          {/* Title */}
                          <div className="text-[14px] font-bold text-slate-900 leading-snug">
                            {p.projectName}
                          </div>

                          {/* Latest Incremental Progress Highlight */}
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

                          {/* Policy Payout Strip if applying */}
                          {p.policyPayout?.applying && (
                            <div className="flex items-center justify-between text-[11px] bg-amber-50/80 text-amber-900 px-2.5 py-1.5 rounded-lg">
                              <span className="font-medium flex items-center gap-1">
                                <Coins className="w-3 h-3 text-amber-600" />
                                政策兑现申报：{p.policyPayout.amountWan}万
                              </span>
                              <span className="text-[10px] font-semibold">
                                {p.policyPayout.status}
                              </span>
                            </div>
                          )}

                          {/* Bottom Metadata */}
                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[11px]">
                            <div className="flex items-center gap-2">
                              {indicator === '问题超期' ? (
                                <span className="text-rose-600 font-semibold flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  超期卡点 ({activeCount})
                                </span>
                              ) : indicator === '存在问题' ? (
                                <span className="text-amber-700 font-medium flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  协同中 ({activeCount})
                                </span>
                              ) : (
                                <span className="text-emerald-700 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  推进健康
                                </span>
                              )}
                              {p.sitePhotos.length > 0 && (
                                <span className="text-slate-400 flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3" />
                                  {p.sitePhotos.length}图
                                </span>
                              )}
                            </div>
                            <span className="text-gov-600 font-medium flex items-center">
                              看实景与详情
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ================= TAB 2: 预警与跨部门催办 ================= */}
            {tab === 'alerts' && (
              <div className="space-y-3 pb-3">
                <div className="bg-gradient-to-r from-slate-900 to-gov-900 rounded-2xl p-3.5 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <BellRing className="w-3.5 h-3.5 text-rose-400" />
                      今日预警与督办提醒
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      外出随时一键催办，支持跨职能部门转派流转
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-rose-400 leading-none">
                      {overdueIssues.length}
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5">项已超期</div>
                  </div>
                </div>

                {/* Filter Pills */}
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

                {/* WeChat Notification-Style Issue Cards */}
                <div className="space-y-2.5">
                  {displayedAlerts.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200/80">
                      <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                      当前无待处理预警事项
                    </div>
                  ) : (
                    displayedAlerts.map((iss) => {
                      const dl = getIssueDeadlineInfo(iss);
                      const transferLogs = iss.logs.filter((l) => l.action.includes('跨部门流转'));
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
                              {iss.category} · 催办 {iss.urgeCount} 次
                            </span>
                          </div>

                          <div>
                            <div className="text-[13px] font-bold text-slate-900 leading-snug">
                              {iss.title}
                            </div>
                            <button
                              onClick={() => setDetailProjectId(iss.projectId)}
                              className="text-[11px] text-gov-600 mt-1 text-left hover:underline"
                            >
                              所属项目：{iss.projectName} ›
                            </button>
                          </div>

                          <div className="bg-slate-50 rounded-xl px-3 py-2 text-[11px] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">当前责任单位</span>
                              <span className="font-semibold text-slate-900">
                                {iss.assignedDept || '待投促中心分派'}
                              </span>
                            </div>
                            {transferLogs.length > 0 && (
                              <div className="text-[10px] text-indigo-700 pt-1 border-t border-slate-200/70">
                                流转记录：{transferLogs[transferLogs.length - 1].action}
                              </div>
                            )}
                          </div>

                          {/* One-tap Action Row */}
                          <div className="flex items-center gap-2 pt-0.5">
                            {role === 'collaborator' ? (
                              <>
                                <button
                                  onClick={() => {
                                    setFeedbackTarget(iss);
                                    setFeedbackText('');
                                  }}
                                  className="flex-1 py-2 rounded-xl bg-gov-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  在线回复意见
                                </button>
                                <button
                                  onClick={() => {
                                    setTransferTarget(iss);
                                    setTransferDept(
                                      COLLABORATOR_DEPARTMENTS.find((d) => d !== iss.assignedDept) ||
                                        COLLABORATOR_DEPARTMENTS[1]
                                    );
                                  }}
                                  className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center gap-1"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                  转交他局
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => {
                                    setUrgeTarget(iss);
                                    setUrgeMsg(QUICK_URGE_PRESETS[0]);
                                  }}
                                  className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                                >
                                  <BellRing className="w-3.5 h-3.5" />
                                  一键催办
                                </button>
                                <button
                                  onClick={() => {
                                    setTransferTarget(iss);
                                    setTransferDept(
                                      COLLABORATOR_DEPARTMENTS.find((d) => d !== iss.assignedDept) ||
                                        COLLABORATOR_DEPARTMENTS[1]
                                    );
                                  }}
                                  className="flex-1 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center justify-center gap-1"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                  跨部门流转
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ================= TAB 3: 外勤选址定位与拍图 ================= */}
            {tab === 'field' && (
              <form onSubmit={handleFieldSubmit} className="space-y-3 pb-4">
                <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-3 text-[11px] text-gov-800 leading-relaxed">
                  <strong>手机端专属轻采集：</strong>
                  外勤踏勘地块时直接定位 + 拍周边实景图，或发一条最新进展，提交后自动点亮领导端「本周新进展」。复杂完整立项表请在 PC 端填报。
                </div>

                {/* Pick Project */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                  <label className="text-xs font-bold text-slate-900 block">1. 选择跟进项目</label>
                  <select
                    value={fieldProjectId}
                    onChange={(e) => setFieldProjectId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-medium"
                  >
                    {visibleProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.stage}] {p.projectName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* GPS Location */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">2. 现场选址 GPS 定位</span>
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
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900 space-y-0.5">
                      <div className="font-semibold flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-600" />
                        {fieldAddress}
                      </div>
                      <div className="font-mono text-[10px] text-emerald-700">坐标：{fieldGps}</div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 bg-slate-50 rounded-xl px-3 py-2.5">
                      点击右上角「一键定位」自动获取当前选址经纬度与地块位置
                    </div>
                  )}
                </div>

                {/* Camera / Site Photo */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">3. 拍摄 / 上传地块周边实景</span>
                    <button
                      type="button"
                      onClick={handleUseSamplePhoto}
                      className="text-[11px] font-medium text-gov-600"
                    >
                      用示例实拍图
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:border-gov-400 flex flex-col items-center justify-center gap-1.5 text-slate-500"
                  >
                    <Camera className="w-6 h-6 text-gov-600" />
                    <span className="text-xs font-semibold text-slate-700">
                      {fieldPhotoName ? `已选：${fieldPhotoName}` : '调用相机拍摄 / 从相册选择'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      支持上传地块现状、周边道路、水电气接口实景
                    </span>
                  </button>

                  {fieldPhotoUrl && (
                    <img
                      src={fieldPhotoUrl}
                      alt="现场实景预览"
                      className="w-full h-36 object-cover rounded-xl border border-slate-200"
                    />
                  )}

                  <input
                    type="text"
                    value={fieldCaption}
                    onChange={(e) => setFieldCaption(e.target.value)}
                    placeholder="照片备注（如：地块南侧主干道及周边配套现状）"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>

                {/* Optional 1-line progress update */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">4. 同步一条最新进展（选填）</span>
                    <select
                      value={fieldStage}
                      onChange={(e) => setFieldStage(e.target.value as ProjectStage | '')}
                      className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <option value="">保持原阶段</option>
                      {ALL_PROJECT_STAGES.map((st) => (
                        <option key={st} value={st}>
                          推进至：{st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={fieldProgressNote}
                    onChange={(e) => setFieldProgressNote(e.target.value)}
                    placeholder="一句话说明最新进展（提交后自动点亮「本周新进展」）"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-gov-600 text-white text-xs font-bold shadow-sm hover:bg-gov-700"
                >
                  提交并实时同步至全区平台
                </button>
              </form>
            )}

            {/* ================= TAB 4: 全区简报（手机竖屏极简数据） ================= */}
            {tab === 'brief' && (
              <div className="space-y-3 pb-4">
                {/* Policy Payout Executive Card */}
                <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 text-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Coins className="w-4 h-4" />
                      全区政策兑现申报总览
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20">
                      实时汇总
                    </span>
                  </div>
                  <div className="flex items-baseline gap-4">
                    <div>
                      <div className="text-2xl font-bold leading-none">
                        {totalPayoutWan.toLocaleString()}
                        <span className="text-xs font-normal ml-1">万元</span>
                      </div>
                      <div className="text-[10px] text-amber-100 mt-1">
                        当前 {payoutProjects.length} 个项目正在申报政策兑现
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-white/20">
                    {payoutProjects.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setDetailProjectId(p.id)}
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

                {/* 6-Stage Full Lifecycle Breakdown */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-gov-600" />
                      全周期 6 阶段分布（共 {visibleProjects.length} 项）
                    </span>
                  </div>
                  <div className="space-y-2">
                    {stageSummary.map((item) => (
                      <div key={item.stage} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">{item.stage}</span>
                          <span className="text-slate-500">
                            <strong className="text-slate-900">{item.count}</strong> 个 ·{' '}
                            {item.invest} 亿元
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${item.widthPct}%` }}
                            className={`h-full rounded-full ${
                              item.stage === '政策兑现'
                                ? 'bg-amber-500'
                                : item.stage === '投产'
                                ? 'bg-emerald-500'
                                : item.stage === '施工' || item.stage === '开工'
                                ? 'bg-gov-600'
                                : 'bg-sky-500'
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subject Targets Leaderboard (产业办 / 街道 / 平台 / 驻点) */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-gov-600" />
                      各招商主体一季度签约进度
                    </span>
                    <span className="text-[10px] text-slate-400">工业 / 服务业 / 协同</span>
                  </div>

                  <div className="space-y-2.5">
                    {SUBJECT_TARGETS.map((st) => {
                      const pct = Math.min(100, Math.round((st.signedCount / st.quarterTarget) * 100));
                      return (
                        <div
                          key={st.subjectType}
                          className="rounded-xl bg-slate-50 p-2.5 border border-slate-100 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">
                              {st.subjectType}
                              <span className="text-[10px] font-normal text-slate-400 ml-1.5">
                                {st.unitName}
                              </span>
                            </span>
                            <span className="font-bold text-gov-700 shrink-0">
                              {st.signedCount}/{st.quarterTarget} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-gov-600 rounded-full"
                            />
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">
                              工业 {st.industrialCount}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">
                              服务业 {st.serviceCount}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium flex items-center gap-0.5">
                              <Users className="w-2.5 h-2.5" />
                              联合协同 {st.collaborativeCount}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* "1 + 小1" Device Positioning Tip */}
                <div className="rounded-2xl bg-slate-100/90 border border-slate-200 p-3 text-[11px] text-slate-500 leading-relaxed">
                  💡 <strong>端侧分工提示（1 + 小1）：</strong>
                  手机小程序聚焦「随时看进展、盯红牌预警、一键催办流转、外勤拍图定位」；完整项目上报、全盘甘特图与开会一键导出正式表格，请在 PC / 平板网页端操作。
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Authentic Mobile Bottom Tab Bar */}
      {!detailProject && (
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
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ================= MOBILE BOTTOM SHEET: 一键催办 ================= */}
      {urgeTarget && (
        <div className="absolute inset-0 z-40 bg-slate-900/50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-rose-600" />
                微信一键催办
              </span>
              <button onClick={() => setUrgeTarget(null)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5">
              <div className="font-semibold text-slate-900">{urgeTarget.title}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                接收单位：{urgeTarget.assignedDept || '待分派'}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">点选快捷催办语（免打字）：</div>
              {QUICK_URGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  onClick={() => setUrgeMsg(preset)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition-colors ${
                    urgeMsg === preset
                      ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                urgeIssue(urgeTarget.id, urgeMsg);
                setUrgeTarget(null);
              }}
              className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              发送催办并记录留痕
            </button>
          </div>
        </div>
      )}

      {/* ================= MOBILE BOTTOM SHEET: 跨部门流转 ================= */}
      {transferTarget && (
        <div className="absolute inset-0 z-40 bg-slate-900/50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
                跨职能部门流转
              </span>
              <button onClick={() => setTransferTarget(null)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs bg-indigo-50/70 border border-indigo-200/80 rounded-xl p-2.5">
              <div className="font-semibold text-slate-900">{transferTarget.title}</div>
              <div className="text-[11px] text-indigo-700 mt-1">
                当前责任单位：{transferTarget.assignedDept || '未分派'} → 流转至下方目标部门
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                选择流转接收职能部门
              </label>
              <select
                value={transferDept}
                onChange={(e) => setTransferDept(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 font-medium"
              >
                {COLLABORATOR_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">流转原因说明：</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TRANSFER_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTransferReason(r)}
                    className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] border ${
                      transferReason === r
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                transferIssue(transferTarget.id, transferDept, transferReason);
                setTransferTarget(null);
              }}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              确认流转至「{transferDept}」
            </button>
          </div>
        </div>
      )}

      {/* ================= MOBILE BOTTOM SHEET: 协同在线回复 ================= */}
      {feedbackTarget && (
        <div className="absolute inset-0 z-40 bg-slate-900/50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">协同部门在线回复</span>
              <button onClick={() => setFeedbackTarget(null)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs font-semibold text-slate-800">{feedbackTarget.title}</div>
            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="输入当前办理进展与预计办结节点..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl resize-none"
            />
            <button
              onClick={() => {
                submitCollaboratorFeedback(
                  feedbackTarget.id,
                  feedbackText.trim() || '已完成现场核查，正按绿色通道加快审批，预计本周内出具批复。',
                  '手机端现场佐证照片.jpg'
                );
                setFeedbackTarget(null);
              }}
              className="w-full py-2.5 rounded-xl bg-gov-600 text-white text-xs font-bold"
            >
              提交回复并通知项目提交人
            </button>
          </div>
        </div>
      )}

      {/* ================= FULL PHOTO LIGHTBOX ================= */}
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
              <img
                src={previewPhoto.imageUrl}
                alt={previewPhoto.name}
                className="w-full max-h-72 object-cover"
              />
            ) : (
              <div
                className={`w-full h-56 bg-gradient-to-br ${
                  PHOTO_GRADIENT[previewPhoto.colorTag] || PHOTO_GRADIENT.blue
                } p-5 flex flex-col justify-between`}
              >
                <span className="text-xs px-2 py-0.5 rounded bg-black/30 self-start">
                  选址现场实景照片
                </span>
                <div>
                  <div className="text-base font-bold">{previewPhoto.name}</div>
                  {previewPhoto.gps && (
                    <div className="text-xs text-white/80 font-mono mt-1">
                      GPS：{previewPhoto.gps}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="p-3.5 space-y-1">
              <div className="text-xs font-semibold">{previewPhoto.caption}</div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>拍摄日期：{previewPhoto.date}</span>
                <button
                  onClick={() => setPreviewPhoto(null)}
                  className="text-blue-300 font-semibold"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Standalone full-screen route (#/mobile)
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

  // Modal Preview inside PC Desktop Web App (Phone Frame + Side "1+小1" Architecture Explainer)
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="flex items-center gap-6 max-w-4xl w-full justify-center">
        {/* Realistic iPhone / WeChat Mini-Program Frame */}
        <div className="w-[388px] h-[760px] max-h-[90vh] rounded-[42px] border-[9px] border-slate-900 shadow-2xl overflow-hidden bg-white shrink-0 ring-1 ring-white/20">
          {phoneContent}
        </div>

        {/* Right Side Explainer Card (hidden on narrow screens) */}
        <div className="hidden lg:flex flex-col w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                <Smartphone className="w-3 h-3" />
                微信小程序 · 「1 + 小1」模式
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-1.5">
                按设备便利性重构移动端
              </h3>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            绝不把 PC 大表硬塞进手机屏幕，而是只迁移<strong>手机端最好读、最顺手</strong>的 4 类高频动作，微信下拉即用，彻底解决旧 App 安卓/苹果不兼容问题：
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100">
              <div className="font-bold text-slate-900">1. 进展速览（默认只看本周更新）</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                百个项目自动标亮本周增量进展，点开直看选址实景图与 6 阶段进度。
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
              <div className="font-bold text-slate-900">2. 预警催办 & 跨部门流转</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                微信消息卡片式提醒，外出途中一键点选话术催办或跨职能局转派。
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="font-bold text-slate-900">3. 外勤 GPS 定位 + 现场拍图</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                发挥手机天然优势，地块踏勘随手定位拍实景，实时同步至 PC 平台。
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
              <div className="font-bold text-slate-900">4. 全区简报（政策兑现 + 考核）</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                一眼看清全区政策兑现申报资金、6 阶段分布与各主体一季度进度。
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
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
            <div className="text-[10px] text-slate-400 text-center">
              手机端所有催办、流转、拍图操作与 PC 端实时互通
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
