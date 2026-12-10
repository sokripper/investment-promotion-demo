import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Camera,
  Clock,
  Coins,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  MapPin,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, INDUSTRIES, REGIONS } from '../data/mockData';
import {
  ALL_PROJECT_STAGES,
  IssueIndicator,
  ListStatus,
  ProjectIssue,
  ProjectLevel,
  ProjectRecord,
  ProjectStage,
} from '../types';
import {
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleProjects,
} from '../utils/helpers';
import {
  DeadlineBadge,
  IssueIndicatorBadge,
  IssueWorkflowBadge,
  ListStatusBadge,
  ProjectLevelBadge,
  StageBadge,
} from '../components/StatusBadges';
import { ParkMapPicker } from '../components/ParkMapPicker';
import { getProjectStagnationDays } from '../utils/aiEngine';
import { MeetingExportModal } from '../components/MeetingExportModal';

const PHOTO_GRADIENT: Record<string, string> = {
  blue: 'from-sky-500 via-blue-600 to-indigo-700',
  emerald: 'from-emerald-500 via-teal-600 to-cyan-700',
  amber: 'from-amber-500 via-orange-500 to-rose-600',
  indigo: 'from-indigo-500 via-blue-600 to-slate-800',
  teal: 'from-teal-500 via-emerald-600 to-sky-700',
};

