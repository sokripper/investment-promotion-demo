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
import { generateResearchReport, useTypewriter } from '../utils/aiEngine';

export const EnterpriseProfilePage: React.FC = () => {
  const {
    leads,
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

  const availableLeads =
    role === 'investment'
      ? leads.filter((l) => l.assignedDepartment === profile.department)
      : leads;

  const current =
    availableLeads.find((l) => l.id === selectedLeadId) || availableLeads[0] || leads[0];

  const reportFullText = useMemo(
    () => (current ? generateResearchReport(current) : ''),
    [current]
  );

  const { displayed: reportDisplayed, streaming: reportStreaming } = useTypewriter(
    reportFullText,
    showReportModal,
    10,
    16
  );

  if (!current) return null;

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
      {/* Secondary Page Top Bar (Origin-aware back button) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={goBackFromSecondary}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回{returnOrigin.label}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={current.id}
            onChange={(e) => setSelectedLeadId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-gov-500"
          >
            {availableLeads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.companyName}（{l.matchScore}分）
              </option>
            ))}
          </select>

          {isAgentEnabled('research_report') && (
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI 生成一页纸研判报告
            </button>
          )}

          {role === 'investment' && current.status !== '已转在谈项目' && (
            <button
              onClick={() => startConvertLeadToProject(current.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
            >
              <ArrowRightCircle className="w-3.5 h-3.5" />
              转为在谈项目上报
            </button>
          )}

          {current.status === '已转在谈项目' && current.convertedProjectId && (
            <button
              onClick={() => openProjectDetail(current.convertedProjectId!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              查看已入库项目 →
            </button>
          )}
        </div>
      </div>

      {/* Company Overview Header Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold text-slate-900">{current.companyName}</h1>
            <SignalTypeBadge type={current.signalType} />
            <LeadStatusBadge status={current.status} />
          </div>
          <div className="text-xs text-slate-500 flex flex-wrap gap-x-5 gap-y-1">
            <span>
              统一社会信用代码：<strong className="font-mono text-slate-700">{current.creditCode}</strong>
            </span>
            <span>
              法定代表人：<strong className="text-slate-700">{current.legalPerson}</strong>
            </span>
            <span>
              注册资本：<strong className="text-slate-700">{current.registeredCapital}</strong>
            </span>
            <span>成立日期：{current.establishedDate}</span>
            <span>总部：{current.headquarters}</span>
          </div>
        </div>
      </div>

      {/* 4 Multi-Source Cards (Clean, Calm Gov Styling) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 1. 企查查联动工商与资本画像 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gov-600" />
              <h2 className="text-sm font-bold text-slate-900">企查查 · 工商资本与风险透视</h2>
            </div>
            <span className="text-xs text-emerald-700 font-medium">{current.qccInfo.riskLevel}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50/80">
              <div className="text-slate-400">最新融资轮次</div>
              <div className="font-semibold text-slate-800 mt-1">{current.qccInfo.financingRound}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50/80">
              <div className="text-slate-400">营收规模</div>
              <div className="font-semibold text-slate-800 mt-1">{current.qccInfo.revenueScale}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50/80">
              <div className="text-slate-400">有效专利 / 知识产权</div>
              <div className="font-semibold text-slate-800 mt-1">{current.qccInfo.patentsCount} 项</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50/80">
              <div className="text-slate-400">对外控股子公司</div>
              <div className="font-semibold text-slate-800 mt-1">{current.qccInfo.subsidiariesCount} 家</div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 mb-1.5">主要股东结构</div>
            <div className="flex flex-wrap gap-1.5">
              {current.qccInfo.shareholders.map((sh) => (
                <span
                  key={sh}
                  className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700"
                >
                  {sh}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 2. 产业分析平台 + 五维匹配雷达 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <LineChart className="w-4 h-4 text-gov-600" />
              <h2 className="text-sm font-bold text-slate-900">产业分析平台 · 赛道与区域契合度</h2>
            </div>
            <span className="text-sm font-bold text-gov-700">综合 {current.matchScore} 分</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  data={current.industryAnalysis.scores}
                  outerRadius="64%"
                  margin={{ top: 8, right: 26, bottom: 8, left: 26 }}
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
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="font-semibold text-slate-800">赛道趋势</div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{current.industryAnalysis.sectorTrend}</p>
              </div>
              <div>
                <div className="font-semibold text-slate-800">产业链卡位</div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{current.industryAnalysis.chainPosition}</p>
              </div>
              <div className="pt-1 border-t border-slate-100">
                <div className="font-semibold text-gov-800">本区补链匹配</div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{current.industryAnalysis.localGapMatch}</p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. 企业官网与业务动态 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gov-600" />
              <h2 className="text-sm font-bold text-slate-900">企业官网与核心产品监测</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">{current.websiteInfo.url}</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50/80 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900 mb-1">最新扩产 / 产品动态</div>
            {current.websiteInfo.latestNews}
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1.5">主力产品矩阵</div>
            <div className="flex flex-wrap gap-1.5">
              {current.websiteInfo.coreProducts.map((prod) => (
                <span
                  key={prod}
                  className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700"
                >
                  {prod}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 4. 国家政策导向与本区扶持 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3.5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Landmark className="w-4 h-4 text-gov-600" />
            <h2 className="text-sm font-bold text-slate-900">国家政策导向与准入研判</h2>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-500">契合国家政策文件</div>
            <ul className="space-y-1">
              {current.policyOrientation.nationalPolicies.map((pol) => (
                <li key={pol} className="flex items-start gap-2 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-gov-600 shrink-0 mt-0.5" />
                  <span>{pol}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-500">可匹配本区政策工具</div>
            <div className="flex flex-wrap gap-1.5">
              {current.policyOrientation.localIncentives.map((inc) => (
                <span
                  key={inc}
                  className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700"
                >
                  {inc}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
            <strong className="text-slate-800">准入提示：</strong>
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
                  <span className="text-[11px] text-indigo-600 animate-pulse">正在流式生成...</span>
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
                综合企查查工商、产业图谱与本区政策库自动生成，仅供招商研判参考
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
