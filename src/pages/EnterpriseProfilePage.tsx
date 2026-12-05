import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightCircle,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Landmark,
  LineChart,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { LeadStatusBadge, SignalTypeBadge } from '../components/StatusBadges';
import {
  buildProfileFromCompanyName,
  buildProfileFromProject,
  generateResearchReport,
  useTypewriter,
} from '../utils/aiEngine';
import { getVisibleProjects } from '../utils/helpers';

export const EnterpriseProfilePage: React.FC = () => {
  const {
    leads,
    projects,
    issues,
    selectedLeadId,
    setSelectedLeadId,
    startConvertLeadToProject,
    openProjectDetail,
    returnOrigin,
    goBackFromSecondary,
    role,
    profile,
    isAgentEnabled,
    showToast,
  } = useDemo();

  const [showReportModal, setShowReportModal] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [customCompany, setCustomCompany] = useState<string | null>(null);

  const visibleProjects = useMemo(
    () => getVisibleProjects(projects, issues, role, profile.department),
    [projects, issues, role, profile.department]
  );

  // 区领导不看外部未跟进线索，仅研判库内项目或主动输入企业
  const availableLeads = useMemo(() => {
    if (role === 'leader') return [];
    if (role === 'investment') {
      return leads.filter((l) => l.assignedDepartment === profile.department);
    }
    return leads;
  }, [leads, role, profile.department]);

  // Unified selectable items: In-library/pending projects first, then external leads
  const projectProfiles = useMemo(
    () => visibleProjects.map((p) => buildProfileFromProject(p)),
    [visibleProjects]
  );

  const current = useMemo(() => {
    if (customCompany) {
      return buildProfileFromCompanyName(customCompany);
    }
    if (selectedLeadId?.startsWith('proj:')) {
      const foundProj = projectProfiles.find((p) => p.id === selectedLeadId);
      if (foundProj) return foundProj;
    }
    const foundLead = availableLeads.find((l) => l.id === selectedLeadId);
    if (foundLead) return foundLead;
    return projectProfiles[0] || availableLeads[0] || buildProfileFromCompanyName('示例新能源科技企业');
  }, [customCompany, selectedLeadId, projectProfiles, availableLeads]);

  const isFromProject = current.id.startsWith('proj:');
  const isCustom = current.id.startsWith('custom:');
  const cameFromOtherPage =
    returnOrigin.nav !== 'enterprise_profile' &&
    returnOrigin.nav !== 'dashboard' &&
    Boolean(selectedLeadId);

  const reportFullText = useMemo(
    () => (current ? generateResearchReport(current) : ''),
    [current]
  );

  const { displayed: reportDisplayed, streaming: reportStreaming } = useTypewriter(
    reportFullText,
    showReportModal,
    12,
    14
  );

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    // Check if matches existing project or lead first
    const matchedProj = projectProfiles.find((p) => p.companyName.includes(q));
    if (matchedProj) {
      setCustomCompany(null);
      setSelectedLeadId(matchedProj.id);
      showToast(`已定位库内企业：${matchedProj.companyName}`);
      return;
    }
    const matchedLead = availableLeads.find((l) => l.companyName.includes(q));
    if (matchedLead) {
      setCustomCompany(null);
      setSelectedLeadId(matchedLead.id);
      showToast(`已定位潜在企业：${matchedLead.companyName}`);
      return;
    }
    setCustomCompany(q);
    showToast(`已实时聚合「${q}」研判画像`);
  };

  const handleDownloadReport = () => {
    const blob = new Blob([reportFullText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `招商研判专报_${current.companyName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出研判专报文件');
  };

  return (
    <div className="space-y-4">
      {/* Clean Unified Research Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {cameFromOtherPage && (
            <button
              onClick={() => {
                setCustomCompany(null);
                goBackFromSecondary();
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回{returnOrigin.label}
            </button>
          )}
          <div>
            <h1 className="text-base font-bold text-slate-900">企业与项目研判</h1>
            <p className="text-[11px] text-slate-500">
              直接研判库内项目或输入任意企业名，一键生成「AI 一页纸研判专报」
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick select from Projects + Leads */}
          <select
            value={customCompany ? '' : current.id}
            onChange={(e) => {
              if (!e.target.value) return;
              setCustomCompany(null);
              setSelectedLeadId(e.target.value);
            }}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-800 font-medium max-w-[240px]"
          >
            {customCompany && <option value="">当前检索：{customCompany}</option>}
            <optgroup label={`库内项目企业（${projectProfiles.length}）`}>
              {projectProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  [项目] {p.companyName}（{p.matchScore}分）
                </option>
              ))}
            </optgroup>
            {availableLeads.length > 0 && (
              <optgroup label={`外部潜在线索（${availableLeads.length}）`}>
                {availableLeads.map((l) => (
                  <option key={l.id} value={l.id}>
                    [线索] {l.companyName}（{l.matchScore}分）
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {/* Search ANY enterprise name */}
          <form onSubmit={handleQuickSearch} className="flex items-center">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="输入任意企业名查研判..."
                className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-l-lg bg-white w-44 focus:outline-none focus:border-gov-500"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-800 text-white rounded-r-lg hover:bg-slate-900"
            >
              研判
            </button>
          </form>

          {isAgentEnabled('research_report') && (
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI 生成一页纸研判报告
            </button>
          )}
        </div>
      </div>

      {/* Company Overview Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{current.companyName}</h2>
            {isFromProject ? (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-gov-700 text-[11px] font-semibold">
                库内项目企业
              </span>
            ) : isCustom ? (
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                实时检索研判
              </span>
            ) : (
              <>
                <SignalTypeBadge type={current.signalType} />
                <LeadStatusBadge status={current.status} />
              </>
            )}
          </div>
          <div className="text-xs text-slate-500 flex flex-wrap gap-x-5 gap-y-1">
            <span>
              信用代码：<strong className="font-mono text-slate-700">{current.creditCode}</strong>
            </span>
            <span>
              法人：<strong className="text-slate-700">{current.legalPerson}</strong>
            </span>
            <span>
              注册资本：<strong className="text-slate-700">{current.registeredCapital}</strong>
            </span>
            <span>所属产业：{current.industry}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {current.convertedProjectId && (
            <button
              onClick={() => openProjectDetail(current.convertedProjectId!)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              查看项目详情 →
            </button>
          )}
          {role === 'investment' && !isFromProject && !isCustom && current.status !== '已转在谈项目' && (
            <button
              onClick={() => startConvertLeadToProject(current.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <ArrowRightCircle className="w-3.5 h-3.5" />
              转为在谈项目
            </button>
          )}
        </div>
      </div>

      {/* 4 Multi-Source Cards (Simplified & Scannable) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 1. 企查查工商与风险 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gov-600" />
              <h3 className="text-sm font-bold text-slate-900">工商资本与风险透视</h3>
            </div>
            <span className="text-xs text-emerald-700 font-medium">{current.qccInfo.riskLevel}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-slate-400">资本 / 资质</div>
              <div className="font-semibold text-slate-800 mt-0.5">{current.qccInfo.financingRound}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-slate-400">营收 / 产值规模</div>
              <div className="font-semibold text-slate-800 mt-0.5">{current.qccInfo.revenueScale}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-slate-400">有效专利</div>
              <div className="font-semibold text-slate-800 mt-0.5">{current.qccInfo.patentsCount} 项</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-slate-400">控股子公司</div>
              <div className="font-semibold text-slate-800 mt-0.5">{current.qccInfo.subsidiariesCount} 家</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {current.qccInfo.shareholders.map((sh) => (
              <span key={sh} className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700">
                {sh}
              </span>
            ))}
          </div>
        </div>

        {/* 2. 五维契合度雷达 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <LineChart className="w-4 h-4 text-gov-600" />
              <h3 className="text-sm font-bold text-slate-900">区域产业契合度评分</h3>
            </div>
            <span className="text-sm font-bold text-gov-700">综合 {current.matchScore} 分</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  data={current.industryAnalysis.scores}
                  outerRadius="54%"
                  margin={{ top: 10, right: 38, bottom: 10, left: 38 }}
                >
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="契合评分"
                    dataKey="score"
                    stroke="#2563eb"
                    fill="#3b82f6"
                    fillOpacity={0.22}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <div className="font-semibold text-slate-800">赛道与卡位</div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{current.industryAnalysis.chainPosition}</p>
              </div>
              <div className="pt-1.5 border-t border-slate-100">
                <div className="font-semibold text-gov-800">本区补链匹配</div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{current.industryAnalysis.localGapMatch}</p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. 核心业务与扩产动态 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gov-600" />
              <h3 className="text-sm font-bold text-slate-900">业务与建设动态</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">{current.websiteInfo.url}</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 text-xs leading-relaxed text-slate-700">
            {current.websiteInfo.latestNews}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {current.websiteInfo.coreProducts.map((prod) => (
              <span key={prod} className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700">
                {prod}
              </span>
            ))}
          </div>
        </div>

        {/* 4. 政策导向与准入提示 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Landmark className="w-4 h-4 text-gov-600" />
            <h3 className="text-sm font-bold text-slate-900">政策匹配与准入研判</h3>
          </div>

          <ul className="space-y-1">
            {current.policyOrientation.nationalPolicies.map((pol) => (
              <li key={pol} className="flex items-start gap-2 text-xs text-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-gov-600 shrink-0 mt-0.5" />
                <span>{pol}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-1.5">
            {current.policyOrientation.localIncentives.map((inc) => (
              <span key={inc} className="px-2.5 py-1 text-xs rounded bg-blue-50 text-gov-800 font-medium">
                {inc}
              </span>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
            <strong className="text-slate-800">风控提示：</strong>
            {current.policyOrientation.complianceNote}
          </div>
        </div>
      </div>

      {/* AI One-Page Research Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">AI 一页纸招商研判专报</h3>
                {reportStreaming && (
                  <span className="text-[11px] text-indigo-600 animate-pulse">正在生成...</span>
                )}
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="my-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 overflow-y-auto flex-1 font-sans text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
              {reportDisplayed}
              {reportStreaming && <span className="inline-block w-1.5 h-3.5 bg-indigo-600 ml-0.5 animate-pulse" />}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400">
                综合工商、产业图谱与本区政策库自动生成
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(reportFullText);
                    showToast('已复制研判报告全文');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="w-3.5 h-3.5" />
                  复制全文
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出报告
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
