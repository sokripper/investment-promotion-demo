import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  BarChart2,
  Eye,
  MessageSquarePlus,
  Radar,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { INVESTMENT_DEPARTMENTS } from '../data/mockData';
import { LeadEnterprise, LeadFollowUp, SignalType } from '../types';
import { LeadStatusBadge, SignalTypeBadge } from '../components/StatusBadges';
import { PushAnalyticsPage } from './PushAnalyticsPage';
import { buildLeadRadarBrief, recommendLeadDispatch } from '../utils/aiEngine';

export const LeadsPushPage: React.FC = () => {
  const {
    role,
    profile,
    leads,
    leadsTab,
    setLeadsTab,
    openEnterpriseProfile,
    openProjectDetail,
    pushLeadToDept,
    addLeadFollowUp,
    startConvertLeadToProject,
    focusIntent,
    clearFocusIntent,
    isAgentEnabled,
  } = useDemo();

  const [keyword, setKeyword] = useState('');
  const [signalFilter, setSignalFilter] = useState<string>('全部');
  const [statusFilter, setStatusFilter] = useState<string>('全部');

  const [pushTarget, setPushTarget] = useState<LeadEnterprise | null>(null);
  const [pushDept, setPushDept] = useState(INVESTMENT_DEPARTMENTS[0]);
  const [pushOwner, setPushOwner] = useState('李雪晴');
  const [pushAiReason, setPushAiReason] = useState<string | null>(null);

  const [followTarget, setFollowTarget] = useState<LeadEnterprise | null>(null);
  const [followContent, setFollowContent] = useState('');
  const [followResult, setFollowResult] = useState<LeadFollowUp['result']>('意向明确');

  const scopedAllLeads = useMemo(
    () =>
      role === 'investment'
        ? leads.filter((l) => l.assignedDepartment === profile.department)
        : leads,
    [leads, role, profile.department]
  );

  const visibleLeads = useMemo(() => {
    return scopedAllLeads.filter((l) => {
      if (signalFilter !== '全部' && l.signalType !== signalFilter) return false;
      if (statusFilter !== '全部' && l.status !== statusFilter) return false;
      if (keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        return (
          l.companyName.toLowerCase().includes(kw) ||
          l.industry.toLowerCase().includes(kw) ||
          l.signalSummary.toLowerCase().includes(kw)
        );
      }
      return true;
    });
  }, [scopedAllLeads, signalFilter, statusFilter, keyword]);

  const statusTabs = useMemo(
    () => [
      { key: '全部', label: '全部', count: scopedAllLeads.length },
      ...(role === 'admin'
        ? [
            {
              key: '待推送',
              label: '待推送',
              count: scopedAllLeads.filter((l) => l.status === '待推送').length,
            },
          ]
        : []),
      {
        key: '已推送待跟进',
        label: '待跟进',
        count: scopedAllLeads.filter((l) => l.status === '已推送待跟进').length,
      },
      {
        key: '跟进中',
        label: '跟进中',
        count: scopedAllLeads.filter((l) => l.status === '跟进中').length,
      },
      {
        key: '已转在谈项目',
        label: '已转项目',
        count: scopedAllLeads.filter((l) => l.status === '已转在谈项目').length,
      },
    ],
    [scopedAllLeads, role]
  );

  const deptOwnerDefaults: Record<string, string> = {
    新能源产业招商一局: '李雪晴',
    智能装备招商二局: '赵志伟',
    电子信息招商三局: '张浩然',
    生物医药招商四局: '刘思雅',
  };

  const handleOpenPushModal = (lead: LeadEnterprise) => {
    setPushTarget(lead);
    if (isAgentEnabled('lead_radar')) {
      const rec = recommendLeadDispatch(lead);
      setPushDept(rec.department);
      setPushOwner(rec.owner);
      setPushAiReason(rec.reason);
    } else {
      setPushDept(INVESTMENT_DEPARTMENTS[0]);
      setPushOwner(deptOwnerDefaults[INVESTMENT_DEPARTMENTS[0]]);
      setPushAiReason(null);
    }
  };

  const handleConfirmPush = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTarget) return;
    pushLeadToDept(pushTarget.id, pushDept, pushOwner);
    setPushTarget(null);
  };

  const handleConfirmFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followTarget || !followContent.trim()) return;
    addLeadFollowUp(followTarget.id, followContent.trim(), followResult);
    setFollowTarget(null);
    setFollowContent('');
  };

  const radarBrief = useMemo(() => buildLeadRadarBrief(scopedAllLeads), [scopedAllLeads]);

  return (
    <div className="space-y-4">
      {/* Header + Sub-View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">招商线索推送</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === 'admin'
              ? '统筹产业扩产动态，向对口招商部门精准派发潜在线索'
              : `接收并跟进推送至「${profile.department}」的企业线索，意向明确可转为在谈项目`}
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 self-start">
          <button
            onClick={() => setLeadsTab('pool')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              leadsTab === 'pool'
                ? 'bg-gov-600 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            线索列表 ({scopedAllLeads.length})
          </button>
          <button
            onClick={() => setLeadsTab('analytics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              leadsTab === 'analytics'
                ? 'bg-gov-600 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            转化成效
          </button>
        </div>
      </div>

      {leadsTab === 'analytics' ? (
        <PushAnalyticsPage embedded />
      ) : (
        <>
          {/* AI Lead Radar Slim Brief */}
          {isAgentEnabled('lead_radar') && (
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/35 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>
                <strong className="text-indigo-900">AI 线索简报：</strong>
                {radarBrief}
              </span>
            </div>
          )}

          {/* Merged Status Filter Tabs + Search (Replaces redundant KPI row) */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 flex-wrap">
              {statusTabs.map((st) => (
                <button
                  key={st.key}
                  onClick={() => {
                    setStatusFilter(st.key);
                    clearFocusIntent();
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 ${
                    statusFilter === st.key
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`text-[11px] ${
                      statusFilter === st.key ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {st.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[260px]">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="搜索企业、产业或动态..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
                />
              </div>
              <select
                value={signalFilter}
                onChange={(e) => setSignalFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-700"
              >
                <option value="全部">全部信号</option>
                {(['对外投资', '新设子公司', '增资扩股', '产能扩张', '总部搬迁'] as SignalType[]).map(
                  (s) => (
                    <option key={s} value={s}>{s}</option>
                  )
                )}
              </select>
            </div>
          </div>

          {/* Calm Lead Cards */}
          <div className="space-y-3">
            {visibleLeads.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-400">
                当前筛选条件下暂无潜在投资线索
              </div>
            ) : (
              visibleLeads.map((lead) => {
                const isHighlighted =
                  focusIntent?.type === 'highlight_lead' && focusIntent.leadId === lead.id;

                return (
                  <div
                    key={lead.id}
                    className={`bg-white rounded-xl border p-4 transition-all ${
                      isHighlighted
                        ? 'border-gov-500 ring-2 ring-gov-500/15'
                        : 'border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            onClick={() => openEnterpriseProfile(lead.id)}
                            className="text-sm font-bold text-slate-900 hover:text-gov-700 text-left transition-colors"
                          >
                            {lead.companyName}
                          </button>
                          <SignalTypeBadge type={lead.signalType} />
                          <LeadStatusBadge status={lead.status} />
                          <span className="text-xs text-slate-500">
                            契合度 <strong className="text-gov-700 font-semibold">{lead.matchScore}</strong>
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          <span className="text-slate-400 font-mono mr-1.5">{lead.signalDate}</span>
                          {lead.signalSummary}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 pt-0.5">
                          <span>{lead.industry}</span>
                          <span>
                            拟投资 <strong className="text-slate-800">{lead.estimatedInvestment} 亿元</strong>
                          </span>
                          <span>{lead.headquarters}</span>
                          {lead.assignedDepartment && (
                            <span>
                              承接：{lead.assignedDepartment}（{lead.assignedOwner}）
                            </span>
                          )}
                        </div>

                        {lead.followUps.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                            跟进纪要（{lead.followUps[0].date} · {lead.followUps[0].operator}）：
                            <span className="text-slate-700">{lead.followUps[0].content}</span>
                            <span className="ml-2 text-slate-600 font-medium">
                              [{lead.followUps[0].result}]
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Role-accurate Action Column */}
                      <div className="flex flex-wrap lg:flex-col gap-2 shrink-0 lg:w-36">
                        <button
                          onClick={() => openEnterpriseProfile(lead.id)}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          企业画像
                        </button>

                        {/* 管理员对“待推送”执行推送；对已推送未转化可调整分派 */}
                        {role === 'admin' && lead.status === '待推送' && (
                          <button
                            onClick={() => handleOpenPushModal(lead)}
                            className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                          >
                            <Send className="w-3.5 h-3.5" />
                            推送招商部门
                          </button>
                        )}

                        {role === 'admin' &&
                          lead.status !== '待推送' &&
                          lead.status !== '已转在谈项目' && (
                            <button
                              onClick={() => handleOpenPushModal(lead)}
                              className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                            >
                              调整推送部门
                            </button>
                          )}

                        {/* 招商部门专员执行跟进与转在谈项目 */}
                        {role === 'investment' &&
                          lead.status !== '待推送' &&
                          lead.status !== '已转在谈项目' && (
                            <>
                              <button
                                onClick={() => setFollowTarget(lead)}
                                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                              >
                                <MessageSquarePlus className="w-3.5 h-3.5 text-slate-500" />
                                记录跟进
                              </button>
                              <button
                                onClick={() => startConvertLeadToProject(lead.id)}
                                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                              >
                                <ArrowRightCircle className="w-3.5 h-3.5" />
                                转在谈项目
                              </button>
                            </>
                          )}

                        {/* 已转在谈项目：精准打开对应项目的详情抽屉 */}
                        {lead.status === '已转在谈项目' && lead.convertedProjectId && (
                          <button
                            onClick={() => openProjectDetail(lead.convertedProjectId!)}
                            className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                          >
                            查看入库项目 →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Push Modal (with AI Dispatch Recommendation) */}
      {pushTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-base font-bold text-slate-900">推送潜在投资企业至招商部门</h3>
            <p className="text-xs text-slate-500 mt-1">{pushTarget.companyName}</p>

            {pushAiReason && isAgentEnabled('lead_radar') && (
              <div className="mt-3 p-3 rounded-lg bg-indigo-50/50 border border-indigo-200/80 text-xs text-indigo-950 space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-indigo-800">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI 智能分发建议（已自动预选）
                </div>
                <p className="text-slate-600 leading-relaxed">{pushAiReason}</p>
              </div>
            )}

            <form onSubmit={handleConfirmPush} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">接收招商部门</label>
                <select
                  value={pushDept}
                  onChange={(e) => {
                    setPushDept(e.target.value);
                    setPushOwner(deptOwnerDefaults[e.target.value] || '项目专员');
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  {INVESTMENT_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">指定跟进负责人</label>
                <input
                  type="text"
                  value={pushOwner}
                  onChange={(e) => setPushOwner(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPushTarget(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700"
                >
                  确认推送
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Follow-up Modal */}
      {followTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-base font-bold text-slate-900">记录线索跟进情况</h3>
            <p className="text-xs text-slate-500 mt-1">{followTarget.companyName}</p>
            <form onSubmit={handleConfirmFollowUp} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">跟进结论</label>
                <select
                  value={followResult}
                  onChange={(e) => setFollowResult(e.target.value as LeadFollowUp['result'])}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="意向明确">意向明确（建议转在谈项目）</option>
                  <option value="持续接触">持续接触</option>
                  <option value="需进一步研判">需进一步研判</option>
                  <option value="暂缓">暂缓跟进</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">跟进纪要</label>
                <textarea
                  rows={4}
                  value={followContent}
                  onChange={(e) => setFollowContent(e.target.value)}
                  placeholder="填写拜访、电话对接结果、企业选址/政策核心诉求..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFollowTarget(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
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
    </div>
  );
};
