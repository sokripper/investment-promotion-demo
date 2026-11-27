import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEMO_TODAY, SUBJECT_TARGETS } from '../data/mockData';
import {
  downloadCsv,
  getIssueDeadlineInfo,
  getProjectIssueIndicator,
  getProjectRecentProgressInfo,
  getVisibleIssues,
  getVisibleProjects,
} from '../utils/helpers';
import { StageBadge } from './StatusBadges';

type TemplateKey = 'projects' | 'payout' | 'subjects' | 'issues';

interface MeetingExportModalProps {
  open: boolean;
  onClose: () => void;
  defaultTemplate?: TemplateKey;
}

export const MeetingExportModal: React.FC<MeetingExportModalProps> = ({
  open,
  onClose,
  defaultTemplate = 'projects',
}) => {
  const { role, profile, projects, issues, showToast } = useDemo();
  const [template, setTemplate] = useState<TemplateKey>(defaultTemplate);
  const [projectScope, setProjectScope] = useState<'all' | 'recent' | 'alert'>('all');

  const approvedProjects = useMemo(
    () =>
      getVisibleProjects(projects, issues, role, profile.department).filter(
        (p) => p.auditStatus === '已入库'
      ),
    [projects, issues, role, profile.department]
  );

  const visibleIssues = useMemo(
    () => getVisibleIssues(issues, role, profile.department),
    [issues, role, profile.department]
  );

  const scopedProjects = useMemo(() => {
    if (projectScope === 'recent') {
      return approvedProjects.filter((p) => getProjectRecentProgressInfo(p).isRecent);
    }
    if (projectScope === 'alert') {
      return approvedProjects.filter(
        (p) => getProjectIssueIndicator(p.id, issues).indicator !== '正常推进'
      );
    }
    return approvedProjects;
  }, [approvedProjects, projectScope, issues]);

  const payoutProjects = useMemo(
    () => approvedProjects.filter((p) => p.policyPayout?.applying),
    [approvedProjects]
  );

  const totalPayoutWan = useMemo(
    () => payoutProjects.reduce((s, p) => s + (p.policyPayout?.amountWan ?? 0), 0),
    [payoutProjects]
  );

  if (!open) return null;

  const scopeLabel = role === 'admin' || role === 'leader' ? '全区' : profile.department;

  const handleExportCsv = () => {
    if (template === 'projects') {
      const headers = [
        '序号',
        '项目编号',
        '项目名称',
        '投资企业',
        '产业大类',
        '招商主体',
        '联合协同',
        '总投资(亿元)',
        '拟用地(亩)',
        '当前阶段',
        '本周有新进展',
        '最新进展摘要',
        '预计开工时间',
        '卡点与责任单位',
      ];
      const rows = scopedProjects.map((p, idx) => {
        const recent = getProjectRecentProgressInfo(p);
        const activeIss = issues.filter((i) => i.projectId === p.id && i.status !== '已闭环');
        return [
          idx + 1,
          p.code,
          p.projectName,
          p.companyName,
          p.industryCategory || '工业',
          `${p.subjectType || '产业办'} · ${p.department}`,
          p.isCollaborative ? `是（${(p.collaborativeUnits || []).join('、')}）` : '否',
          p.investmentAmount,
          p.plannedLandArea,
          p.stage,
          recent.isRecent ? '是' : '否',
          recent.latestEntry ? `${recent.latestEntry.date} ${recent.latestEntry.title}` : '—',
          p.expectedStartDate,
          activeIss.length > 0
            ? activeIss.map((i) => `${i.title}（${i.assignedDept || '待分派'}）`).join('；')
            : '正常推进',
        ];
      });
      downloadCsv(`会议正式表_重点招商项目推进汇总_${scopeLabel}_${DEMO_TODAY}.csv`, headers, rows);
      showToast(`已导出《重点招商项目推进表》（${rows.length} 项 · 可直接下发开会）`);
      return;
    }

    if (template === 'payout') {
      const headers = [
        '序号',
        '项目名称',
        '投资企业',
        '当前阶段',
        '申报政策事项',
        '拟兑现资金(万元)',
        '核验状态',
        '责任部门',
      ];
      const rows = payoutProjects.map((p, idx) => [
        idx + 1,
        p.projectName,
        p.companyName,
        p.stage,
        p.policyPayout?.policyName || '',
        p.policyPayout?.amountWan || 0,
        p.policyPayout?.status || '',
        p.department,
      ]);
      rows.push(['合计', `共 ${payoutProjects.length} 个项目在申报`, '', '', '', totalPayoutWan, '', '']);
      downloadCsv(`会议正式表_全区政策兑现申报资金汇总_${DEMO_TODAY}.csv`, headers, rows);
      showToast(`已导出《政策兑现申报资金表》（合计 ${totalPayoutWan} 万元）`);
      return;
    }

    if (template === 'subjects') {
      const headers = [
        '主体类型',
        '单位名称',
        '一季度签约目标(个)',
        '已完成签约(个)',
        '目标完成率',
        '工业项目(个)',
        '服务业项目(个)',
        '多主体联合协同(个)',
      ];
      const rows = SUBJECT_TARGETS.map((s) => [
        s.subjectType,
        s.unitName,
        s.quarterTarget,
        s.signedCount,
        `${Math.round((s.signedCount / s.quarterTarget) * 100)}%`,
        s.industrialCount,
        s.serviceCount,
        s.collaborativeCount,
      ]);
      downloadCsv(`会议正式表_各招商主体一季度目标完成表_${DEMO_TODAY}.csv`, headers, rows);
      showToast('已导出《各招商主体季度考核完成表》');
      return;
    }

    // issues
    const headers = [
      '督办编号',
      '所属项目',
      '卡点标题',
      '问题分类',
      '主责单位',
      '时限与预警',
      '拆分子任务流转情况',
      '催办次数',
      '当前状态',
    ];
    const rows = visibleIssues.map((i) => {
      const dl = getIssueDeadlineInfo(i);
      const subs = (i.subTasks || [])
        .map((st) => `[${st.targetDept}] ${st.title}（${st.status}）`)
        .join('；');
      return [
        i.code,
        i.projectName,
        i.title,
        i.category,
        i.assignedDept || '待分派',
        `${i.deadline || '未设'}（${dl.label}）`,
        subs || '无拆分',
        i.urgeCount,
        i.status,
      ];
    });
    downloadCsv(`会议正式表_跨部门落地卡点督办台账_${scopeLabel}_${DEMO_TODAY}.csv`, headers, rows);
    showToast(`已导出《跨部门落地卡点督办台账》（${rows.length} 条）`);
  };

  const templates: { key: TemplateKey; label: string; desc: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'projects', label: '重点项目推进表', desc: '开会主表·含本周进展与卡点', icon: FileSpreadsheet },
    { key: 'payout', label: '政策兑现资金表', desc: `${payoutProjects.length}项 · ${totalPayoutWan}万元`, icon: Coins },
    { key: 'subjects', label: '招商主体考核表', desc: '工业/服务业/联合协同', icon: Target },
    { key: 'issues', label: '跨部门督办台账', desc: '含协办子任务流转状态', icon: ShieldAlert },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-6xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-gov-600" />
              <h2 className="text-base font-bold text-slate-900">开会一键出正式表（导出即发 · 零二次排版）</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              告别“表哥表姐”每周人工拼表：平时维护系统增量进展，开会按标准政务模板一键预览导出
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Template Selector Strip */}
        <div className="px-6 py-3 border-b border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-2.5 shrink-0 bg-white">
          {templates.map((t) => {
            const Icon = t.icon;
            const active = template === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTemplate(t.key)}
                className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                  active
                    ? 'border-gov-600 bg-gov-50/70 ring-1 ring-gov-500/30'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-gov-600' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <div className={`text-xs font-bold ${active ? 'text-gov-900' : 'text-slate-800'}`}>
                    {t.label}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{t.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sub-filter for Projects template */}
        {template === 'projects' && (
          <div className="px-6 py-2.5 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">汇报范围：</span>
              {[
                { k: 'all' as const, l: `全部在库 (${approvedProjects.length})` },
                {
                  k: 'recent' as const,
                  l: `仅本周有新进展 (${approvedProjects.filter((p) => getProjectRecentProgressInfo(p).isRecent).length})`,
                },
                {
                  k: 'alert' as const,
                  l: `仅存在卡点 (${approvedProjects.filter((p) => getProjectIssueIndicator(p.id, issues).indicator !== '正常推进').length})`,
                },
              ].map((opt) => (
                <button
                  key={opt.k}
                  onClick={() => setProjectScope(opt.k)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    projectScope === opt.k
                      ? 'bg-gov-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400">数据基准日：{DEMO_TODAY} · 范围：{scopeLabel}</span>
          </div>
        )}

        {/* Formal Table Preview Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="text-center border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {template === 'projects' && `《${scopeLabel}重点招商项目推进与卡点汇总表（会议正式版）》`}
                {template === 'payout' && '《全区招商项目政策兑现申报与资金需求汇总表》'}
                {template === 'subjects' && '《全区各招商主体一季度目标完成情况考核表》'}
                {template === 'issues' && `《${scopeLabel}跨部门落地卡点与协办子任务督办台账》`}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                制表单位：区投资促进中心 · 数据日期：{DEMO_TODAY} · 状态：已自动校验规范格式，导出即发
              </p>
            </div>

            {template === 'projects' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-y border-slate-300">
                      <th className="py-2 px-2.5 font-semibold w-10">序号</th>
                      <th className="py-2 px-2.5 font-semibold">项目名称 / 产业大类</th>
                      <th className="py-2 px-2.5 font-semibold">总投资 / 用地</th>
                      <th className="py-2 px-2.5 font-semibold">当前阶段</th>
                      <th className="py-2 px-2.5 font-semibold">最新推进动态</th>
                      <th className="py-2 px-2.5 font-semibold">存在卡点与责任部门</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {scopedProjects.map((p, i) => {
                      const recent = getProjectRecentProgressInfo(p);
                      const activeIss = issues.filter(
                        (iss) => iss.projectId === p.id && iss.status !== '已闭环'
                      );
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2.5 font-mono text-slate-500">{i + 1}</td>
                          <td className="py-2.5 px-2.5">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <span>{p.projectName}</span>
                              {recent.isRecent && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-50 text-gov-700 font-semibold shrink-0">
                                  本周更新
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {p.industryCategory || '工业'} · {p.department}
                              {p.isCollaborative ? ' · 联合协同' : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{p.investmentAmount} 亿元</div>
                            <div className="text-[11px] text-slate-500">{p.plannedLandArea} 亩</div>
                          </td>
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <StageBadge stage={p.stage} />
                          </td>
                          <td className="py-2.5 px-2.5 max-w-xs">
                            {recent.latestEntry ? (
                              <div>
                                <span className="font-mono text-[11px] text-gov-700 mr-1">
                                  [{recent.latestEntry.date.slice(5)}]
                                </span>
                                <span className="text-slate-700">{recent.latestEntry.title}</span>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 max-w-xs">
                            {activeIss.length === 0 ? (
                              <span className="text-emerald-700">正常推进</span>
                            ) : (
                              activeIss.map((iss) => (
                                <div key={iss.id} className="text-rose-700">
                                  • {iss.title}（{iss.assignedDept || '待分派'}）
                                </div>
                              ))
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {template === 'payout' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-amber-50 text-amber-950 border-y border-amber-200">
                      <th className="py-2 px-3 font-semibold">序号</th>
                      <th className="py-2 px-3 font-semibold">申报项目</th>
                      <th className="py-2 px-3 font-semibold">阶段</th>
                      <th className="py-2 px-3 font-semibold">申报政策条款</th>
                      <th className="py-2 px-3 font-semibold text-right">拟兑现资金(万元)</th>
                      <th className="py-2 px-3 font-semibold">核验状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payoutProjects.map((p, idx) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-mono">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{p.projectName}</td>
                        <td className="py-2.5 px-3">
                          <StageBadge stage={p.stage} />
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{p.policyPayout?.policyName}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-900">
                          {p.policyPayout?.amountWan.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                            {p.policyPayout?.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={4} className="py-2.5 px-3 text-right text-slate-700">
                        全区当前在申报政策兑现资金合计（共 {payoutProjects.length} 项）：
                      </td>
                      <td className="py-2.5 px-3 text-right text-base text-amber-700">
                        {totalPayoutWan.toLocaleString()} 万元
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {template === 'subjects' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-y border-slate-300">
                      <th className="py-2 px-3 font-semibold">招商主体</th>
                      <th className="py-2 px-3 font-semibold">责任单位</th>
                      <th className="py-2 px-3 font-semibold text-center">一季度目标</th>
                      <th className="py-2 px-3 font-semibold text-center">已签约</th>
                      <th className="py-2 px-3 font-semibold text-center">完成率</th>
                      <th className="py-2 px-3 font-semibold text-center">工业 / 服务业</th>
                      <th className="py-2 px-3 font-semibold text-center">联合协同项目</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {SUBJECT_TARGETS.map((s) => (
                      <tr key={s.subjectType}>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{s.subjectType}</td>
                        <td className="py-2.5 px-3 text-slate-700">{s.unitName}</td>
                        <td className="py-2.5 px-3 text-center">{s.quarterTarget}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-gov-700">{s.signedCount}</td>
                        <td className="py-2.5 px-3 text-center font-semibold">
                          {Math.round((s.signedCount / s.quarterTarget) * 100)}%
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          工业 {s.industrialCount} / 服务业 {s.serviceCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-indigo-700">
                          {s.collaborativeCount} 个
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {template === 'issues' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-y border-slate-300">
                      <th className="py-2 px-2.5 font-semibold">编号</th>
                      <th className="py-2 px-2.5 font-semibold">卡点事项与关联项目</th>
                      <th className="py-2 px-2.5 font-semibold">主责单位 / 时限</th>
                      <th className="py-2 px-2.5 font-semibold">拆分子任务流转明细</th>
                      <th className="py-2 px-2.5 font-semibold">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {visibleIssues.map((iss) => {
                      const dl = getIssueDeadlineInfo(iss);
                      return (
                        <tr key={iss.id}>
                          <td className="py-2.5 px-2.5 font-mono text-slate-500">{iss.code}</td>
                          <td className="py-2.5 px-2.5">
                            <div className="font-semibold text-slate-900">{iss.title}</div>
                            <div className="text-[11px] text-slate-500">{iss.projectName}</div>
                          </td>
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <div className="font-medium text-slate-800">{iss.assignedDept || '待分派'}</div>
                            <div className="text-[11px] text-rose-600">{dl.label}</div>
                          </td>
                          <td className="py-2.5 px-2.5">
                            {(iss.subTasks || []).length === 0 ? (
                              <span className="text-slate-400">暂未拆分外部子任务</span>
                            ) : (
                              (iss.subTasks || []).map((st) => (
                                <div key={st.id} className="text-[11px] text-slate-700">
                                  • [{st.targetDept}] {st.title}（{st.status}）
                                </div>
                              ))
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 whitespace-nowrap font-semibold">{iss.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>已按政务会议标准列宽与编码格式化，Excel 打开无乱码、可直接下发</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              打印 / 存 PDF
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gov-600 text-white text-xs font-semibold hover:bg-gov-700 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              一键导出正式 Excel (CSV)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
