import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  GitBranch,
  Plus,
  Send,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import {
  INDUSTRIES,
  INVESTMENT_DEPARTMENTS,
  SUBJECT_TARGETS,
} from '../data/mockData';
import { IndustryCategory, InternalLeadItem, SubjectUnitType } from '../types';
import { MeetingExportModal } from '../components/MeetingExportModal';

const DEPT_OWNERS: Record<string, string> = {
  新能源产业招商一局: '李雪晴',
  智能装备招商二局: '赵志伟',
  电子信息招商三局: '张浩然',
  生物医药招商四局: '刘思雅',
};

export const InternalLeadsPage: React.FC = () => {
  const {
    role,
    profile,
    projects,
    internalLeads,
    submitInternalLead,
    assignInternalLead,
    openProjectDetail,
  } = useDemo();

  const [subjectFilter, setSubjectFilter] = useState<'全部' | SubjectUnitType>('全部');
  const [showMeetingExport, setShowMeetingExport] = useState(false);

  // Submit internal lead modal
  const [showSubmit, setShowSubmit] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [industryCategory, setIndustryCategory] = useState<IndustryCategory>('工业');
  const [estimatedInvestment, setEstimatedInvestment] = useState('10');
  const [plannedLandArea, setPlannedLandArea] = useState('50');
  const [sourceSubjectType, setSourceSubjectType] = useState<SubjectUnitType>('街道');
  const [sourceUnit, setSourceUnit] = useState('高新东区街道办');
  const [summary, setSummary] = useState('');
  const [isCollaborative, setIsCollaborative] = useState(false);

  // Assign modal (for admin)
  const [assignTarget, setAssignTarget] = useState<InternalLeadItem | null>(null);
  const [assignDept, setAssignDept] = useState(INVESTMENT_DEPARTMENTS[0]);
  const [decisionNote, setDecisionNote] = useState('');
  const [convertNow, setConvertNow] = useState(true);

  const approvedProjects = useMemo(
    () => projects.filter((p) => p.auditStatus === '已入库'),
    [projects]
  );

  const totalStats = useMemo(() => {
    const target = SUBJECT_TARGETS.reduce((s, i) => s + i.quarterTarget, 0);
    const signed = SUBJECT_TARGETS.reduce((s, i) => s + i.signedCount, 0);
    const industrial = SUBJECT_TARGETS.reduce((s, i) => s + i.industrialCount, 0);
    const service = SUBJECT_TARGETS.reduce((s, i) => s + i.serviceCount, 0);
    const collab = SUBJECT_TARGETS.reduce((s, i) => s + i.collaborativeCount, 0);
    return {
      target,
      signed,
      pct: Math.round((signed / target) * 100),
      industrial,
      service,
      collab,
    };
  }, []);

  const filteredInternalLeads = useMemo(() => {
    if (subjectFilter === '全部') return internalLeads;
    return internalLeads.filter((l) => l.sourceSubjectType === subjectFilter);
  }, [internalLeads, subjectFilter]);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !projectName.trim()) return;
    submitInternalLead({
      companyName: companyName.trim(),
      projectName: projectName.trim(),
      industry,
      industryCategory,
      estimatedInvestment: Number(estimatedInvestment) || 8,
      plannedLandArea: Number(plannedLandArea) || 30,
      sourceSubjectType,
      sourceUnit,
      submitter: `${profile.name}（${sourceUnit}）`,
      summary: summary.trim() || '由基层主体走访引荐，提请区投促中心统筹评估分配。',
      isCollaborative,
    });
    setShowSubmit(false);
    setCompanyName('');
    setProjectName('');
    setSummary('');
  };

  const handleConfirmAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    assignInternalLead(
      assignTarget.id,
      assignDept,
      DEPT_OWNERS[assignDept] || '项目专员',
      decisionNote,
      convertNow
    );
    setAssignTarget(null);
    setDecisionNote('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">招商主体考核与内部线索分配</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            统筹产业办 / 街道 / 平台 / 驻点一季度签约目标（区分工业与服务业、联合协同），承接各主体内部报送线索并由区投促中心评估分配
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => setShowMeetingExport(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gov-600" />
            导出考核正式表
          </button>
          {role !== 'leader' && (
            <button
              onClick={() => setShowSubmit(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              提交内部线索
            </button>
          )}
        </div>
      </div>

      {/* Section 1: 各招商主体一季度进度考核 */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-gov-600" />
            <h2 className="text-sm font-bold text-slate-900">全区招商主体一季度目标进度</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-gov-700 font-semibold">
              总完成 {totalStats.signed} / {totalStats.target} 个（{totalStats.pct}%）
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
              工业项目 <strong className="text-slate-900">{totalStats.industrial}</strong> 个
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
              服务业项目 <strong className="text-emerald-900">{totalStats.service}</strong> 个
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              多主体联合协同 <strong>{totalStats.collab}</strong> 个
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {SUBJECT_TARGETS.map((s) => {
            const pct = Math.min(100, Math.round((s.signedCount / s.quarterTarget) * 100));
            const matchingProjects = approvedProjects.filter((p) => p.subjectType === s.subjectType);
            return (
              <div
                key={s.subjectType}
                className="rounded-xl border border-slate-200/90 p-4 bg-slate-50/40 hover:border-gov-300 transition-colors flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{s.subjectType}</span>
                    <span className="text-sm font-bold text-gov-700">{pct}%</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{s.unitName}</div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>一季度已签约 {s.signedCount} 个</span>
                      <span>目标 {s.quarterTarget} 个</span>
                    </div>
                    <div className="h-2 bg-slate-200/80 rounded-full overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-gov-600 rounded-full" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                      工业 {s.industrialCount}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-emerald-700">
                      服务业 {s.serviceCount}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                      协同 {s.collaborativeCount}
                    </span>
                  </div>
                </div>

                {/* Linked Sample Projects */}
                <div className="pt-2.5 border-t border-slate-200/70 space-y-1">
                  <div className="text-[10px] font-semibold text-slate-400">代表已完成 / 推进项目</div>
                  {matchingProjects.slice(0, 2).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => openProjectDetail(p.id)}
                      className="w-full text-left text-[11px] text-slate-700 hover:text-gov-700 truncate block"
                    >
                      • [{p.stage}] {p.projectName}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: 内部多部门线索提报与区投促中心分配 */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-gov-600" />
              多部门内部线索提报与投促分配（{filteredInternalLeads.length}）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              街道、产业办、平台公司、驻点小组上报内部线索 → 由区投促中心统一评估，同意实施即分派立项推进
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(['全部', '产业办', '街道', '平台', '驻点'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setSubjectFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  subjectFilter === st
                    ? 'bg-gov-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredInternalLeads.map((lead) => (
            <div
              key={lead.id}
              className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">{lead.code}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-gov-700 text-[11px] font-semibold">
                    {lead.sourceSubjectType} · {lead.sourceUnit}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {lead.industryCategory}
                  </span>
                  {lead.isCollaborative && (
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                      多主体联合协同
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      lead.status === '待投促分配'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : lead.status === '已转项目推进'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-gov-700'
                    }`}
                  >
                    {lead.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {lead.projectName}
                  <span className="text-xs font-normal text-slate-500 ml-2">
                    ({lead.companyName})
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{lead.summary}</p>
                <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  <span>拟总投资：{lead.estimatedInvestment} 亿元</span>
                  <span>拟用地：{lead.plannedLandArea} 亩</span>
                  <span>提报人：{lead.submitter}（{lead.submittedAt}）</span>
                  {lead.assignedDepartment && (
                    <span className="text-emerald-700 font-medium">
                      投促分配承接：{lead.assignedDepartment} · {lead.assignedOwner}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {role === 'admin' && lead.status === '待投促分配' ? (
                  <button
                    onClick={() => {
                      setAssignTarget(lead);
                      setAssignDept(INVESTMENT_DEPARTMENTS[0]);
                      setDecisionNote('');
                      setConvertNow(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gov-600 text-white text-xs font-semibold hover:bg-gov-700"
                  >
                    <Send className="w-3.5 h-3.5" />
                    评估并分配实施
                  </button>
                ) : (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    {lead.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Submit Internal Lead Modal */}
      {showSubmit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-gov-600" />
                多部门提交内部招商线索
              </h3>
              <button onClick={() => setShowSubmit(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">提报主体类型</label>
                  <select
                    value={sourceSubjectType}
                    onChange={(e) => {
                      const v = e.target.value as SubjectUnitType;
                      setSourceSubjectType(v);
                      const map: Record<SubjectUnitType, string> = {
                        街道: '高新东区街道办',
                        产业办: '区产业办（主导产业专班）',
                        平台: '区产投平台公司',
                        驻点: '深圳驻点招商办',
                      };
                      setSourceUnit(map[v]);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="街道">街道</option>
                    <option value="产业办">产业办</option>
                    <option value="平台">平台公司</option>
                    <option value="驻点">驻点招商</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">具体提报单位</label>
                  <input
                    type="text"
                    value={sourceUnit}
                    onChange={(e) => setSourceUnit(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">投资企业名称 *</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="例如：华光智能传感科技有限公司"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">拟建项目名称 *</label>
                <input
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="例如：华光高精度光学模组研发制造基地"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">产业大类</label>
                  <select
                    value={industryCategory}
                    onChange={(e) => setIndustryCategory(e.target.value as IndustryCategory)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="工业">工业</option>
                    <option value="服务业">服务业</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">拟总投资(亿)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={estimatedInvestment}
                    onChange={(e) => setEstimatedInvestment(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">拟用地(亩)</label>
                  <input
                    type="number"
                    value={plannedLandArea}
                    onChange={(e) => setPlannedLandArea(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">细分主导产业</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">线索情况与诉求说明</label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="简述企业扩产动因、用地/载体诉求及下一步洽谈安排..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCollaborative}
                  onChange={(e) => setIsCollaborative(e.target.checked)}
                  className="rounded border-slate-300 text-gov-600"
                />
                <span>标记为多主体联合协同招引项目</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmit(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-gov-600 text-white font-semibold hover:bg-gov-700"
                >
                  提交至区投促中心分配
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Assign Internal Lead Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">区投促中心评估与分配</h3>
              <button onClick={() => setAssignTarget(null)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
              <div className="font-bold text-slate-900">{assignTarget.projectName}</div>
              <div className="text-slate-500">
                来源：{assignTarget.sourceUnit} · 拟投 {assignTarget.estimatedInvestment} 亿元 · {assignTarget.industryCategory}
              </div>
            </div>
            <form onSubmit={handleConfirmAssign} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">指派承接招商部门</label>
                <select
                  value={assignDept}
                  onChange={(e) => setAssignDept(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {INVESTMENT_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}（负责人：{DEPT_OWNERS[d]}）
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">评估与推进意见</label>
                <textarea
                  rows={2}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="例如：符合本区主导产业方向，同意实施并纳入在谈项目跟踪。"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={convertNow}
                  onChange={(e) => setConvertNow(e.target.checked)}
                  className="rounded border-emerald-400 text-emerald-600"
                />
                <span className="font-medium">同意实施，立即立项转入项目库「在谈」阶段推进</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-gov-600 text-white font-semibold hover:bg-gov-700"
                >
                  确认分配
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MeetingExportModal
        open={showMeetingExport}
        onClose={() => setShowMeetingExport(false)}
        defaultTemplate="subjects"
      />
    </div>
  );
};
