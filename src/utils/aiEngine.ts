import { useEffect, useState } from 'react';
import { DEMO_TODAY, LAND_PARCELS } from '../data/mockData';
import {
  LandParcel,
  LeadEnterprise,
  ProjectIssue,
  ProjectRecord,
} from '../types';
import { daysBetween, getIssueDeadlineInfo } from './helpers';

/**
 * 轻量流式打字机 Hook（纯前端零延迟启动、离线稳定）
 */
export function useTypewriter(fullText: string, enabled = true, charsPerTick = 6, intervalMs = 18) {
  const [displayed, setDisplayed] = useState(enabled ? '' : fullText);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!enabled || !fullText) {
      setDisplayed(fullText);
      setStreaming(false);
      return;
    }
    let idx = 0;
    setDisplayed('');
    setStreaming(true);
    const timer = window.setInterval(() => {
      idx += charsPerTick;
      if (idx >= fullText.length) {
        setDisplayed(fullText);
        setStreaming(false);
        window.clearInterval(timer);
      } else {
        setDisplayed(fullText.slice(0, idx));
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [fullText, enabled, charsPerTick, intervalMs]);

  return { displayed, streaming };
}

/**
 * 1. 线索雷达简报与部门智能分发推荐
 */
export function buildLeadRadarBrief(leads: LeadEnterprise[]): string {
  const unpushed = leads.filter((l) => l.status === '待推送');
  const highScore = leads.filter((l) => l.matchScore >= 90 && l.status !== '已转在谈项目');
  const topNames = highScore.slice(0, 2).map((l) => `${l.companyName.slice(0, 6)}（${l.matchScore}分）`);
  return `监测到 ${unpushed.length} 条待分发扩产信号；高契合度重点标的：${topNames.join('、')}，建议优先锁定东区储能与智能装备载体。`;
}

export function recommendLeadDispatch(lead: LeadEnterprise): {
  department: string;
  owner: string;
  reason: string;
} {
  const mapping: Record<string, { department: string; owner: string; reason: string }> = {
    新能源及储能: {
      department: '新能源产业招商一局',
      owner: '李雪晴',
      reason: '该企业属新能源储能核心赛道，李雪晴当前负责东区储能基地2个同链条项目，具备现成载体测算经验。',
    },
    高端智能装备: {
      department: '智能装备招商二局',
      owner: '赵志伟',
      reason: '契合高端装备整机链主定位，赵志伟团队正推进汽车及机器人上下游配套招商。',
    },
    集成电路与电子信息: {
      department: '电子信息招商三局',
      owner: '张浩然',
      reason: '对口西区芯谷半导体载体资源，张浩然熟悉洁净厂房与环评前置衔接流程。',
    },
    生物医药与医疗器械: {
      department: '生物医药招商四局',
      owner: '刘思雅',
      reason: '匹配南部生命科学港GMP载体与污水处理接口专班。',
    },
    新材料: {
      department: '智能装备招商二局',
      owner: '赵志伟',
      reason: '航空碳纤维复材与区内低空经济装备主机厂高度协同，建议由二局联动对接。',
    },
  };
  return (
    mapping[lead.industry] || {
      department: '新能源产业招商一局',
      owner: '李雪晴',
      reason: '依据主导产业匹配度与当前团队在谈负荷综合推荐。',
    }
  );
}

/**
 * 2. 一页纸招商研判报告生成（支持外部线索、库内项目、任意查询企业）
 */
export function buildProfileFromProject(project: ProjectRecord): LeadEnterprise {
  const muIntensity =
    project.plannedLandArea > 0
      ? Math.round((project.investmentAmount * 10000) / project.plannedLandArea)
      : 1500;
  const matchScore = Math.min(97, Math.max(82, 84 + Math.round((muIntensity - 1000) / 180)));
  return {
    id: `proj:${project.id}`,
    companyName: project.companyName,
    creditCode: project.creditCode,
    legalPerson: project.legalPerson,
    registeredCapital: project.registeredCapital,
    establishedDate: '2018-06-15',
    headquarters: project.region,
    industry: project.industryType,
    signalType: '产能扩张',
    sourceChannel: `库内项目 · ${project.department}`,
    signalSummary: `当前处于「${project.stage}」阶段：${project.projectName}（计划投资 ${project.investmentAmount} 亿元，拟用地 ${project.plannedLandArea} 亩）。`,
    signalDate: project.submittedAt,
    estimatedInvestment: project.investmentAmount,
    matchScore,
    status: '已转在谈项目',
    assignedDepartment: project.department,
    assignedOwner: project.owner,
    convertedProjectId: project.id,
    qccInfo: {
      financingRound: project.investmentAmount >= 20 ? '产业龙头 / 战略融资' : '专精特新 / 成长型企业',
      revenueScale: `达产预计产值 ${Math.round(project.investmentAmount * 1.8)} 亿元/年`,
      patentsCount: 45 + (project.investmentAmount >= 20 ? 78 : 26),
      subsidiariesCount: project.investmentAmount >= 20 ? 9 : 4,
      riskLevel: '低风险',
      shareholders: [project.companyName.slice(0, 4) + '控股集团', '产业引导基金', '核心创始团队'],
    },
    industryAnalysis: {
      sectorTrend: `${project.industryType}处于高景气扩张周期，龙头产能加速向长三角核心园区集聚。`,
      chainPosition: `项目聚焦「${project.industryCategory || '工业'}」关键环节，亩均投资约 ${muIntensity.toLocaleString()} 万元/亩。`,
      localGapMatch: `契合本区「${project.region}」主导产业定位，可有效拉动上下游配套集聚。`,
      scores: [
        { subject: '产业契合', score: Math.min(98, matchScore + 2), fullMark: 100 },
        { subject: '技术壁垒', score: Math.min(96, matchScore), fullMark: 100 },
        { subject: '资本实力', score: project.investmentAmount >= 20 ? 94 : 86, fullMark: 100 },
        { subject: '亩均效益', score: muIntensity >= 1500 ? 95 : 85, fullMark: 100 },
        { subject: '落地可行性', score: project.stage === '在谈' ? 84 : 93, fullMark: 100 },
      ],
    },
    websiteInfo: {
      url: `www.${project.code.toLowerCase().replace(/[^a-z0-9]/g, '')}.com.cn`,
      latestNews: project.constructionContent,
      coreProducts: [project.industryType, project.projectName.slice(0, 12), '智能制造产线'],
    },
    policyOrientation: {
      nationalPolicies: [
        `国家「${project.industryType}」高质量发展与设备更新支持导向`,
        '省市先进制造业与现代服务业融合发展重点扶持目录',
      ],
      localIncentives: [
        project.policyPayout?.applying
          ? `${project.policyPayout.policyName}（拟兑现 ${project.policyPayout.amountWan} 万元）`
          : '重大产业项目落地专项扶持',
        '拿地即开工并联审批通道',
        '人才安居与研发设备补贴',
      ],
      complianceNote: `重点核查水（${project.utilitiesRequirement.water}）、电（${project.utilitiesRequirement.electricity}）等要素保障进度与环评准入。`,
    },
    followUps: [],
  };
}

export function buildProfileFromCompanyName(companyName: string): LeadEnterprise {
  const clean = companyName.trim();
  return {
    id: `custom:${clean}`,
    companyName: clean,
    creditCode: '91320100MA28DEMO9X',
    legalPerson: '企查查实时核验',
    registeredCapital: '10,000万元人民币',
    establishedDate: '2019-04-20',
    headquarters: '长三角产业核心区',
    industry: '战略性新兴产业',
    signalType: '对外投资',
    sourceChannel: '企业名称即时检索',
    signalSummary: `实时检索「${clean}」工商股权、专利技术与区域产业链契合度，支持一键生成招商研判专报。`,
    signalDate: DEMO_TODAY,
    estimatedInvestment: 10,
    matchScore: 88,
    status: '待推送',
    qccInfo: {
      financingRound: 'B+ 轮 / 专精特新“小巨人”',
      revenueScale: '年营收约 6~10 亿元（增速 > 35%）',
      patentsCount: 52,
      subsidiariesCount: 4,
      riskLevel: '低风险',
      shareholders: ['核心创始团队（52%）', '知名产业投资基金（31%）', '员工持股平台（17%）'],
    },
    industryAnalysis: {
      sectorTrend: '所属细分赛道具备国产替代与产能外溢趋势，近期扩产诉求明确。',
      chainPosition: '具备核心工艺与头部客户认证壁垒，属于强链补链优质标的。',
      localGapMatch: '与本区高新东区智造片区载体与供应链配套高度互补。',
      scores: [
        { subject: '产业契合', score: 90, fullMark: 100 },
        { subject: '技术壁垒', score: 88, fullMark: 100 },
        { subject: '资本实力', score: 85, fullMark: 100 },
        { subject: '亩均效益', score: 89, fullMark: 100 },
        { subject: '落地可行性', score: 87, fullMark: 100 },
      ],
    },
    websiteInfo: {
      url: '企查查 / 官网实时聚合',
      latestNews: `「${clean}」近一年新增核心发明专利与华东区业务布局动向，建议尽快安排首轮高层对接。`,
      coreProducts: ['核心智能装备', '关键材料/模组', '行业数字化解决方案'],
    },
    policyOrientation: {
      nationalPolicies: ['国家专精特新“小巨人”培育支持政策', '制造业高质量发展专项引导目录'],
      localIncentives: ['高标厂房租金减免', '设备投资补贴', '研发费用加计与人才绿卡'],
      complianceNote: '首轮洽谈建议重点核实企业近两年实缴纳税、用地强度及能耗环评指标。',
    },
    followUps: [],
  };
}

export function getProjectResearchSummary(project: ProjectRecord): {
  score: number;
  muIntensity: number;
  verdict: string;
  highlights: string[];
  riskAlert: string;
  bullets: string[];
} {
  const muIntensity =
    project.plannedLandArea > 0
      ? Math.round((project.investmentAmount * 10000) / project.plannedLandArea)
      : 1500;
  const score = Math.min(97, Math.max(82, 84 + Math.round((muIntensity - 1000) / 180)));
  const verdict = score >= 90 ? '重点推荐' : '建议推进';
  const highlights = [
    `亩均投资 ${muIntensity.toLocaleString()} 万/亩`,
    `${project.industryType}强链项目（${project.stage}）`,
  ];
  const riskAlert = project.policyPayout?.applying
    ? `正申报「${project.policyPayout.policyName}」${project.policyPayout.amountWan}万元，注意核验达产条款`
    : `重点跟进用电/环评保障（${project.utilitiesRequirement.electricity}）`;
  return {
    score,
    muIntensity,
    verdict,
    highlights,
    riskAlert,
    bullets: [
      `亩均投资约 ${muIntensity.toLocaleString()} 万元/亩（${muIntensity >= 1000 ? '达标' : '偏低需复核'}）`,
      `属「${project.industryType}」强链项目，当前处于「${project.stage}」阶段`,
      riskAlert,
    ],
  };
}

export function generateResearchReport(lead: LeadEnterprise): string {
  return `【一页纸招商研判专报】${lead.companyName}
生成日期：${DEMO_TODAY} ｜ 区域综合契合度：${lead.matchScore} / 100 分

一、外溢扩产动因与窗口期研判
• 触发信号：${lead.signalType}（${lead.signalDate}）— ${lead.signalSummary}
• 资本与经营底盘：${lead.qccInfo.financingRound}，${lead.qccInfo.revenueScale}，拥有有效专利 ${lead.qccInfo.patentsCount} 项，工商风险评级为「${lead.qccInfo.riskLevel}」。
• 窗口期判断：企业刚完成资本补充或大单锁定，未来 30~45 天为华东选址考察定案关键窗口。

二、本区产业链契合度与载体匹配
• 赛道卡位：${lead.industryAnalysis.chainPosition}
• 本地补链价值：${lead.industryAnalysis.localGapMatch}
• 拟投资规模约 ${lead.estimatedInvestment} 亿元，预计可形成强链拉动与规模级税收贡献。

三、建议匹配政策工具包
• 国家政策依据：${lead.policyOrientation.nationalPolicies.join('；')}
• 本区组合政策建议：${lead.policyOrientation.localIncentives.join(' + ')}

四、首轮洽谈切入点与前置风控提示
• 洽谈切入点：以现成可出让熟地/高标厂房 + 本地上下游客户场景订单对接作为首轮沟通抓手，避免单纯比拼补贴。
• 前置合规核查：${lead.policyOrientation.complianceNote}`;
}

/**
 * 3. 文档/纪要智能填报预置样本
 */
export interface SmartFillTemplate {
  id: string;
  fileName: string;
  docType: string;
  summary: string;
  fields: {
    companyName: string;
    contactName: string;
    contactPhone: string;
    projectName: string;
    source: string;
    investmentAmount: string;
    plannedLandArea: string;
    industryType: string;
    constructionContent: string;
    waterReq: string;
    elecReq: string;
    gasReq: string;
    enterpriseDemands: string;
  };
}

export const SMART_FILL_TEMPLATES: SmartFillTemplate[] = [
  {
    id: 'doc-1',
    fileName: '星辰固态电池选址考察洽谈纪要_1123.docx',
    docType: '考察会议纪要',
    summary: '识别出企业主体、10GWh固态电芯基地、32亿元投资、85亩用地及双回路供电诉求',
    fields: {
      companyName: '星辰固态电池科技（苏州）有限公司',
      contactName: '林致远 / 周凯（选址总监）',
      contactPhone: '139-1358-6620',
      projectName: '星辰 10GWh 半固态储能电芯华东智造基地',
      source: '信息推送平台线索转化',
      investmentAmount: '32',
      plannedLandArea: '85',
      industryType: '新能源及储能',
      constructionContent:
        '建设4条全自动半固态储能电芯涂布叠片产线、化成测试车间及固态电解质中试实验室，达产年产值约65亿元。',
      waterReq: '纯水及冷却循环水日均 450 吨',
      elecReq: '双回路 110kV 供电，容量 24,000 kVA',
      gasReq: '涂布烘干天然气 65 万立方米/年',
      enterpriseDemands: '希望锁定东区B-11熟地，申请重大装备补贴及绿电配额支持。',
    },
  },
  {
    id: 'doc-2',
    fileName: '智行具身机器人华东制造中心项目建议书.pdf',
    docType: '项目可研建议书',
    summary: '识别出深圳智行机器人、12亿元总投资、48亩新型产业用地及算力训练场诉求',
    fields: {
      companyName: '智行具身机器人系统（深圳）有限公司',
      contactName: '赵启明 / 许航（战略副总裁）',
      contactPhone: '186-7552-9108',
      projectName: '智行工业具身人形机器人华东整机总装与训练中心',
      source: '信息推送平台线索转化',
      investmentAmount: '12',
      plannedLandArea: '48',
      industryType: '高端智能装备',
      constructionContent:
        '新建年产5,000台工业具身机器人柔性总装线、关节减速器精密检测线及100P具身实训场。',
      waterReq: '生活及实验用水日均 90 吨',
      elecReq: '双电源 10kV，容量 6,500 kVA（含实训算力机房）',
      gasReq: '无工业燃气需求',
      enterpriseDemands: '倾向科研/新型产业用地(M0)，希望对接本地新能源车企总装产线试用场景。',
    },
  },
];

/**
 * 4. 智能选址地块匹配推荐
 */
export function recommendParcels(
  industryType: string,
  plannedLandArea: number
): { parcel: LandParcel; score: number; reason: string }[] {
  const candidates = LAND_PARCELS.filter((p) => p.status !== '已供地');
  return candidates
    .map((parcel) => {
      let score = 78;
      const reasons: string[] = [];

      // 面积匹配度
      const areaDiffRatio =
        plannedLandArea > 0 ? Math.abs(parcel.areaMu - plannedLandArea) / plannedLandArea : 0.3;
      if (areaDiffRatio <= 0.18) {
        score += 11;
        reasons.push(`面积高度贴合（地块 ${parcel.areaMu} 亩）`);
      } else if (parcel.areaMu >= plannedLandArea) {
        score += 6;
        reasons.push(`空间可承载（${parcel.areaMu} 亩）`);
      } else {
        score -= 8;
        reasons.push(`地块仅 ${parcel.areaMu} 亩，略小于拟用地需求`);
      }

      // 产业与片区匹配
      if (industryType === '新能源及储能' && parcel.zone.includes('东区')) {
        score += 8;
        reasons.push('位于东区储能与新材料走廊，110kV电力廊道完备');
      } else if (industryType === '集成电路与电子信息' && parcel.zone.includes('西区')) {
        score += 9;
        reasons.push('位于西区芯谷核心圈，M0科研与洁净配套成熟');
      } else if (industryType === '生物医药与医疗器械' && parcel.zone.includes('南部')) {
        score += 10;
        reasons.push('具备专业医药污水管网与集中蒸汽接口');
      } else if (industryType === '高端智能装备' && parcel.usage.includes('工业')) {
        score += 7;
        reasons.push(`${parcel.usage}承重与层高指标适配装备产线`);
      }

      if (parcel.status === '可出让') {
        score += 3;
        reasons.push('净地可即刻挂牌');
      }

      return {
        parcel,
        score: Math.min(98, Math.max(62, score)),
        reason: reasons.slice(0, 2).join('；'),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/**
 * 5. 项目审核预检与驳回理由自动起草
 */
export function runAuditPrecheck(
  project: ProjectRecord,
  allProjects: ProjectRecord[]
): {
  pass: boolean;
  intensityWanPerMu: number;
  checks: { ok: boolean; label: string; detail: string }[];
  suggestedRejectReason: string;
} {
  const intensityWanPerMu =
    project.plannedLandArea > 0
      ? Math.round((project.investmentAmount * 10000) / project.plannedLandArea)
      : 0;

  const intensityOk = intensityWanPerMu >= 1000 || project.plannedLandArea === 0;
  const utilitiesIncomplete =
    project.utilitiesRequirement.water.includes('待补充') ||
    project.utilitiesRequirement.electricity.includes('待补充') ||
    !project.utilitiesRequirement.electricity.trim();
  const duplicate = allProjects.some(
    (p) =>
      p.id !== project.id &&
      p.auditStatus === '已入库' &&
      p.creditCode === project.creditCode
  );

  const checks = [
    {
      ok: intensityOk,
      label: '亩均投资强度核验',
      detail: `测算约 ${intensityWanPerMu.toLocaleString()} 万元/亩（园区准入基准 ≥ 1,000 万元/亩）`,
    },
    {
      ok: !utilitiesIncomplete,
      label: '要素配套参数完整性',
      detail: utilitiesIncomplete
        ? '水电气配套存在“待补充”缺项，无法启动要素预审'
        : '水、电、气量化负荷指标齐备',
    },
    {
      ok: !duplicate,
      label: '信用代码查重校验',
      detail: duplicate
        ? '项目库中已存在同一投资主体入库记录，请核实是否为二期扩产'
        : '全区在库项目无重复冲突',
    },
  ];

  const pass = checks.every((c) => c.ok);
  const issuesList: string[] = [];
  if (!intensityOk) {
    issuesList.push(
      `当前拟用地 ${project.plannedLandArea} 亩、总投资 ${project.investmentAmount} 亿元，折合亩均投资强度仅 ${intensityWanPerMu} 万元/亩，低于园区 1,000 万元/亩准入标准，请核实固定资产投资构成或优化用地规模`
    );
  }
  if (utilitiesIncomplete) {
    issuesList.push('水电气配套量化参数尚未补充完整，请与企业工程部门确认峰值用电容量及日用水量');
  }
  if (duplicate) {
    issuesList.push('该企业统一社会信用代码在库内已有存量项目，请补充说明本次为独立新项目还是增资扩产');
  }

  const suggestedRejectReason =
    issuesList.length > 0
      ? issuesList.map((t, i) => `${i + 1}. ${t}；`).join('')
      : '请进一步补充投资强度测算明细与阶段推进计划后重新提交。';

  return { pass, intensityWanPerMu, checks, suggestedRejectReason };
}

/**
 * 6. 项目停滞自动预警（距最近一条时间轴记录 ≥ 25 天且未开工）
 */
export function getProjectStagnationDays(project: ProjectRecord): number | null {
  if (project.stage === '开工' || project.listStatus === '办结') return null;
  if (!project.timeline || project.timeline.length === 0) return null;
  const latestDate = project.timeline[project.timeline.length - 1].date;
  const diff = daysBetween(latestDate, DEMO_TODAY);
  return diff >= 25 ? diff : null;
}

/**
 * 7. 问题智能分派、逐级催办话术与闭环核验
 */
export function recommendIssueDispatch(issue: ProjectIssue): {
  dept: string;
  deadline: string;
  riskNote: string;
  reason: string;
} {
  const catMap: Record<
    ProjectIssue['category'],
    { dept: string; days: number; riskNote: string; reason: string }
  > = {
    征地拆迁: {
      dept: '区自然资源和规划局',
      days: 12,
      riskNote: '历史同类事项超期率偏高（需联动属地街道清表）',
      reason: '涉及红线征地补偿与清表移交，归口区自规局牵头属地街道办理。',
    },
    规划审批: {
      dept: '区自然资源和规划局',
      days: 10,
      riskNote: '常规审批周期 7~10 个工作日',
      reason: '控规指标调整、总平审查及用地规划许可属区自规局核心职责。',
    },
    水电气配套: {
      dept:
        issue.description.includes('电') || issue.title.includes('kV') || issue.title.includes('供电')
          ? '国网高新区供电公司'
          : '高新水务与燃气集团',
      days: 10,
      riskNote: '如涉及跨路廊道开挖需住建并联',
      reason: '依据问题描述中的负荷报装与管网路由诉求自动匹配专营保障单位。',
    },
    环评能评: {
      dept: '区生态环境分局',
      days: 8,
      riskNote: '建议前置指导特征污染物排放限值',
      reason: '涉及工艺废水纳管标准、粉尘及环评排放指标预审，对口区生态环境分局。',
    },
    政策兑现: {
      dept: '区行政审批服务局',
      days: 7,
      riskNote: '常规流转风险低',
      reason: '涉企政策审核与并联审批协调归口区行政审批服务局。',
    },
    融资用地: {
      dept: '区自然资源和规划局',
      days: 10,
      riskNote: '常规供地节点协同',
      reason: '工业用地弹性出让与供地手续由区自规局统筹。',
    },
  };

  const matched = catMap[issue.category];
  const baseDate = new Date(DEMO_TODAY + 'T00:00:00');
  baseDate.setDate(baseDate.getDate() + matched.days);
  const deadline = baseDate.toISOString().slice(0, 10);

  return {
    dept: matched.dept,
    deadline,
    riskNote: matched.riskNote,
    reason: matched.reason,
  };
}

export function generateEscalatingUrgeText(issue: ProjectIssue): {
  levelLabel: string;
  message: string;
} {
  const nextCount = issue.urgeCount + 1;
  const dl = getIssueDeadlineInfo(issue);
  if (nextCount === 1) {
    return {
      levelLabel: '一级提醒 · 常规进度跟进',
      message: `【工作提醒】贵单位承办的「${issue.title}」（关联项目：${issue.projectName}，时限：${issue.deadline || '近期'}）当前${dl.label}，请抓紧推进并在线反馈阶段性办理进展。`,
    };
  }
  if (nextCount === 2) {
    return {
      levelLabel: '二级预警 · 节点黄牌督促',
      message: `【二次催办预警】「${issue.title}」${dl.label}，已直接影响「${issue.projectName}」计划开工准备。请分管负责同志协调明确具体办结时间节点，于2日内上传办理复函！`,
    };
  }
  return {
    levelLabel: `三级督查 · 第 ${nextCount} 次红牌通报预警`,
    message: `【重点督查催办（第${nextCount}次）】「${issue.title}」持续超期未结，严重制约重大招商项目落地。若明日17:00前仍无实质性清障方案反馈，平台将自动转入区政府重点项目督查通报并提请分管区领导专题约谈协调！`,
  };
}

export function verifyIssueClosure(issue: ProjectIssue): {
  recommendedMode: 'resolve' | 'followup' | 'escalate';
  verdictLabel: string;
  reason: string;
} {
  const lastLog = issue.logs[issue.logs.length - 1];
  const content = lastLog?.content || '';
  const hasAttachments = Boolean(lastLog?.attachments && lastLog.attachments.length > 0);

  if (content.includes('超出') || content.includes('建议提请') || content.includes('多部门')) {
    return {
      recommendedMode: 'escalate',
      verdictLabel: '建议【升级协调】',
      reason: '责任单位回复涉及跨部门权责交叉，单部门无法独立拍板，建议提请分管区领导上会统筹。',
    };
  }
  if (hasAttachments && (content.includes('答复单') || content.includes('批复') || content.includes('完成'))) {
    return {
      recommendedMode: 'resolve',
      verdictLabel: '建议【确认闭环】',
      reason: `责任单位已给出明确技术路径并上传佐证附件（${lastLog.attachments?.join('、')}），核心诉求已落实。`,
    };
  }
  return {
    recommendedMode: 'followup',
    verdictLabel: '建议【继续追问】',
    reason: '当前反馈仅说明阶段性意向，尚未提供盖章回执或明确完工日期，建议追问具体节点。',
  };
}

/**
 * 8. 数据图谱智能问数与招商周报生成
 */
export function answerDataCopilotQuery(
  promptKey: string,
  projects: ProjectRecord[],
  issues: ProjectIssue[],
  leads: LeadEnterprise[]
): string {
  const approved = projects.filter((p) => p.auditStatus === '已入库');
  const pendingAudit = projects.filter((p) => p.auditStatus === '待审核');
  const overdueIssues = issues.filter(
    (i) => i.status !== '已闭环' && getIssueDeadlineInfo(i).state === 'overdue'
  );
  const activeIssues = issues.filter((i) => i.status !== '已闭环');
  const closedIssues = issues.filter((i) => i.status === '已闭环');
  const rate = issues.length > 0 ? Math.round((closedIssues.length / issues.length) * 100) : 100;

  if (promptKey.includes('新能源')) {
    const neProjects = approved.filter((p) => p.industryType === '新能源及储能');
    const neInvest = neProjects.reduce((s, p) => s + p.investmentAmount, 0).toFixed(1);
    const neIssues = activeIssues.filter((i) =>
      neProjects.some((p) => p.id === i.projectId)
    );
    return `【新能源及储能赛道实时盘点】
1. 入库项目规模：当前已入库 ${neProjects.length} 个项目，计划总投资 ${neInvest} 亿元（另有 ${pendingAudit.filter((p) => p.industryType === '新能源及储能').length} 个在谈项目待审核入库）。
2. 代表性项目：${neProjects.map((p) => `「${p.projectName}」（${p.investmentAmount}亿元·${p.stage}）`).join('、')}。
3. 当前未闭环卡点（共 ${neIssues.length} 项）：
${neIssues.map((i) => `   • [${i.status}] ${i.title}（责任单位：${i.assignedDept || '待分派'}，${getIssueDeadlineInfo(i).label}）`).join('\n') || '   • 暂无阻塞卡点'}`;
  }

  if (promptKey.includes('超期') || promptKey.includes('协同') || promptKey.includes('督办')) {
    return `【全区问题协同与超期督办扫描】
1. 总体办结率：累计登记问题 ${issues.length} 项，已闭环 ${closedIssues.length} 项，办结率 ${rate}%，在办 ${activeIssues.length} 项。
2. 红牌超期事项（${overdueIssues.length} 项）：
${overdueIssues.map((i) => `   • ${i.code}「${i.title}」— 责任单位：${i.assignedDept}，${getIssueDeadlineInfo(i).label}，累计催办 ${i.urgeCount} 次。`).join('\n') || '   • 当前无超期事项。'}
3. 升级协调事项：${issues.filter((i) => i.status === '已升级协调').map((i) => `「${i.title}」（${i.escalationNote || '待上会'}）`).join('；') || '无'}。`;
  }

  // 默认生成完整招商周报 / 专报
  const totalInvest = approved.reduce((s, p) => s + p.investmentAmount, 0).toFixed(1);
  return `【全区招商引资与项目推进工作周报（截至 ${DEMO_TODAY}）】

一、项目招引与储备进展
• 线索研判：信息推送平台在库高潜企业线索 ${leads.length} 条，已转化入库 ${leads.filter((l) => l.status === '已转在谈项目').length} 条，待跟进/跟进中 ${leads.filter((l) => l.status === '跟进中' || l.status === '已推送待跟进').length} 条。
• 项目入库：全区已入库重点项目 ${approved.length} 个，计划总投资 ${totalInvest} 亿元；其中在谈/签约 ${approved.filter((p) => p.stage === '在谈' || p.stage === '签约').length} 个，开工/施工/投产及兑现 ${approved.filter((p) => ['开工', '施工', '投产', '政策兑现'].includes(p.stage)).length} 个；另有 ${pendingAudit.length} 个新项目待审核入库。

二、要素保障与问题督办情况
• 问题协同总览：累计流转卡点问题 ${issues.length} 项，整体办结率 ${rate}%。
• 重点盯办提示：当前超期未结 ${overdueIssues.length} 项${overdueIssues[0] ? `（重点关注：${overdueIssues[0].projectName}—${overdueIssues[0].title}）` : ''}，待提交人确认闭环 ${issues.filter((i) => i.status === '待提交人确认').length} 项。

三、下周重点工作建议
1. 加快推进「星辰固态电池」「智行具身机器人」等高契合度线索实地考察与选址锁地；
2. 针对东区A-03地块清表及110kV廊道跨区事项，建议纳入本周四分管区领导要素保障专题会集中销号。`;
}
