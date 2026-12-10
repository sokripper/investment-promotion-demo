import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import {
  COLLABORATOR_DEPARTMENTS,
  DEMO_TODAY,
  INDUSTRIES,
  INVESTMENT_DEPARTMENTS,
  LAND_PARCELS,
  QCC_DIRECTORY,
  REGIONS,
} from '../data/mockData';
import { ProjectStage, QccDirectoryItem } from '../types';
import { ParkMapPicker } from '../components/ParkMapPicker';
import {
  recommendParcels,
  SMART_FILL_TEMPLATES,
  SmartFillTemplate,
} from '../utils/aiEngine';

export const ProjectReportPage: React.FC = () => {
  const {
    role,
    profile,
    leads,
    projects,
    draftFromLeadId,
    editingRejectedProjectId,
    returnOrigin,
    goBackFromSecondary,
    submitNewProject,
    isAgentEnabled,
    showToast,
  } = useDemo();

  const editingProject = editingRejectedProjectId
    ? projects.find((p) => p.id === editingRejectedProjectId)
    : undefined;
  const sourceLead = draftFromLeadId ? leads.find((l) => l.id === draftFromLeadId) : undefined;

  // 企业信息与企查查自动联想状态
  const [companyName, setCompanyName] = useState('');
  const [creditCode, setCreditCode] = useState('');
  const [legalPerson, setLegalPerson] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [registeredCapital, setRegisteredCapital] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [investorIntro, setInvestorIntro] = useState('');
  const [qccVerified, setQccVerified] = useState(false);
  const [qccLocked, setQccLocked] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionBoxRef = useRef<HTMLDivElement>(null);

  // 项目信息
  const [source, setSource] = useState('产业链以商招商');
  const [infoAcquiredDate, setInfoAcquiredDate] = useState(DEMO_TODAY);
  const [projectName, setProjectName] = useState('');
  const [projectLevel, setProjectLevel] = useState<'重点项目' | '一般项目'>('重点项目');
  const [investmentAmount, setInvestmentAmount] = useState('15');
  const [plannedLandArea, setPlannedLandArea] = useState('80');
  const [industryType, setIndustryType] = useState(INDUSTRIES[0]);
  const [constructionContent, setConstructionContent] = useState('');
  const [expectedStartDate, setExpectedStartDate] = useState('2027-04-01');
  const [expectedProductionDate, setExpectedProductionDate] = useState('2028-06-30');
  const [waterReq, setWaterReq] = useState('日均用水 300 吨');
  const [elecReq, setElecReq] = useState('双回路 10kV，容量 10,000 kVA');
  const [gasReq, setGasReq] = useState('年用气 30 万立方米');
  const [enterpriseDemands, setEnterpriseDemands] = useState('');
  const [stage, setStage] = useState<ProjectStage>('在谈');
  const [region, setRegion] = useState(REGIONS[0]);
  const [department, setDepartment] = useState(
    role === 'investment' ? profile.department : INVESTMENT_DEPARTMENTS[0]
  );
  const [owner, setOwner] = useState(role === 'investment' ? profile.name : '李雪晴');

  // 选址信息
  const [address, setAddress] = useState('高新东区储能装备基地 B-11 地块');
  const [mapX, setMapX] = useState(78);
  const [mapY, setMapY] = useState(52);
  const [lng, setLng] = useState(118.8592);
  const [lat, setLat] = useState(32.0788);
  const [parcelId, setParcelId] = useState<string | undefined>('parcel-2');
  const [parcelName, setParcelName] = useState<string | undefined>('东区储能装备基地 B-11 地块');

  // 初始问题与附件
  const [initialIssueNote, setInitialIssueNote] = useState('');
  const [initialCoordDept, setInitialCoordDept] = useState('');
  const [sitePhotos, setSitePhotos] = useState<
    { name: string; caption: string; date: string; colorTag: string; previewUrl?: string }[]
  >([{ name: '意向地块现场踏勘实拍_01.jpg', caption: '现场踏勘照片', date: DEMO_TODAY, colorTag: 'blue' }]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // AI 智能识表弹窗状态（支持真实文件上传 + 粘贴纪要文本 + 演示示例）
  const [showSmartFillModal, setShowSmartFillModal] = useState(false);
  const [smartFillTab, setSmartFillTab] = useState<'upload' | 'paste'>('upload');
  const [pasteMemoText, setPasteMemoText] = useState('');
  const [parsingDocName, setParsingDocName] = useState<string | null>(null);
  const [aiFilledBanner, setAiFilledBanner] = useState<string | null>(null);
  const aiDocInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionBoxRef.current && !suggestionBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (editingProject) {
      setCompanyName(editingProject.companyName);
      setCreditCode(editingProject.creditCode);
      setLegalPerson(editingProject.legalPerson);
      setIndustry(editingProject.industry);
      setRegisteredCapital(editingProject.registeredCapital);
      setContactName(editingProject.contactName);
      setContactPhone(editingProject.contactPhone);
      setInvestorIntro(editingProject.investorIntro);
      setSource(editingProject.source);
      setInfoAcquiredDate(editingProject.infoAcquiredDate);
      setProjectName(editingProject.projectName);
      setProjectLevel(
        editingProject.projectLevel ||
          (editingProject.investmentAmount >= 15 ? '重点项目' : '一般项目')
      );
      setInvestmentAmount(String(editingProject.investmentAmount));
      setPlannedLandArea(String(editingProject.plannedLandArea));
      setIndustryType(editingProject.industryType);
      setConstructionContent(editingProject.constructionContent);
      setExpectedStartDate(editingProject.expectedStartDate);
      setExpectedProductionDate(editingProject.expectedProductionDate);
      setWaterReq(editingProject.utilitiesRequirement.water);
      setElecReq(editingProject.utilitiesRequirement.electricity);
      setGasReq(editingProject.utilitiesRequirement.gas);
      setEnterpriseDemands(editingProject.enterpriseDemands);
      setStage(editingProject.stage);
      setRegion(editingProject.region);
      setDepartment(editingProject.department);
      setOwner(editingProject.owner);
      setAddress(editingProject.location.address);
      setMapX(editingProject.location.mapX);
      setMapY(editingProject.location.mapY);
      setLng(editingProject.location.lng);
      setLat(editingProject.location.lat);
      setParcelId(editingProject.location.parcelId);
      setParcelName(editingProject.location.parcelName);
      setInitialIssueNote(editingProject.initialIssueNote || '');
      setInitialCoordDept(editingProject.initialCoordDept || '');
      setSitePhotos(editingProject.sitePhotos);
      setQccVerified(true);
      setQccLocked(true);
      return;
    }

    if (sourceLead) {
      setCompanyName(sourceLead.companyName);
      setCreditCode(sourceLead.creditCode);
      setLegalPerson(sourceLead.legalPerson);
      setIndustry(sourceLead.industry);
      setIndustryType(sourceLead.industry);
      setRegisteredCapital(sourceLead.registeredCapital);
      setInvestorIntro(
        `${sourceLead.qccInfo.financingRound}；${sourceLead.qccInfo.revenueScale}；核心产品：${sourceLead.websiteInfo.coreProducts.join('、')}。`
      );
      setSource('信息推送平台线索转化');
      setInfoAcquiredDate(sourceLead.signalDate);
      setProjectName(`${sourceLead.companyName.slice(0, 6)}华东智能制造及研发基地项目`);
      setInvestmentAmount(String(sourceLead.estimatedInvestment));
      setConstructionContent(sourceLead.signalSummary);
      setDepartment(
        sourceLead.assignedDepartment ||
          (role === 'investment' ? profile.department : INVESTMENT_DEPARTMENTS[0])
      );
      setOwner(sourceLead.assignedOwner || profile.name);
      setQccVerified(true);
      setQccLocked(true);
    }
  }, [editingProject, sourceLead, role, profile.department, profile.name]);

  // 企查查输入即联想候选列表（>=2字自动匹配；聚焦未核验时展示常搜候选方便演示）
  const qccSuggestions = useMemo(() => {
    const q = companyName.trim().toLowerCase();
    if (!q) return QCC_DIRECTORY.slice(0, 5);
    return QCC_DIRECTORY.filter(
      (item) =>
        item.companyName.toLowerCase().includes(q) ||
        item.industry.toLowerCase().includes(q) ||
        item.legalPerson.toLowerCase().includes(q)
    );
  }, [companyName]);

  const applyQccItem = (item: QccDirectoryItem) => {
    setCompanyName(item.companyName);
    setCreditCode(item.creditCode);
    setLegalPerson(item.legalPerson);
    setIndustry(item.industry);
    setIndustryType(item.industry);
    setRegisteredCapital(item.registeredCapital);
    setInvestorIntro(item.intro);
    setQccVerified(true);
    setQccLocked(true);
    setShowSuggestions(false);
  };

  // AI 智能解析示例模板或真实上传文件/粘贴纪要文本
  const applySmartFillTemplate = (tpl: SmartFillTemplate, sourceLabel?: string) => {
    setShowSmartFillModal(false);
    setParsingDocName(sourceLabel || tpl.fileName);
    window.setTimeout(() => {
      const matchedQcc = QCC_DIRECTORY.find((q) => q.companyName === tpl.fields.companyName);
      if (matchedQcc) {
        applyQccItem(matchedQcc);
      } else {
        setCompanyName(tpl.fields.companyName);
      }
      setContactName(tpl.fields.contactName);
      setContactPhone(tpl.fields.contactPhone);
      setProjectName(tpl.fields.projectName);
      setSource(tpl.fields.source);
      setInvestmentAmount(tpl.fields.investmentAmount);
      setPlannedLandArea(tpl.fields.plannedLandArea);
      setIndustryType(tpl.fields.industryType);
      setConstructionContent(tpl.fields.constructionContent);
      setWaterReq(tpl.fields.waterReq);
      setElecReq(tpl.fields.elecReq);
      setGasReq(tpl.fields.gasReq);
      setEnterpriseDemands(tpl.fields.enterpriseDemands);
      setParsingDocName(null);
      setAiFilledBanner(
        `已从「${sourceLabel || tpl.fileName}」自动抽取企业工商、投资规模与配套要素，请复核后提交`
      );
    }, 650);
  };

  const extractFromFreeText = (rawText: string, label: string) => {
    setShowSmartFillModal(false);
    setParsingDocName(label);
    window.setTimeout(() => {
      const matchedQcc =
        QCC_DIRECTORY.find(
          (q) =>
            rawText.includes(q.companyName.slice(0, 4)) ||
            rawText.includes(q.legalPerson)
        ) || null;
      if (matchedQcc) {
        applyQccItem(matchedQcc);
      }
      const investMatch = rawText.match(/(\d+(?:\.\d+)?)\s*亿/);
      const areaMatch = rawText.match(/(\d+(?:\.\d+)?)\s*亩/);
      const phoneMatch = rawText.match(/1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/);
      if (investMatch) setInvestmentAmount(investMatch[1]);
      if (areaMatch) setPlannedLandArea(areaMatch[1]);
      if (phoneMatch) setContactPhone(phoneMatch[0]);
      if (matchedQcc) {
        setProjectName(`${matchedQcc.companyName.slice(0, 6)}华东智造与研发基地项目`);
      } else if (!projectName) {
        setProjectName('重点产业扩产研发基地项目（AI 抽取草稿）');
      }
      setConstructionContent(rawText.slice(0, 140));
      setParsingDocName(null);
      setAiFilledBanner(`已从「${label}」抽取关键指标并回填表单，请核对补充`);
    }, 650);
  };

  const handleRealAiFileUpload = (file: File) => {
    const nameLower = file.name.toLowerCase();
    if (nameLower.endsWith('.txt') || nameLower.endsWith('.md')) {
      const reader = new FileReader();
      reader.onload = () => {
        const txt = String(reader.result || '');
        if (txt.trim().length > 10) {
          extractFromFreeText(txt, file.name);
        } else {
          applySmartFillTemplate(SMART_FILL_TEMPLATES[0], file.name);
        }
      };
      reader.readAsText(file);
      return;
    }
    const chosenTpl =
      file.name.includes('机器人') || file.name.includes('智行')
        ? SMART_FILL_TEMPLATES[1]
        : SMART_FILL_TEMPLATES[0];
    applySmartFillTemplate(chosenTpl, file.name);
  };

  // AI 选址推荐计算
  const recommendedParcels = useMemo(
    () => recommendParcels(industryType, Number(plannedLandArea) || 0),
    [industryType, plannedLandArea]
  );

  const handleRealPhotoUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((f) => ({
      name: f.name,
      caption: '本地上传现场照片',
      date: DEMO_TODAY,
      colorTag: 'blue',
      previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined,
    }));
    setSitePhotos((prev) => [...prev, ...added]);
  };

  const handleAddMockPhoto = () => {
    const idx = sitePhotos.length + 1;
    const names = [
      `项目地块红线航拍图_0${idx}.jpg`,
      `企业考察座谈现场_0${idx}.jpg`,
      `意向地块周边路网实景_0${idx}.jpg`,
    ];
    setSitePhotos((prev) => [
      ...prev,
      {
        name: names[idx % names.length],
        caption: '现场勘察佐证照片',
        date: DEMO_TODAY,
        colorTag: 'blue',
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !projectName.trim()) {
      showToast('请完善企业名称与项目名称', 'warning');
      return;
    }

    submitNewProject({
      editingProjectId: editingProject?.id,
      fromLeadId: sourceLead?.id ?? editingProject?.fromLeadId,
      companyName: companyName.trim(),
      creditCode: creditCode.trim() || '91320100MA28DEMO99X',
      legalPerson: legalPerson.trim() || '待核验',
      industry,
      registeredCapital: registeredCapital.trim() || '10,000万元人民币',
      contactName: contactName.trim() || '企业项目负责人',
      contactPhone: contactPhone.trim() || '138-0000-8888',
      investorIntro: investorIntro.trim() || '拟投资企业简介。',
      source,
      infoAcquiredDate,
      projectName: projectName.trim(),
      projectLevel,
      investmentAmount: Number(investmentAmount) || 0,
      plannedLandArea: Number(plannedLandArea) || 0,
      industryType,
      constructionContent: constructionContent.trim() || '新建智能化产线及研发配套设施。',
      expectedStartDate,
      expectedProductionDate,
      utilitiesRequirement: {
        water: waterReq,
        electricity: elecReq,
        gas: gasReq,
      },
      enterpriseDemands: enterpriseDemands.trim() || '暂无特殊诉求',
      stage,
      listStatus: '正常',
      region,
      department,
      owner,
      location: {
        address,
        lng,
        lat,
        mapX,
        mapY,
        parcelId,
        parcelName,
      },
      initialIssueNote: initialIssueNote.trim() || undefined,
      initialCoordDept: initialCoordDept || undefined,
      sitePhotos,
    });
  };

  const lockedFieldClass = qccLocked
    ? 'w-full px-3 py-2 text-sm bg-slate-50 text-slate-600 border border-slate-200/80 rounded-lg cursor-default focus:outline-none'
    : 'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-5xl mx-auto pb-8">
      {/* Clean Secondary Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBackFromSecondary}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回{returnOrigin.label}
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-slate-900">
              {editingProject ? '修改已驳回项目' : '在谈项目上报与选址登记'}
            </h1>
            {sourceLead && !editingProject && (
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                由线索转化带入
              </span>
            )}
          </div>
        </div>

        {/* AI Smart Fill Trigger -> Opens Formal Upload & Paste Modal */}
        {isAgentEnabled('smart_fill') && !editingProject && (
          <button
            type="button"
            disabled={Boolean(parsingDocName)}
            onClick={() => setShowSmartFillModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100/70 transition-colors"
          >
            {parsingDocName ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                正在解析「{parsingDocName.slice(0, 12)}...」
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                AI 上传纪要/可研自动填表
              </>
            )}
          </button>
        )}
      </div>

      {/* Subtle AI extraction notice */}
      {aiFilledBanner && (
        <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 px-3.5 py-2 flex items-center justify-between text-xs text-indigo-900">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            {aiFilledBanner}
          </span>
          <button
            type="button"
            onClick={() => setAiFilledBanner(null)}
            className="text-indigo-600 hover:text-indigo-800 font-medium"
          >
            知道了
          </button>
        </div>
      )}

      {/* Reject Reason Alert (only when editing rejected project) */}
      {editingProject && editingProject.rejectReason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900">
            <span className="font-bold">退回修改意见（{editingProject.auditor}）：</span>
            {editingProject.rejectReason}
          </div>
        </div>
      )}

      {/* Section 1: 企业信息（输入即联想自动带出，无手动按钮） */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">企业主体信息</h2>
            {qccVerified ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                <CheckCircle2 className="w-3 h-3" />
                企查查 · 已核验
              </span>
            ) : (
              <span className="text-xs text-slate-400">输入企业名称自动联想工商信息</span>
            )}
          </div>
          {qccVerified && (
            <button
              type="button"
              onClick={() => setQccLocked((v) => !v)}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-gov-700 transition-colors"
            >
              {qccLocked ? (
                <>
                  <Unlock className="w-3 h-3" />
                  解锁编辑工商字段
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3" />
                  锁定工商字段
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Type-ahead Autocomplete Input */}
          <div className="md:col-span-2 relative" ref={suggestionBoxRef}>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              企业名称 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={companyName}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                const val = e.target.value;
                setCompanyName(val);
                setQccVerified(false);
                setQccLocked(false);
                setShowSuggestions(true);
              }}
              placeholder="输入企业名称关键字（如：星辰、华擎、智行、蔚蓝、康泰诺）自动联想..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gov-500/20 focus:border-gov-500"
              required
            />

            {/* Dropdown Suggestions */}
            {showSuggestions && qccSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-20 max-h-60 overflow-y-auto">
                <div className="px-3 py-1 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>企查查工商实时联想结果（点击即自动回填）</span>
                  <span>共 {qccSuggestions.length} 家</span>
                </div>
                {qccSuggestions.map((item) => (
                  <button
                    key={item.creditCode}
                    type="button"
                    onClick={() => applyQccItem(item)}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {item.companyName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        法人：{item.legalPerson} · 注册资本：{item.registeredCapital} · {item.industry}
                      </div>
                    </div>
                    <span className="text-[11px] text-gov-600 shrink-0 font-medium">选用</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">统一社会信用代码</label>
            <input
              type="text"
              readOnly={qccLocked}
              value={creditCode}
              onChange={(e) => setCreditCode(e.target.value)}
              placeholder="选中企业后自动回填"
              className={`${lockedFieldClass} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">法定代表人</label>
            <input
              type="text"
              readOnly={qccLocked}
              value={legalPerson}
              onChange={(e) => setLegalPerson(e.target.value)}
              placeholder="选中企业后自动回填"
              className={lockedFieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">所属行业</label>
            <input
              type="text"
              readOnly={qccLocked}
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className={lockedFieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">注册资本</label>
            <input
              type="text"
              readOnly={qccLocked}
              value={registeredCapital}
              onChange={(e) => setRegisteredCapital(e.target.value)}
              placeholder="选中企业后自动回填"
              className={lockedFieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">企业联系人</label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="例如：张总监（副总裁）"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">联系电话</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="例如：138-0013-8000"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">投资主体简介</label>
            <textarea
              rows={2}
              value={investorIntro}
              onChange={(e) => setInvestorIntro(e.target.value)}
              placeholder="简述投资方背景、主营业务、行业地位、上市或融资情况..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
            />
          </div>
        </div>
      </div>

      {/* Section 2: 项目信息 */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-bold text-slate-900">项目与要素配套参数</h2>
          {Number(plannedLandArea) > 0 && Number(investmentAmount) > 0 && (
            <span className="text-xs text-slate-500">
              当前折算亩均投资：
              <strong
                className={
                  (Number(investmentAmount) * 10000) / Number(plannedLandArea) >= 1000
                    ? 'text-slate-800 ml-1'
                    : 'text-amber-700 ml-1'
                }
              >
                {Math.round((Number(investmentAmount) * 10000) / Number(plannedLandArea)).toLocaleString()} 万元/亩
              </strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              项目名称 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="例如：星辰 10GWh 固态储能电芯华东智能制造基地"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-gov-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">项目分级</label>
            <select
              value={projectLevel}
              onChange={(e) => setProjectLevel(e.target.value as '重点项目' | '一般项目')}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="重点项目">重点项目（区级重点督导）</option>
              <option value="一般项目">一般项目</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">项目阶段</label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as ProjectStage)}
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
            <label className="block text-xs font-medium text-slate-700 mb-1">项目来源</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="信息推送平台线索转化">信息推送平台线索转化</option>
              <option value="产业链以商招商">产业链以商招商</option>
              <option value="驻点招商小组拜访">驻点招商小组拜访</option>
              <option value="重大展会对接">重大展会对接</option>
              <option value="存量企业增资扩产">存量企业增资扩产</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">获取项目信息时间</label>
            <input
              type="date"
              value={infoAcquiredDate}
              onChange={(e) => setInfoAcquiredDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">产业类型</label>
            <select
              value={industryType}
              onChange={(e) => setIndustryType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">计划总投资额（亿元）</label>
            <input
              type="number"
              step="0.1"
              value={investmentAmount}
              onChange={(e) => setInvestmentAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">拟用地规模（亩）</label>
            <input
              type="number"
              step="1"
              value={plannedLandArea}
              onChange={(e) => setPlannedLandArea(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">归属招商部门 / 负责人</label>
            <div className="flex gap-2">
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                disabled={role === 'investment'}
                className="flex-1 px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
              >
                {INVESTMENT_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-24 px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">预计开工时间</label>
            <input
              type="date"
              value={expectedStartDate}
              onChange={(e) => setExpectedStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">预计投产时间</label>
            <input
              type="date"
              value={expectedProductionDate}
              onChange={(e) => setExpectedProductionDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">意向所属片区</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">主要建设内容</label>
            <textarea
              rows={2}
              value={constructionContent}
              onChange={(e) => setConstructionContent(e.target.value)}
              placeholder="描述拟建厂房面积、产线数量、核心产品产能、预计达产产值及税收..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">配套要求 · 用水</label>
            <input
              type="text"
              value={waterReq}
              onChange={(e) => setWaterReq(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">配套要求 · 用电</label>
            <input
              type="text"
              value={elecReq}
              onChange={(e) => setElecReq(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">配套要求 · 用气/蒸汽</label>
            <input
              type="text"
              value={gasReq}
              onChange={(e) => setGasReq(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">企业核心诉求</label>
            <textarea
              rows={2}
              value={enterpriseDemands}
              onChange={(e) => setEnterpriseDemands(e.target.value)}
              placeholder="例如：用地价格、厂房代建、环评能评、人才公寓或基金配套诉求..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Section 3: 选址信息 + AI 地块推荐 */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-bold text-slate-900">空间选址定位</h2>
        </div>

        {/* AI Parcel Recommendation Strip */}
        {isAgentEnabled('site_recommend') && (
          <div className="rounded-lg border border-indigo-200/70 bg-indigo-50/35 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                AI 选址推荐（基于「{industryType} · {plannedLandArea || 0}亩」自动匹配可承载地块）
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {recommendedParcels.map(({ parcel, score, reason }, idx) => {
                const selected = parcelId === parcel.id;
                return (
                  <button
                    key={parcel.id}
                    type="button"
                    onClick={() => {
                      setParcelId(parcel.id);
                      setParcelName(parcel.name);
                      setMapX(parcel.x);
                      setMapY(parcel.y);
                      setLng(parcel.lng);
                      setLat(parcel.lat);
                      setRegion(parcel.zone);
                      setAddress(`${parcel.zone}（${parcel.name}）`);
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-all ${
                      selected
                        ? 'bg-white border-gov-500 ring-1 ring-gov-500/20'
                        : 'bg-white/80 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="font-semibold text-slate-900 truncate">
                        #{idx + 1} {parcel.name.slice(2)}
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-700 shrink-0">
                        {score}% 匹配
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug">
                      {reason}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">文字地址</label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">关联意向地块</label>
            <select
              value={parcelId || ''}
              onChange={(e) => {
                const found = LAND_PARCELS.find((p) => p.id === e.target.value);
                if (found) {
                  setParcelId(found.id);
                  setParcelName(found.name);
                  setMapX(found.x);
                  setMapY(found.y);
                  setLng(found.lng);
                  setLat(found.lat);
                  setRegion(found.zone);
                  setAddress(`${found.zone}（${found.name}）`);
                } else {
                  setParcelId(undefined);
                  setParcelName(undefined);
                }
              }}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="">不关联预设地块（自由地图打点）</option>
              {LAND_PARCELS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}（{p.areaMu}亩 / {p.status}）
                </option>
              ))}
            </select>
          </div>
        </div>

        <ParkMapPicker
          editable
          mapX={mapX}
          mapY={mapY}
          lng={lng}
          lat={lat}
          selectedParcelId={parcelId}
          onSelectPoint={({ mapX: nx, mapY: ny, lng: nlng, lat: nlat, parcel }) => {
            setMapX(nx);
            setMapY(ny);
            setLng(nlng);
            setLat(nlat);
            if (parcel) {
              setParcelId(parcel.id);
              setParcelName(parcel.name);
              setRegion(parcel.zone);
              setAddress(`${parcel.zone}（${parcel.name}）`);
            } else {
              setParcelId(undefined);
              setParcelName(undefined);
            }
          }}
        />
      </div>

      {/* Section 4: 初始落地问题与现场照片 */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-bold text-slate-900">初始落地问题与现场照片</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              当前存在的落地卡点（选填，提交后同步生成待分派督办单）
            </label>
            <textarea
              rows={2}
              value={initialIssueNote}
              onChange={(e) => setInitialIssueNote(e.target.value)}
              placeholder="如：意向地块高压线迁移、环评指标预审或蒸汽管网接驳问题..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">建议协调部门</label>
            <select
              value={initialCoordDept}
              onChange={(e) => setInitialCoordDept(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="">暂不指定</option>
              {COLLABORATOR_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-slate-700">现场照片附件</label>
            <div className="flex items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleRealPhotoUpload(e.target.files)}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Upload className="w-3.5 h-3.5" />
                选择本地照片上传
              </button>
              <button
                type="button"
                onClick={handleAddMockPhoto}
                className="text-xs text-slate-400 hover:text-gov-600"
              >
                添加示例图
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {sitePhotos.map((ph, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200/80 bg-slate-50/60"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {ph.previewUrl ? (
                    <img
                      src={ph.previewUrl}
                      alt={ph.name}
                      className="w-8 h-8 rounded object-cover shrink-0 border border-slate-200"
                    />
                  ) : (
                    <Camera className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 truncate">{ph.name}</div>
                    <div className="text-[11px] text-slate-400">{ph.date}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSitePhotos((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-rose-600 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Upload / Paste Memo Smart-Fill Modal */}
      {showSmartFillModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  AI 智能识表 · 上传纪要或可研报告
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自动抽取企业主体、计划投资、拟用地规模、建设内容与水电气负荷并填入表单
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSmartFillModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSmartFillTab('upload')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  smartFillTab === 'upload'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                上传本地文档
              </button>
              <button
                type="button"
                onClick={() => setSmartFillTab('paste')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  smartFillTab === 'paste'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                粘贴纪要 / 聊天文本
              </button>
            </div>

            {smartFillTab === 'upload' ? (
              <div className="space-y-4">
                <input
                  ref={aiDocInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleRealAiFileUpload(file);
                  }}
                />
                <div
                  onClick={() => aiDocInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleRealAiFileUpload(file);
                  }}
                  className="border-2 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-xl p-6 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-7 h-7 text-indigo-500 mx-auto mb-2" />
                  <div className="text-xs font-semibold text-slate-800">
                    点击选择本地文件，或将纪要/可研文件拖拽至此
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    支持 Word (.docx)、PDF (.pdf)、纯文本 (.txt/.md) 及名片/纪要截图
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400">
                    手头暂无文件？点击下方演示样本一键体验识别效果：
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {SMART_FILL_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applySmartFillTemplate(tpl)}
                        className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-colors flex items-start gap-2.5"
                      >
                        <FileText className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 truncate">
                            {tpl.fileName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{tpl.summary}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">粘贴考察会议纪要、企业简介或微信对接记录：</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPasteMemoText(
                        '今日拜访星辰固态电池科技（苏州）有限公司林致远团队，对方计划总投资32亿元，拟用地85亩，在东区建设10GWh半固态储能电芯产线，联系人周凯139-1358-6620，需要双回路110kV专线供电。'
                      )
                    }
                    className="text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    填入示例纪要
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={pasteMemoText}
                  onChange={(e) => setPasteMemoText(e.target.value)}
                  placeholder="粘贴会议纪要文本，AI 将自动抽取企业名、投资额、用地亩数、联系方式与建设内容..."
                  className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSmartFillModal(false)}
                    className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-600"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={!pasteMemoText.trim()}
                    onClick={() => extractFromFreeText(pasteMemoText.trim(), '粘贴会议纪要')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    AI 抽取并填表
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Clean Sticky Submit Bar */}
      <div className="sticky bottom-3 bg-white/95 backdrop-blur border border-slate-200 rounded-xl px-4 py-3 shadow-md flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          提交后进入「待审核入库」，由招商管理部门审核通过后正式入库
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={goBackFromSecondary}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-gov-600 text-white hover:bg-gov-700 transition-colors"
          >
            {editingProject ? '保存并重新提交审核' : '提交在谈项目'}
          </button>
        </div>
      </div>
    </form>
  );
};