export const ProjectLibraryPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const {
    role,
    profile,
    projects,
    issues,
    selectedProjectId,
    setSelectedProjectId,
    addProjectTimeline,
    addProjectSitePhoto,
    createIssue,
    openIssueAction,
    openProjectResearch,
    projectListPresetFilter,
    clearProjectListPresetFilter,
    setActiveNav,
    isAgentEnabled,
  } = useDemo();

  const [keyword, setKeyword] = useState('');
  const [levelFilter, setLevelFilter] = useState<'全部' | ProjectLevel>('全部');
  const [regionFilter, setRegionFilter] = useState('全部');
  const [industryFilter, setIndustryFilter] = useState('全部');
  const [stageFilter, setStageFilter] = useState<string>('全部');
  const [indicatorFilter, setIndicatorFilter] = useState<string>('全部');
  const [onlyRecent, setOnlyRecent] = useState(false);
  const [onlyPayout, setOnlyPayout] = useState(false);
  const [drilldownLabel, setDrilldownLabel] = useState<string | null>(null);
  const [showMeetingExport, setShowMeetingExport] = useState(false);

  // 响应首页饼图/汇总卡片的下钻跳转，自动同步筛选条件
  useEffect(() => {
    if (!projectListPresetFilter) return;
    setKeyword('');
    setRegionFilter('全部');
    setIndustryFilter('全部');
    setOnlyRecent(false);
    setOnlyPayout(false);
    setLevelFilter(projectListPresetFilter.level || '全部');
    setStageFilter(projectListPresetFilter.stage || '全部');
    setIndicatorFilter(projectListPresetFilter.indicator || '全部');
    setDrilldownLabel(projectListPresetFilter.label || '首页饼图筛选明细');
  }, [projectListPresetFilter]);

  const resetAllFilters = () => {
    setKeyword('');
    setLevelFilter('全部');
    setRegionFilter('全部');
    setIndustryFilter('全部');
    setStageFilter('全部');
    setIndicatorFilter('全部');
    setOnlyRecent(false);
    setOnlyPayout(false);
    setDrilldownLabel(null);
    clearProjectListPresetFilter();
  };

  // Secondary Page Modals
  const [showAddTimeline, setShowAddTimeline] = useState(false);
  const [tlStage, setTlStage] = useState<ProjectStage>('签约');
  const [tlListStatus, setTlListStatus] = useState<ListStatus>('正常');
  const [tlTitle, setTlTitle] = useState('');
  const [tlDesc, setTlDesc] = useState('');
  const [tlAttachName, setTlAttachName] = useState('');
  const tlFileRef = useRef<HTMLInputElement>(null);

  const [showQuickIssue, setShowQuickIssue] = useState(false);
  const [qIssueTitle, setQIssueTitle] = useState('');
  const [qIssueCat, setQIssueCat] = useState<ProjectIssue['category']>('征地拆迁');
  const [qIssueDesc, setQIssueDesc] = useState('');

  const photoFileRef = useRef<HTMLInputElement>(null);

  const approvedScopedProjects = useMemo(() => {
    const visible = getVisibleProjects(projects, issues, role, profile.department);
    return visible.filter((p) => p.auditStatus === '已入库');
  }, [projects, issues, role, profile.department]);

  const recentCount = useMemo(
    () => approvedScopedProjects.filter((p) => getProjectRecentProgressInfo(p).isRecent).length,
    [approvedScopedProjects]
  );

  const payoutCount = useMemo(
    () => approvedScopedProjects.filter((p) => p.policyPayout?.applying).length,
    [approvedScopedProjects]
  );

  const filteredProjects = useMemo(() => {
    return approvedScopedProjects.filter((p) => {
      const { indicator } = getProjectIssueIndicator(p.id, issues);
      const level: ProjectLevel =
        p.projectLevel || (p.investmentAmount >= 15 ? '重点项目' : '一般项目');
      if (onlyRecent && !getProjectRecentProgressInfo(p).isRecent) return false;
      if (onlyPayout && !p.policyPayout?.applying) return false;
      if (levelFilter !== '全部' && level !== levelFilter) return false;
      if (regionFilter !== '全部' && p.region !== regionFilter) return false;
      if (industryFilter !== '全部' && p.industryType !== industryFilter) return false;
      if (stageFilter !== '全部' && p.stage !== stageFilter) return false;
      if (indicatorFilter === '异常') {
        if (indicator === '正常推进') return false;
      } else if (indicatorFilter !== '全部' && indicator !== indicatorFilter) {
        return false;
      }
      if (keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        return (
          p.projectName.toLowerCase().includes(kw) ||
          p.companyName.toLowerCase().includes(kw) ||
          p.code.toLowerCase().includes(kw) ||
          p.department.toLowerCase().includes(kw)
        );
      }
      return true;
    });
  }, [
    approvedScopedProjects,
    issues,
    onlyRecent,
    onlyPayout,
    levelFilter,
    regionFilter,
    industryFilter,
    stageFilter,
    indicatorFilter,
    keyword,
  ]);

  const activeProject: ProjectRecord | undefined = useMemo(
    () => approvedScopedProjects.find((p) => p.id === selectedProjectId),
    [approvedScopedProjects, selectedProjectId]
  );

  const activeProjectIssues = useMemo(
    () => (activeProject ? issues.filter((i) => i.projectId === activeProject.id) : []),
    [activeProject, issues]
  );

  const handleAddTimelineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !tlTitle.trim()) return;
    addProjectTimeline(
      activeProject.id,
      {
        date: DEMO_TODAY,
        stage: tlStage,
        title: tlTitle.trim(),
        description: tlDesc.trim() || '更新项目最新推进节点。',
        attachments: tlAttachName.trim()
          ? [{ name: tlAttachName.trim(), type: 'protocol', size: '2.4MB' }]
          : [],
      },
      tlListStatus
    );
    setShowAddTimeline(false);
    setTlTitle('');
    setTlDesc('');
    setTlAttachName('');
  };

  const handleQuickIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !qIssueTitle.trim()) return;
    createIssue({
      projectId: activeProject.id,
      title: qIssueTitle.trim(),
      category: qIssueCat,
      description: qIssueDesc.trim() || qIssueTitle.trim(),
      evidenceFiles: ['现场卡点佐证材料.pdf'],
    });
    setShowQuickIssue(false);
    setQIssueTitle('');
    setQIssueDesc('');
  };

  const handleSitePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeProject) return;
    addProjectSitePhoto(activeProject.id, {
      name: file.name,
      caption: `现场选址及周边环境实拍（${profile.name} 上传）`,
      date: DEMO_TODAY,
      colorTag: 'blue',
      gps: `${activeProject.location.lng.toFixed(4)}°E, ${activeProject.location.lat.toFixed(4)}°N`,
      imageUrl: URL.createObjectURL(file),
    });
    e.target.value = '';
  };

  // ==================== FULL-SCREEN SECONDARY SUB-PAGE (NO DRAWER!) ====================
  if (activeProject) {
    const recentInfo = getProjectRecentProgressInfo(activeProject);
    const { indicator, activeCount } = getProjectIssueIndicator(activeProject.id, issues);
    const currentStageIdx = ALL_PROJECT_STAGES.indexOf(activeProject.stage);

    return (
      <div className="space-y-4">
        {/* Crisp Secondary Page Top Back Bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSelectedProjectId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回项目库
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-400">{activeProject.code}</span>
                <ProjectLevelBadge level={activeProject.projectLevel} />
                <StageBadge stage={activeProject.stage} />
                {recentInfo.isRecent && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-gov-700 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-gov-600 animate-pulse" />
                    本周有新进展
                  </span>
                )}
                <IssueIndicatorBadge indicator={indicator} count={activeCount} />
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                {activeProject.projectName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => openProjectResearch(activeProject.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI 企业研判
            </button>
            {(role === 'admin' || role === 'investment') && (
              <>
                <button
                  onClick={() => {
                    setTlStage(activeProject.stage);
                    setTlListStatus(activeProject.listStatus);
                    setShowAddTimeline(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  追加推进进展
                </button>
                <button
                  onClick={() => setShowQuickIssue(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  登记卡点
                </button>
              </>
            )}
          </div>
        </div>

        {/* 6-Stage Full-Cycle Visual Progress Bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-4">
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="font-bold text-slate-900">全周期 6 阶段推进进度</span>
            <span className="text-slate-500">
              {activeProject.industryCategory || '工业'} · {activeProject.subjectType || '产业办'} · {activeProject.department}（{activeProject.owner}）
              {activeProject.isCollaborative && (
                <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                  联合协同：{(activeProject.collaborativeUnits || []).join('、')}
                </span>
              )}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {ALL_PROJECT_STAGES.map((st, idx) => {
              const done = idx < currentStageIdx;
              const active = idx === currentStageIdx;
              return (
                <div key={st} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full ${
                      active ? 'bg-gov-600' : done ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                  <div
                    className={`text-xs text-center ${
                      active
                        ? 'font-bold text-gov-700'
                        : done
                        ? 'font-semibold text-emerald-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {idx + 1}. {st}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Two-Column One-Screen Full Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Key Info + Policy Payout + Location & Surrounding Photos */}
          <div className="lg:col-span-7 space-y-4">
            {/* Key Numbers + Basic Info */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">计划总投资</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {activeProject.investmentAmount} 亿元
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">拟用地规模</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {activeProject.plannedLandArea} 亩
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">预计开工</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {activeProject.expectedStartDate}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">预计投产</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {activeProject.expectedProductionDate}
                  </div>
                </div>
              </div>

              {activeProject.policyPayout?.applying && (
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-amber-950 flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-amber-600" />
                      政策兑现申报中：{activeProject.policyPayout.policyName}
                    </div>
                    <div className="text-amber-800">
                      拟兑现资金：
                      <strong className="text-sm text-amber-950">
                        {activeProject.policyPayout.amountWan.toLocaleString()} 万元
                      </strong>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-200/70 text-amber-950 font-bold">
                    {activeProject.policyPayout.status}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <strong className="text-slate-900">{activeProject.companyName}</strong>
                </div>
                <div>信用代码：<strong className="font-mono text-slate-800">{activeProject.creditCode}</strong></div>
                <div>联系人：<strong className="text-slate-800">{activeProject.contactName}（{activeProject.contactPhone}）</strong></div>
                <div>项目来源：<strong className="text-slate-800">{activeProject.source}</strong></div>
              </div>

              <div className="text-xs space-y-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-semibold text-slate-800">建设内容：</span>
                  <span className="text-slate-600">{activeProject.constructionContent}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-slate-50">
                    <span className="text-slate-400">用水：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.water}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <span className="text-slate-400">用电：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.electricity}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <span className="text-slate-400">用气：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.gas}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Site Location + Surrounding Real Photos Gallery */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-gov-600" />
                    选址定位与地块周边实景照片
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeProject.location.address}（{activeProject.location.lng.toFixed(4)}°E,{' '}
                    {activeProject.location.lat.toFixed(4)}°N）
                  </p>
                </div>
                {(role === 'admin' || role === 'investment') && (
                  <div>
                    <input
                      ref={photoFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSitePhotoUpload}
                      className="hidden"
                    />
                    <button
                      onClick={() => photoFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Camera className="w-3.5 h-3.5 text-gov-600" />
                      上传周边实景图
                    </button>
                  </div>
                )}
              </div>

              <ParkMapPicker
                compact
                mapX={activeProject.location.mapX}
                mapY={activeProject.location.mapY}
                lng={activeProject.location.lng}
                lat={activeProject.location.lat}
                selectedParcelId={activeProject.location.parcelId}
              />

              {activeProject.sitePhotos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {activeProject.sitePhotos.map((ph, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50"
                    >
                      {ph.imageUrl ? (
                        <img src={ph.imageUrl} alt={ph.name} className="w-full h-36 object-cover" />
                      ) : (
                        <div
                          className={`w-full h-32 bg-gradient-to-br ${
                            PHOTO_GRADIENT[ph.colorTag] || PHOTO_GRADIENT.blue
                          } p-3 flex flex-col justify-between text-white`}
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="px-2 py-0.5 rounded bg-black/25">地块现场实景</span>
                            <ImageIcon className="w-4 h-4 text-white/80" />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{ph.name}</div>
                            {ph.gps && <div className="text-[10px] font-mono text-white/80">{ph.gps}</div>}
                          </div>
                        </div>
                      )}
                      <div className="p-2.5 text-xs">
                        <div className="font-medium text-slate-800">{ph.caption}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">拍摄时间：{ph.date}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Timeline + Linked Blockers & Sub-Tasks */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gov-600" />
                推进时间轴（{activeProject.timeline.length}）
              </h3>
              <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {[...activeProject.timeline].reverse().map((item, idx) => (
                  <div
                    key={item.id}
                    className={`relative rounded-xl border p-3.5 ${
                      idx === 0 && recentInfo.isRecent
                        ? 'bg-blue-50/55 border-blue-200'
                        : 'bg-slate-50/70 border-slate-200/80'
                    }`}
                  >
                    <span
                      className={`absolute -left-[20px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                        idx === 0 ? 'bg-gov-600' : 'bg-slate-400'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <StageBadge stage={item.stage} />
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {item.date}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.description}</p>
                    {item.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {item.attachments.map((att, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700"
                          >
                            <Paperclip className="w-3 h-3 text-slate-400" />
                            {att.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                关联落地卡点与协办子任务（{activeProjectIssues.length}）
              </h3>
              {activeProjectIssues.length === 0 ? (
                <div className="text-xs text-slate-400 bg-slate-50 rounded-lg p-4 text-center">
                  当前无未闭环落地卡点
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeProjectIssues.map((iss) => {
                    const dl = getIssueDeadlineInfo(iss);
                    const subCount = iss.subTasks?.length ?? 0;
                    return (
                      <div
                        key={iss.id}
                        onClick={() => openIssueAction(iss.id, 'detail')}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-gov-400 bg-white cursor-pointer space-y-1.5 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-slate-900">{iss.title}</span>
                          <DeadlineBadge state={dl.state} label={dl.label} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <IssueWorkflowBadge status={iss.status} />
                          <span>主责：{iss.assignedDept || '待分派'}</span>
                          {subCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-semibold">
                              已拆 {subCount} 条脱敏子任务
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gov-600 font-medium">
                          进入督办二级页管理子任务与催办 →
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add Timeline Modal */}
        {showAddTimeline && (
          <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-gov-600" />
                追加项目推进进展
              </h3>
              <form onSubmit={handleAddTimelineSubmit} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">全周期阶段</label>
                    <select
                      value={tlStage}
                      onChange={(e) => setTlStage(e.target.value as ProjectStage)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      {ALL_PROJECT_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">状态口径</label>
                    <select
                      value={tlListStatus}
                      onChange={(e) => setTlListStatus(e.target.value as ListStatus)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="正常">正常</option>
                      <option value="滞后">滞后</option>
                      <option value="办结">办结</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">进展标题 *</label>
                  <input
                    type="text"
                    required
                    value={tlTitle}
                    onChange={(e) => setTlTitle(e.target.value)}
                    placeholder="例如：主体车间完成钢结构封顶验收"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">详细说明</label>
                  <textarea
                    rows={3}
                    value={tlDesc}
                    onChange={(e) => setTlDesc(e.target.value)}
                    placeholder="说明推进详情与下一步节点..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <input
                    ref={tlFileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => setTlAttachName(e.target.files?.[0]?.name || '')}
                  />
                  <button
                    type="button"
                    onClick={() => tlFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {tlAttachName ? `已附：${tlAttachName}` : '上传佐证附件（选填）'}
                  </button>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddTimeline(false)}
                    className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                  >
                    保存并点亮本周进展
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Quick Issue Modal */}
        {showQuickIssue && (
          <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
              <h3 className="text-base font-bold text-slate-900">登记项目落地卡点</h3>
              <form onSubmit={handleQuickIssueSubmit} className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">卡点标题 *</label>
                  <input
                    type="text"
                    required
                    value={qIssueTitle}
                    onChange={(e) => setQIssueTitle(e.target.value)}
                    placeholder="例如：项目南侧蒸汽管网接驳口待核定"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">问题类型</label>
                  <select
                    value={qIssueCat}
                    onChange={(e) => setQIssueCat(e.target.value as ProjectIssue['category'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {['征地拆迁', '规划审批', '水电气配套', '环评能评', '政策兑现', '融资用地'].map(
                      (c) => (
                        <option key={c} value={c}>{c}</option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">具体描述</label>
                  <textarea
                    rows={3}
                    value={qIssueDesc}
                    onChange={(e) => setQIssueDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickIssue(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                  >
                    提交至督办台账
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== PROJECT LIBRARY LIST VIEW ====================
  return (
    <div className="space-y-3.5">
      {!embedded && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-gov-600" />
              全区已入库招商项目库
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{profile.scopeNote}</p>
          </div>
        </div>
      )}

      {/* 首页饼图下钻提示条 */}
      {drilldownLabel && (
        <div className="rounded-xl bg-blue-50/90 border border-gov-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-gov-900">
            <span className="px-2 py-0.5 rounded-full bg-gov-600 text-white text-[10px] font-bold">
              饼图下钻明细
            </span>
            <span className="font-semibold">{drilldownLabel}</span>
            <span className="text-gov-700">（当前匹配 {filteredProjects.length} 个项目）</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearProjectListPresetFilter();
                setActiveNav('dashboard');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gov-300 bg-white text-gov-700 font-medium hover:bg-blue-50"
            >
              <ArrowLeft className="w-3 h-3" />
              返回首页饼图
            </button>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 font-medium"
            >
              清除筛选看全部
            </button>
          </div>
        </div>
      )}

      {/* Unified Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* 项目分级筛选 */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs shrink-0">
            {(['全部', '重点项目', '一般项目'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => {
                  setLevelFilter(lv);
                  setDrilldownLabel(null);
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  levelFilter === lv
                    ? 'bg-white text-indigo-700 font-semibold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lv === '全部' ? '全部级别' : lv}
              </button>
            ))}
          </div>
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索项目名称、企业名称、编号或招商部门..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
            />
          </div>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="全部">全部片区</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="全部">全部产业</option>
            {INDUSTRIES.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
          <button
            onClick={() => setShowMeetingExport(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            开会一键出正式表
          </button>
        </div>

        {/* Highlight Toggles + 6-Stage Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setOnlyRecent((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold transition-colors ${
                onlyRecent
                  ? 'bg-gov-600 text-white'
                  : 'bg-blue-50 text-gov-700 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${onlyRecent ? 'bg-white' : 'bg-gov-600'}`} />
              仅看本周有进展 ({recentCount})
            </button>
            <button
              onClick={() => setOnlyPayout((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold transition-colors ${
                onlyPayout
                  ? 'bg-amber-500 text-white'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Coins className="w-3 h-3" />
              政策兑现申报 ({payoutCount})
            </button>
            <span className="h-3.5 w-px bg-slate-200 mx-1" />
            {(['全部', ...ALL_PROJECT_STAGES] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  stageFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(['全部', '异常', '问题超期', '存在问题', '正常推进'] as ('全部' | '异常' | IssueIndicator)[]).map(
              (ind) => (
                <button
                  key={ind}
                  onClick={() => {
                    setIndicatorFilter(ind);
                    setDrilldownLabel(null);
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium ${
                    indicatorFilter === ind
                      ? ind === '异常' || ind === '问题超期'
                        ? 'bg-rose-100 text-rose-800 font-semibold'
                        : 'bg-slate-200 text-slate-900 font-semibold'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {ind === '异常' ? '全部异常' : ind}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3.5">项目名称 / 增量标亮</th>
                <th className="py-3 px-3">产业大类 / 主体</th>
                <th className="py-3 px-2.5">总投资 / 用地</th>
                <th className="py-3 px-2.5">全周期阶段</th>
                <th className="py-3 px-2.5">问题预警</th>
                <th className="py-3 px-2.5">政策兑现</th>
                <th className="py-3 px-3.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                    暂无符合条件的项目
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                  const recent = getProjectRecentProgressInfo(p);
                  const stagDays = isAgentEnabled('stagnation_alert')
                    ? getProjectStagnationDays(p)
                    : null;

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3.5 max-w-[320px]">
                        <div className="flex items-center gap-1.5">
                          <ProjectLevelBadge level={p.projectLevel} />
                          {recent.isRecent && (
                            <span className="w-2 h-2 rounded-full bg-gov-600 shrink-0" />
                          )}
                          <span className="font-semibold text-slate-900 leading-snug text-[13px] truncate">
                            {p.projectName}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 min-w-0">
                          {recent.isRecent && (
                            <span className="px-1.5 py-0.2 rounded bg-blue-50 text-gov-700 text-[10px] font-semibold shrink-0">
                              本周新进展
                            </span>
                          )}
                          <span className="truncate">
                            {recent.latestEntry ? recent.latestEntry.title : p.companyName}
                          </span>
                        </div>
                        {stagDays && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-indigo-700 bg-indigo-50/70 px-1.5 py-0.2 rounded">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI 提醒：{stagDays} 天未更新进展
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="font-medium text-slate-800">
                          {p.industryCategory || '工业'} · {p.subjectType || '产业办'}
                        </div>
                        <div className="text-slate-400 mt-0.5">
                          {p.department}
                          {p.isCollaborative ? ' · 联合协同' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-xs whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{p.investmentAmount} 亿元</div>
                        <div className="text-slate-400">{p.plannedLandArea} 亩</div>
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <StageBadge stage={p.stage} />
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                      </td>
                      <td className="py-3 px-2.5 text-xs whitespace-nowrap">
                        {p.policyPayout?.applying ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-900 font-semibold">
                            {p.policyPayout.amountWan}万 · {p.policyPayout.status}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProjectId(p.id);
                          }}
                          className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700"
                        >
                          进入详情页
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MeetingExportModal
        open={showMeetingExport}
        onClose={() => setShowMeetingExport(false)}
        defaultTemplate="projects"
      />
    </div>
  );
};
