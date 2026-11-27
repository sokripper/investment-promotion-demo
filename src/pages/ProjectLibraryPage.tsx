import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  Download,
  FileText,
  FolderKanban,
  MapPin,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, INDUSTRIES, REGIONS } from '../data/mockData';
import { IssueIndicator, ListStatus, ProjectIssue, ProjectRecord, ProjectStage } from '../types';
import {
  downloadCsv,
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getVisibleProjects,
} from '../utils/helpers';
import {
  DeadlineBadge,
  IssueIndicatorBadge,
  IssueWorkflowBadge,
  ListStatusBadge,
  StageBadge,
} from '../components/StatusBadges';
import { ParkMapPicker } from '../components/ParkMapPicker';
import { getProjectStagnationDays } from '../utils/aiEngine';

export const ProjectLibraryPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const {
    role,
    profile,
    projects,
    issues,
    selectedProjectId,
    setSelectedProjectId,
    addProjectTimeline,
    createIssue,
    openIssueAction,
    isAgentEnabled,
    showToast,
  } = useDemo();

  const [keyword, setKeyword] = useState('');
  const [regionFilter, setRegionFilter] = useState('全部');
  const [industryFilter, setIndustryFilter] = useState('全部');
  const [stageFilter, setStageFilter] = useState<string>('全部');
  const [listStatusFilter, setListStatusFilter] = useState<string>('全部');
  const [indicatorFilter, setIndicatorFilter] = useState<string>('全部');
  const [ownerFilter, setOwnerFilter] = useState('全部');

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

  const approvedScopedProjects = useMemo(() => {
    const visible = getVisibleProjects(projects, issues, role, profile.department);
    return visible.filter((p) => p.auditStatus === '已入库');
  }, [projects, issues, role, profile.department]);

  const ownerOptions = useMemo(() => {
    return Array.from(new Set(approvedScopedProjects.map((p) => p.owner)));
  }, [approvedScopedProjects]);

  const filteredProjects = useMemo(() => {
    return approvedScopedProjects.filter((p) => {
      const { indicator } = getProjectIssueIndicator(p.id, issues);
      if (regionFilter !== '全部' && p.region !== regionFilter) return false;
      if (industryFilter !== '全部' && p.industryType !== industryFilter) return false;
      if (stageFilter !== '全部' && p.stage !== stageFilter) return false;
      if (listStatusFilter !== '全部' && p.listStatus !== listStatusFilter) return false;
      if (indicatorFilter !== '全部' && indicator !== indicatorFilter) return false;
      if (ownerFilter !== '全部' && p.owner !== ownerFilter) return false;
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
    regionFilter,
    industryFilter,
    stageFilter,
    listStatusFilter,
    indicatorFilter,
    ownerFilter,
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

  const handleExportCurrentTable = () => {
    const headers = [
      '项目编号',
      '项目名称',
      '投资企业',
      '所属片区',
      '产业类型',
      '总投资(亿元)',
      '拟用地(亩)',
      '项目阶段',
      '列表状态',
      '问题标识',
      '招商部门',
      '负责人',
      '选址地址',
      '经纬度',
    ];
    const rows = filteredProjects.map((p) => {
      const { indicator } = getProjectIssueIndicator(p.id, issues);
      return [
        p.code,
        p.projectName,
        p.companyName,
        p.region,
        p.industryType,
        p.investmentAmount,
        p.plannedLandArea,
        p.stage,
        p.listStatus,
        indicator,
        p.department,
        p.owner,
        p.location.address,
        `${p.location.lng},${p.location.lat}`,
      ];
    });
    const scopeName = role === 'admin' ? '全区' : profile.department;
    downloadCsv(`招商项目台账_${scopeName}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出 ${rows.length} 条项目台账（${scopeName}）`);
  };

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

  return (
    <div className="space-y-3.5">
      {!embedded && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-gov-600" />
              招商项目库
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{profile.scopeNote}</p>
          </div>
        </div>
      )}

      {/* Clean Unified Filter Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索项目名称、企业名称、编号或部门..."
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
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="全部">全部负责人</option>
            {ownerOptions.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <button
            onClick={handleExportCurrentTable}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            导出列表
          </button>
        </div>

        {/* Calm Neutral Filter Pills for the 3 Status Calibers */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1">
            <span className="text-slate-400 mr-1">阶段</span>
            {['全部', '在谈', '签约', '开工', '施工', '投产', '政策兑现'].map((st) => (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`px-2 py-0.5 rounded transition-colors ${
                  stageFilter === st
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className="text-slate-400 mr-1">状态</span>
            {['全部', '正常', '滞后', '办结'].map((ls) => (
              <button
                key={ls}
                onClick={() => setListStatusFilter(ls)}
                className={`px-2 py-0.5 rounded transition-colors ${
                  listStatusFilter === ls
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {ls}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className="text-slate-400 mr-1">问题标识</span>
            {(['全部', '正常推进', '存在问题', '问题超期'] as ('全部' | IssueIndicator)[]).map((ind) => (
              <button
                key={ind}
                onClick={() => setIndicatorFilter(ind)}
                className={`px-2 py-0.5 rounded transition-colors ${
                  indicatorFilter === ind
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-3.5">项目名称 / 投资企业</th>
                <th className="py-2.5 px-3 whitespace-nowrap">区域与产业</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">投资 / 用地</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">阶段</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">列表状态</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">问题标识</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">负责人</th>
                <th className="py-2.5 px-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                    当前条件下暂无匹配入库项目
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                  const stagDays = isAgentEnabled('stagnation_alert')
                    ? getProjectStagnationDays(p)
                    : null;

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3.5 max-w-[270px]">
                        <div className="font-semibold text-slate-900 leading-snug text-[13px] line-clamp-2">
                          {p.projectName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-slate-400 shrink-0">{p.code}</span>
                          <span>·</span>
                          <span className="truncate">{p.companyName}</span>
                        </div>
                        {stagDays && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-indigo-700 bg-indigo-50/70 px-1.5 py-0.2 rounded">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI 提醒：{stagDays} 天未更新进展
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="font-medium text-slate-800">{p.industryType}</div>
                        <div className="text-slate-400 mt-0.5">{p.region}</div>
                      </td>
                      <td className="py-3 px-2.5 text-xs whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{p.investmentAmount} 亿元</div>
                        <div className="text-slate-400">{p.plannedLandArea} 亩</div>
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <StageBadge stage={p.stage} />
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <ListStatusBadge status={p.listStatus} />
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                      </td>
                      <td className="py-3 px-2.5 text-xs whitespace-nowrap">
                        <div className="font-medium text-slate-800">{p.owner}</div>
                        <div className="text-slate-400">{p.department}</div>
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProjectId(p.id);
                          }}
                          className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-gov-500 hover:text-gov-700 whitespace-nowrap"
                        >
                          查看详情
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

      {/* Project Detail Slide-Over Drawer */}
      {activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-3xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-1">
                  <span className="font-mono text-xs text-slate-400">{activeProject.code}</span>
                  <StageBadge stage={activeProject.stage} />
                  <ListStatusBadge status={activeProject.listStatus} />
                  <IssueIndicatorBadge
                    indicator={getProjectIssueIndicator(activeProject.id, issues).indicator}
                    count={getProjectIssueIndicator(activeProject.id, issues).activeCount}
                  />
                </div>
                <h2 className="text-base font-bold text-slate-900">{activeProject.projectName}</h2>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {activeProject.companyName}（信用代码：{activeProject.creditCode}）
                </p>
              </div>
              <button
                onClick={() => setSelectedProjectId(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                  <div className="text-xs text-slate-500">计划总投资</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {activeProject.investmentAmount} 亿元
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                  <div className="text-xs text-slate-500">拟用地规模</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {activeProject.plannedLandArea} 亩
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                  <div className="text-xs text-slate-500">预计开工</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {activeProject.expectedStartDate}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                  <div className="text-xs text-slate-500">预计投产</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {activeProject.expectedProductionDate}
                  </div>
                </div>
              </div>

              {/* Project Basic Info */}
              <div className="rounded-xl border border-slate-200/90 p-4 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900">企业与项目基本信息</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                  <div>法定代表人：<strong className="text-slate-800">{activeProject.legalPerson}</strong></div>
                  <div>注册资本：<strong className="text-slate-800">{activeProject.registeredCapital}</strong></div>
                  <div>联系人：<strong className="text-slate-800">{activeProject.contactName}（{activeProject.contactPhone}）</strong></div>
                  <div>项目来源：<strong className="text-slate-800">{activeProject.source}（{activeProject.infoAcquiredDate}）</strong></div>
                  <div>招商部门：<strong className="text-slate-800">{activeProject.department} · {activeProject.owner}</strong></div>
                  <div>所属片区：<strong className="text-slate-800">{activeProject.region}</strong></div>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800 mb-1">建设内容</div>
                  <p className="text-slate-600 leading-relaxed">{activeProject.constructionContent}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <div className="p-2 rounded bg-slate-50">
                    <span className="text-slate-400">用水：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.water}</div>
                  </div>
                  <div className="p-2 rounded bg-slate-50">
                    <span className="text-slate-400">用电：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.electricity}</div>
                  </div>
                  <div className="p-2 rounded bg-slate-50">
                    <span className="text-slate-400">用气：</span>
                    <div className="font-medium text-slate-800 mt-0.5">{activeProject.utilitiesRequirement.gas}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800 mb-1">企业诉求</div>
                  <p className="text-slate-600">{activeProject.enterpriseDemands}</p>
                </div>
              </div>

              {/* Location Map */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-gov-600" />
                    项目选址定位
                  </h3>
                  <span className="text-slate-500">{activeProject.location.address}</span>
                </div>
                <ParkMapPicker
                  compact
                  mapX={activeProject.location.mapX}
                  mapY={activeProject.location.mapY}
                  lng={activeProject.location.lng}
                  lat={activeProject.location.lat}
                  selectedParcelId={activeProject.location.parcelId}
                />
              </div>

              {/* Project Timeline */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-gov-600" />
                    推进时间轴（{activeProject.timeline.length}）
                  </h3>
                  {role !== 'collaborator' && (
                    <button
                      onClick={() => {
                        setTlStage(activeProject.stage);
                        setTlListStatus(activeProject.listStatus);
                        setShowAddTimeline(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      追加进展
                    </button>
                  )}
                </div>

                <div className="relative pl-6 space-y-3.5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {[...activeProject.timeline].reverse().map((item) => (
                    <div key={item.id} className="relative bg-slate-50/80 rounded-xl border border-slate-200/80 p-3.5">
                      <span className="absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-gov-600 ring-4 ring-white" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{item.title}</span>
                          <StageBadge stage={item.stage} />
                        </div>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {item.date} · {item.operator}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.description}</p>
                      {item.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {item.attachments.map((att, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-xs text-slate-700"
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

              {/* Associated Landing Issues (Direct Jump to Specific Issue Detail) */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    关联落地问题（{activeProjectIssues.length}）
                  </h3>
                  {role !== 'collaborator' && (
                    <button
                      onClick={() => setShowQuickIssue(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      登记卡点
                    </button>
                  )}
                </div>

                {activeProjectIssues.length === 0 ? (
                  <div className="text-xs text-slate-400 bg-slate-50 rounded-lg p-4 text-center">
                    当前无未闭环落地卡点
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeProjectIssues.map((iss) => {
                      const dl = getIssueDeadlineInfo(iss);
                      return (
                        <div
                          key={iss.id}
                          onClick={() => openIssueAction(iss.id, 'detail')}
                          className="p-3 rounded-xl border border-slate-200 hover:border-gov-400 bg-white cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-slate-900">{iss.title}</span>
                              <IssueWorkflowBadge status={iss.status} />
                              <DeadlineBadge state={dl.state} label={dl.label} />
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              责任单位：{iss.assignedDept || '待分派'} · 时限：{iss.deadline || '未设定'}
                            </div>
                          </div>
                          <span className="text-xs font-medium text-gov-600 shrink-0">
                            查看此问题详情 →
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Timeline Modal */}
      {showAddTimeline && activeProject && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-gov-600" />
              追加项目进展
            </h3>
            <form onSubmit={handleAddTimelineSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">项目阶段</label>
                  <select
                    value={tlStage}
                    onChange={(e) => setTlStage(e.target.value as ProjectStage)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="在谈">在谈</option>
                    <option value="签约">签约</option>
                    <option value="开工">开工</option>
                    <option value="施工">施工</option>
                    <option value="投产">投产</option>
                    <option value="政策兑现">政策兑现</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">列表状态</label>
                  <select
                    value={tlListStatus}
                    onChange={(e) => setTlListStatus(e.target.value as ListStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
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
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  placeholder="例如：已完成正式投资协议签约"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">进展详情描述</label>
                <textarea
                  rows={3}
                  value={tlDesc}
                  onChange={(e) => setTlDesc(e.target.value)}
                  placeholder="记录推进细节、关键节点及下一步计划..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">附照片或协议（选填）</label>
                <input
                  ref={tlFileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setTlAttachName(f.name);
                  }}
                />
                {tlAttachName ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-700 truncate">
                      <Paperclip className="w-3.5 h-3.5 text-gov-600 shrink-0" />
                      <span className="truncate">{tlAttachName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setTlAttachName('')}
                      className="text-slate-400 hover:text-rose-600 ml-2"
                    >
                      移除
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => tlFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      选择本地文件上传
                    </button>
                    <button
                      type="button"
                      onClick={() => setTlAttachName('正式投资合作协议扫描件.pdf')}
                      className="text-xs text-slate-400 hover:text-gov-600"
                    >
                      填入示例协议
                    </button>
                  </div>
                )}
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
                  保存记录
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Issue Modal */}
      {showQuickIssue && activeProject && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-base font-bold text-slate-900">登记项目落地卡点</h3>
            <p className="text-xs text-slate-500 mt-0.5">{activeProject.projectName}</p>
            <form onSubmit={handleQuickIssueSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">问题类别</label>
                <select
                  value={qIssueCat}
                  onChange={(e) => setQIssueCat(e.target.value as ProjectIssue['category'])}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="征地拆迁">征地拆迁</option>
                  <option value="规划审批">规划审批</option>
                  <option value="水电气配套">水电气配套</option>
                  <option value="环评能评">环评能评</option>
                  <option value="政策兑现">政策兑现</option>
                  <option value="融资用地">融资用地</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">卡点标题 *</label>
                <input
                  type="text"
                  value={qIssueTitle}
                  onChange={(e) => setQIssueTitle(e.target.value)}
                  placeholder="例如：地块未完成征地清表"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">问题描述与诉求</label>
                <textarea
                  rows={3}
                  value={qIssueDesc}
                  onChange={(e) => setQIssueDesc(e.target.value)}
                  placeholder="详细描述阻塞原因及期望解决时间..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickIssue(false)}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  提交至问题督办
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
