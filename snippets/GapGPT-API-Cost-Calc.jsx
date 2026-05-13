import React, { useState, useMemo } from 'react';
import { Calculator, DollarSign, Coins, Layers, Trash2, Plus, PieChart, AlertCircle, Package, Zap, Sparkles } from 'lucide-react';

// لیست مدل‌ها همراه با دیتا پکیج‌ها و محدودیت‌ها
const MODELS_DATA = [
  // OpenAI
  { id: 'gpt-5.4-nano', name: 'GPT-5.4 Nano', provider: 'OpenAI', inPrice: 0.20, outPrice: 1.25, access: 'all', msgCost: 1 },
  { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini', provider: 'OpenAI', inPrice: 0.75, outPrice: 4.50, access: 'all', msgCost: 1 },
  { id: 'gpt-5.4-pro', name: 'GPT-5.4 Pro', provider: 'OpenAI', inPrice: 30.00, outPrice: 180.00, access: 'pro', msgCost: 14 },
  { id: 'gpt-5.4', name: 'GPT-5.4', provider: 'OpenAI', inPrice: 2.50, outPrice: 15.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5.3-chat', name: 'GPT-5.3 Chat', provider: 'OpenAI', inPrice: 1.75, outPrice: 14.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5.3-codex', name: 'GPT-5.3 Codex', provider: 'OpenAI', inPrice: 1.75, outPrice: 14.00, access: 'all', msgCost: 2 },
  { id: 'gpt-audio', name: 'GPT Audio', provider: 'OpenAI', inPrice: 2.50, outPrice: 10.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5.2', name: 'GPT-5.2', provider: 'OpenAI', inPrice: 1.75, outPrice: 14.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5.2-pro', name: 'GPT-5.2 Pro', provider: 'OpenAI', inPrice: 21.00, outPrice: 168.00, access: 'pro', msgCost: 14 },
  { id: 'gpt-5.1', name: 'GPT-5.1', provider: 'OpenAI', inPrice: 1.25, outPrice: 10.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5-mini', name: 'GPT-5 Mini', provider: 'OpenAI', inPrice: 0.25, outPrice: 2.00, access: 'all', msgCost: 1 },
  { id: 'gpt-5-nano', name: 'GPT-5 Nano', provider: 'OpenAI', inPrice: 0.05, outPrice: 0.40, access: 'all', msgCost: 1 },
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI', inPrice: 2.50, outPrice: 10.00, access: 'all', msgCost: 1 },
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI', inPrice: 0.15, outPrice: 0.60, access: 'all', msgCost: 1 },
  { id: 'o3-mini', name: 'o3-mini', provider: 'OpenAI', inPrice: 1.10, outPrice: 4.40, access: 'all', msgCost: 3 },
  { id: 'o1', name: 'o1', provider: 'OpenAI', inPrice: 15.00, outPrice: 60.00, access: 'pro', msgCost: 10 },
  
  // Anthropic
  { id: 'claude-opus-4.7', name: 'Claude Opus 4.7', provider: 'Anthropic', inPrice: 5.00, outPrice: 25.00, access: 'pro', msgCost: 7 },
  { id: 'claude-opus-4.6-fast', name: 'Claude Opus 4.6 (Fast)', provider: 'Anthropic', inPrice: 30.00, outPrice: 150.00, access: 'pro', msgCost: 7 },
  { id: 'claude-sonnet-4.6', name: 'Claude Sonnet 4.6', provider: 'Anthropic', inPrice: 3.00, outPrice: 15.00, access: 'all', msgCost: 3 },
  { id: 'claude-opus-4', name: 'Claude Opus 4', provider: 'Anthropic', inPrice: 15.00, outPrice: 75.00, access: 'pro', msgCost: 7 },
  { id: 'claude-3.7-sonnet', name: 'Claude 3.7 Sonnet', provider: 'Anthropic', inPrice: 3.00, outPrice: 15.00, access: 'all', msgCost: 3 },
  { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', inPrice: 6.00, outPrice: 30.00, access: 'all', msgCost: 1 },
  { id: 'claude-3.5-haiku', name: 'Claude 3.5 Haiku', provider: 'Anthropic', inPrice: 0.80, outPrice: 4.00, access: 'all', msgCost: 1 },
  
  // Google
  { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro', provider: 'Google', inPrice: 2.00, outPrice: 12.00, access: 'all', msgCost: 3 },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google', inPrice: 1.25, outPrice: 10.00, access: 'all', msgCost: 1 },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google', inPrice: 0.30, outPrice: 2.50, access: 'all', msgCost: 1 },
  { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite', provider: 'Google', inPrice: 0.075, outPrice: 0.30, access: 'all', msgCost: 1 },
  
  // XAI
  { id: 'grok-4.20', name: 'Grok 4.20', provider: 'XAI', inPrice: 2.00, outPrice: 6.00, access: 'all', msgCost: 2 },
  { id: 'grok-4.1-fast', name: 'Grok 4.1 Fast', provider: 'XAI', inPrice: 0.20, outPrice: 0.50, access: 'all', msgCost: 1 },
  { id: 'grok-3', name: 'Grok 3', provider: 'XAI', inPrice: 3.00, outPrice: 15.00, access: 'all', msgCost: 2 },
  { id: 'grok-3-mini', name: 'Grok 3 Mini', provider: 'XAI', inPrice: 0.30, outPrice: 0.50, access: 'all', msgCost: 1 },
  
  // DeepSeek
  { id: 'deepseek-v3.2-speciale', name: 'DeepSeek V3.2 Speciale', provider: 'DeepSeek', inPrice: 0.40, outPrice: 1.20, access: 'all', msgCost: 1 },
  { id: 'deepseek-v3.2', name: 'DeepSeek V3.2', provider: 'DeepSeek', inPrice: 0.259, outPrice: 0.42, access: 'all', msgCost: 1 },
  { id: 'deepseek-v3.1-terminus', name: 'DeepSeek V3.1 Terminus', provider: 'DeepSeek', inPrice: 0.21, outPrice: 0.79, access: 'all', msgCost: 1 },
  { id: 'deepseek-chat', name: 'DeepSeek V3 (Chat)', provider: 'DeepSeek', inPrice: 0.30, outPrice: 1.20, access: 'all', msgCost: 1 },
  { id: 'deepseek-reasoner', name: 'DeepSeek R1', provider: 'DeepSeek', inPrice: 0.70, outPrice: 2.50, access: 'all', msgCost: 1 },
  
  // Alibaba
  { id: 'qwen-3.6-plus', name: 'Qwen 3.6 Plus', provider: 'Alibaba', inPrice: 0.325, outPrice: 1.95, access: 'all', msgCost: 1 },
  { id: 'qwen-3.5-flash', name: 'Qwen 3.5 Flash', provider: 'Alibaba', inPrice: 0.065, outPrice: 0.26, access: 'all', msgCost: 1 },
  { id: 'qwen3-235b', name: 'Qwen 3 235B', provider: 'Alibaba', inPrice: 0.30, outPrice: 1.20, access: 'all', msgCost: 1 },
  { id: 'qwen3-coder', name: 'Qwen 3 Coder', provider: 'Alibaba', inPrice: 0.22, outPrice: 1.00, access: 'all', msgCost: 1 },

  // Z.ai
  { id: 'glm-5.1', name: 'GLM 5.1', provider: 'Z.ai', inPrice: 0.95, outPrice: 3.15, access: 'all', msgCost: 1 },
  { id: 'glm-5-turbo', name: 'GLM 5 Turbo', provider: 'Z.ai', inPrice: 1.20, outPrice: 4.00, access: 'all', msgCost: 1 }
];

export default function App() {
  // --- State Management ---
  // تنظیمات کلی
  const [exchangeRate, setExchangeRate] = useState(160000); 
  const [totalMessages, setTotalMessages] = useState(100000); 
  const [avgInputTokens, setAvgInputTokens] = useState(800); 
  const [avgOutputTokens, setAvgOutputTokens] = useState(400); 
  const [cachePercent, setCachePercent] = useState(20); 

  // تنظیمات بسته‌های اشتراکی
  const [dailyUserMessages, setDailyUserMessages] = useState(20);
  const monthlyUserMessages = dailyUserMessages * 30;

  // لیست مدل‌های انتخاب شده برای مسیردهی
  const [selectedRoutes, setSelectedRoutes] = useState([
    { id: Date.now(), isCustom: false, modelId: 'gpt-4o', percent: 30 },
    { id: Date.now() + 1, isCustom: false, modelId: 'gpt-4o-mini', percent: 50 },
  ]);

  // اضافه کردن یک مسیر از لیست پیش‌فرض
  const addRoute = () => {
    setSelectedRoutes([
      ...selectedRoutes,
      { id: Date.now(), isCustom: false, modelId: 'deepseek-chat', percent: 0 }
    ]);
  };

  // اضافه کردن یک مسیر سفارشی
  const addCustomRoute = () => {
    setSelectedRoutes([
      ...selectedRoutes,
      { 
        id: Date.now(), 
        isCustom: true, 
        name: 'مدل خاص جدید', 
        inPrice: 0.5, 
        outPrice: 1.5, 
        percent: 0 
      }
    ]);
  };

  // حذف یک مسیر
  const removeRoute = (id) => {
    setSelectedRoutes(selectedRoutes.filter(route => route.id !== id));
  };

  // آپدیت کردن مسیر
  const updateRoute = (id, field, value) => {
    setSelectedRoutes(selectedRoutes.map(route => 
      route.id === id ? { ...route, [field]: value } : route
    ));
  };

  // --- Calculations ---
  const calculation = useMemo(() => {
    let totalModelPercent = selectedRoutes.reduce((sum, route) => sum + Number(route.percent || 0), 0);
    let totalPercent = totalModelPercent + Number(cachePercent || 0);
    
    let totalUsdCost = 0;
    let routesDetails = [];

    selectedRoutes.forEach(route => {
      let inPrice = 0, outPrice = 0, modelName = '';
      
      if (route.isCustom) {
        inPrice = Number(route.inPrice || 0);
        outPrice = Number(route.outPrice || 0);
        modelName = route.name || 'مدل خاص نامشخص';
      } else {
        const model = MODELS_DATA.find(m => m.id === route.modelId);
        if (!model) return;
        inPrice = model.inPrice;
        outPrice = model.outPrice;
        modelName = model.name;
      }

      const percent = Number(route.percent || 0);
      const messagesForThisModel = totalMessages * (percent / 100);
      
      const inputTokens = messagesForThisModel * avgInputTokens;
      const outputTokens = messagesForThisModel * avgOutputTokens;
      
      const inputCost = (inputTokens / 1000000) * inPrice;
      const outputCost = (outputTokens / 1000000) * outPrice;
      const totalCost = inputCost + outputCost;

      totalUsdCost += totalCost;

      routesDetails.push({
        ...route,
        modelName,
        messages: messagesForThisModel,
        costUsd: totalCost,
        costIrr: totalCost * exchangeRate
      });
    });

    return {
      totalPercent,
      isOver100: totalPercent > 100,
      totalUsdCost,
      totalIrrCost: totalUsdCost * exchangeRate,
      routesDetails,
      cacheMessages: totalMessages * (cachePercent / 100),
      avgCostPerMessageUsd: totalMessages > 0 ? totalUsdCost / totalMessages : 0
    };
  }, [exchangeRate, totalMessages, avgInputTokens, avgOutputTokens, cachePercent, selectedRoutes]);

  // توابع فرمت‌دهی پول
  const formatUSD = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(val);
  const formatIRR = (val) => new Intl.NumberFormat('fa-IR').format(Math.round(val)) + ' تومان';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-8 font-sans" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* هدر */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-6 h-6 text-indigo-600" />
              محاسبه‌گر هزینه و محدودیت‌های AI
            </h1>
            <p className="text-slate-500 mt-1 text-sm">پیش‌بینی هزینه‌های مسیریابی و کنترل ظرفیت بسته‌های اشتراکی</p>
          </div>
        </div>

        {/* بخش جدید: ظرفیت بسته‌ها */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2 border-b pb-3">
            <Package className="w-5 h-5 text-indigo-500" />
            تحلیل محدودیت‌های بسته‌های اشتراکی
          </h2>
          
          <div className="mb-6 flex flex-col md:flex-row gap-4 items-center bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
             <div className="flex-1 w-full relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">مصرف روزانه کاربر (تعداد پیام)</label>
                <input 
                  type="number" 
                  value={dailyUserMessages} 
                  onChange={e => setDailyUserMessages(Number(e.target.value))}
                  className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5"
                />
             </div>
             <div className="flex-1 w-full h-full min-h-[64px] flex items-center justify-center p-3 bg-indigo-100 text-indigo-800 rounded-lg font-bold text-lg border border-indigo-200 shadow-inner">
                مجموع پردازش در ماه: {monthlyUserMessages.toLocaleString('fa-IR')} پیام
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Plus */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white relative overflow-hidden flex flex-col">
              <div className="absolute top-0 right-0 w-1.5 h-full bg-blue-400"></div>
              <h3 className="font-bold text-slate-800 mb-1 text-lg">پلاس (Plus)</h3>
              <p className="text-sm text-slate-500 mb-4 font-medium">۵۰ پیام در هر ۳ ساعت</p>
              <div className="mt-auto text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 text-slate-600">
                 حداکثر ظرفیت تئوری در ماه:<br/>
                 <strong className="text-slate-800 text-lg">{(12000).toLocaleString('fa-IR')}</strong> پیام
              </div>
            </div>
            {/* Pro */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white relative overflow-hidden flex flex-col shadow-sm">
              <div className="absolute top-0 right-0 w-1.5 h-full bg-amber-400"></div>
              <h3 className="font-bold text-slate-800 mb-1 text-lg flex items-center gap-1">پرو (Pro) <Sparkles className="w-4 h-4 text-amber-500" /></h3>
              <p className="text-sm text-slate-500 mb-4 font-medium">۱۵۰ پیام در هر ۳ ساعت</p>
              <div className="mt-auto text-xs bg-amber-50 p-3 rounded-lg border border-amber-100 text-amber-800">
                 حداکثر ظرفیت تئوری در ماه:<br/>
                 <strong className="text-amber-900 text-lg">{(36000).toLocaleString('fa-IR')}</strong> پیام
              </div>
            </div>
            {/* Pro Max */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white relative overflow-hidden flex flex-col shadow-sm">
              <div className="absolute top-0 right-0 w-1.5 h-full bg-purple-500"></div>
              <h3 className="font-bold text-slate-800 mb-1 text-lg flex items-center gap-1">پرو مکس (Pro Max) <Zap className="w-4 h-4 text-purple-500" /></h3>
              <p className="text-sm text-slate-500 mb-4 font-medium">۷۵۰ پیام در هر ۳ ساعت</p>
              <div className="mt-auto text-xs bg-purple-50 p-3 rounded-lg border border-purple-100 text-purple-800">
                 حداکثر ظرفیت تئوری در ماه:<br/>
                 <strong className="text-purple-900 text-lg">{(180000).toLocaleString('fa-IR')}</strong> پیام
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ستون سمت راست: تنظیمات پایه */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2 border-b pb-3">
                <Layers className="w-5 h-5 text-blue-500" />
                تنظیمات پایه ترافیک
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تعداد کل درخواست‌ها (پیام‌ها)</label>
                  <input 
                    type="number" 
                    value={totalMessages} 
                    onChange={e => setTotalMessages(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">میانگین توکن ورودی</label>
                    <input 
                      type="number" 
                      value={avgInputTokens} 
                      onChange={e => setAvgInputTokens(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">میانگین توکن خروجی</label>
                    <input 
                      type="number" 
                      value={avgOutputTokens} 
                      onChange={e => setAvgOutputTokens(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">درصد استفاده از Cache (پاسخ رایگان)</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="range" 
                      min="0" max="100" 
                      value={cachePercent} 
                      onChange={e => setCachePercent(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="w-12 text-center font-semibold bg-green-100 text-green-800 py-1 rounded">{cachePercent}%</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <label className="block text-sm font-medium text-slate-700 mb-1">نرخ تبدیل ارز (تومان به ازای هر دلار)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                    </div>
                    <input 
                      type="number" 
                      value={exchangeRate} 
                      onChange={e => setExchangeRate(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-lg focus:ring-blue-500 focus:border-blue-500 block pr-10 p-2.5"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ستون وسط و چپ: مسیردهی و نتایج */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* کارت مسیردهی مدل‌ها */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex flex-wrap justify-between items-center mb-4 border-b pb-3 gap-2">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-indigo-500" />
                  مسیریابی مدل‌ها (Routing)
                </h2>
                <div className="flex gap-2">
                  <button 
                    onClick={addRoute}
                    className="flex items-center gap-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    افزودن مدل
                  </button>
                  <button 
                    onClick={addCustomRoute}
                    className="flex items-center gap-1 bg-purple-50 text-purple-700 hover:bg-purple-100 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    افزودن مدل خاص
                  </button>
                </div>
              </div>

              {/* نوار وضعیت درصدها */}
              <div className="mb-6 bg-slate-100 rounded-full h-4 flex overflow-hidden">
                <div style={{width: `${cachePercent}%`}} className="bg-green-500 h-full text-[10px] text-white flex items-center justify-center font-bold" title="Cache">کش</div>
                {selectedRoutes.map((route, i) => {
                  const colors = ['bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-pink-500', 'bg-rose-500', 'bg-teal-500', 'bg-orange-500'];
                  return (
                    <div key={route.id} style={{width: `${route.percent}%`}} className={`${colors[i % colors.length]} h-full border-r border-white/30`}></div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-slate-600">
                  مجموع تخصیص: <strong className={calculation.isOver100 ? 'text-red-600' : calculation.totalPercent === 100 ? 'text-green-600' : 'text-amber-600'}>{calculation.totalPercent}٪</strong>
                </span>
                {calculation.isOver100 && (
                  <span className="text-xs text-red-600 flex items-center gap-1 bg-red-50 px-2 py-1 rounded">
                    <AlertCircle className="w-3 h-3" />
                    مجموع درصدها نمی‌تواند بیشتر از ۱۰۰ باشد!
                  </span>
                )}
                {calculation.totalPercent < 100 && (
                  <span className="text-xs text-amber-600 flex items-center gap-1 bg-amber-50 px-2 py-1 rounded">
                    <AlertCircle className="w-3 h-3" />
                    {100 - calculation.totalPercent}٪ از ترافیک مسیریابی نشده است.
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {selectedRoutes.map((route, index) => {
                  
                  // اگر مدل پیش‌فرض است، اطلاعات دسترسی آن را پیدا می‌کنیم
                  let activeModel = null;
                  if (!route.isCustom) {
                    activeModel = MODELS_DATA.find(m => m.id === route.modelId);
                  }

                  return (
                    <div key={route.id} className={`flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 bg-slate-50 border ${route.isCustom ? 'border-purple-200 bg-purple-50/30' : 'border-slate-200'} rounded-xl`}>
                      
                      <div className="w-full sm:flex-1">
                        {!route.isCustom ? (
                          <>
                            <label className="block text-xs font-medium text-slate-500 mb-1">انتخاب مدل</label>
                            <select 
                              value={route.modelId}
                              onChange={(e) => updateRoute(route.id, 'modelId', e.target.value)}
                              className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 text-sm"
                            >
                              <optgroup label="OpenAI">
                                {MODELS_DATA.filter(m => m.provider === 'OpenAI').map(m => (
                                  <option key={m.id} value={m.id}>{m.name} (ورودی: ${m.inPrice} | خروجی: ${m.outPrice})</option>
                                ))}
                              </optgroup>
                              <optgroup label="Anthropic">
                                {MODELS_DATA.filter(m => m.provider === 'Anthropic').map(m => (
                                  <option key={m.id} value={m.id}>{m.name} (ورودی: ${m.inPrice} | خروجی: ${m.outPrice})</option>
                                ))}
                              </optgroup>
                              <optgroup label="Google">
                                {MODELS_DATA.filter(m => m.provider === 'Google').map(m => (
                                  <option key={m.id} value={m.id}>{m.name} (ورودی: ${m.inPrice} | خروجی: ${m.outPrice})</option>
                                ))}
                              </optgroup>
                              <optgroup label="DeepSeek & Others">
                                {MODELS_DATA.filter(m => ['DeepSeek', 'XAI', 'Alibaba', 'Z.ai'].includes(m.provider)).map(m => (
                                  <option key={m.id} value={m.id}>{m.name} (ورودی: ${m.inPrice} | خروجی: ${m.outPrice})</option>
                                ))}
                              </optgroup>
                            </select>
                            
                            {/* نشانگر وضعیت دسترسی پکیج‌ها */}
                            {activeModel && (
                              <div className="flex gap-2 mt-2">
                                <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium border ${activeModel.access === 'pro' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                                  {activeModel.access === 'pro' ? '🔒 فقط پرو / پرو مکس' : '✅ دسترسی: همه بسته‌ها'}
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                  مصرف: {activeModel.msgCost} پیام
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded-md text-slate-500 bg-slate-100 border border-slate-200">
                                  (${activeModel.inPrice} / ${activeModel.outPrice})
                                </span>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-3 sm:col-span-1">
                              <label className="block text-xs font-medium text-purple-700 mb-1">نام مدل خاص</label>
                              <input 
                                type="text"
                                value={route.name}
                                onChange={(e) => updateRoute(route.id, 'name', e.target.value)}
                                placeholder="مثلا: مدل X"
                                className="w-full bg-white border border-purple-200 text-slate-900 rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2 text-sm"
                              />
                            </div>
                            <div className="col-span-1">
                              <label className="block text-xs font-medium text-purple-700 mb-1" title="قیمت هر 1 میلیون توکن">ورودی ($)</label>
                              <input 
                                type="number" step="0.01"
                                value={route.inPrice}
                                onChange={(e) => updateRoute(route.id, 'inPrice', Number(e.target.value))}
                                className="w-full bg-white border border-purple-200 text-slate-900 rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2 text-sm text-center"
                              />
                            </div>
                            <div className="col-span-1">
                              <label className="block text-xs font-medium text-purple-700 mb-1" title="قیمت هر 1 میلیون توکن">خروجی ($)</label>
                              <input 
                                type="number" step="0.01"
                                value={route.outPrice}
                                onChange={(e) => updateRoute(route.id, 'outPrice', Number(e.target.value))}
                                className="w-full bg-white border border-purple-200 text-slate-900 rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2 text-sm text-center"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="w-full sm:w-32 flex items-end gap-2 mt-2 sm:mt-0">
                        <div className="w-full">
                           <label className="block text-xs font-medium text-slate-500 mb-1">ترافیک (٪)</label>
                           <input 
                             type="number" 
                             min="0" max="100"
                             value={route.percent}
                             onChange={(e) => updateRoute(route.id, 'percent', Number(e.target.value))}
                             className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 text-sm text-center"
                           />
                        </div>
                        
                        <button 
                          onClick={() => removeRoute(route.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                          title="حذف"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      
                    </div>
                  );
                })}
                
                {selectedRoutes.length === 0 && (
                  <div className="text-center py-6 text-slate-500 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    هیچ مدلی برای مسیریابی انتخاب نشده است.
                  </div>
                )}
              </div>
            </div>

            {/* کارت نتایج و هزینه‌ها */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 shadow-lg text-white">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 border-b border-slate-700 pb-3">
                <Coins className="w-5 h-5 text-emerald-400" />
                پیش‌بینی نهایی هزینه‌ها
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                  <span className="block text-slate-400 text-sm mb-1">هزینه کل (دلار)</span>
                  <span className={`text-3xl font-bold ${calculation.isOver100 ? 'text-red-400' : 'text-white'}`}>
                    {formatUSD(calculation.totalUsdCost)}
                  </span>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                  <span className="block text-slate-400 text-sm mb-1">هزینه کل (تومان)</span>
                  <span className={`text-3xl font-bold ${calculation.isOver100 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {formatIRR(calculation.totalIrrCost)}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-medium text-slate-300 mb-2">تفکیک هزینه‌ها:</h3>
                
                {/* Cache Detail */}
                {cachePercent > 0 && (
                  <div className="flex justify-between items-center text-sm bg-slate-800/30 p-3 rounded-lg border border-green-900/30">
                    <div className="flex flex-col">
                      <span className="text-green-400 font-medium">سیستم کش (Cache)</span>
                      <span className="text-xs text-slate-400">{cachePercent}٪ ترافیک ({(calculation.cacheMessages).toLocaleString('fa-IR')} پیام)</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-green-400">رایگان</span>
                      <span className="block text-xs text-slate-500">$0.00</span>
                    </div>
                  </div>
                )}

                {/* Model Details */}
                {calculation.routesDetails.map(detail => (
                  <div key={detail.id} className="flex justify-between items-center text-sm bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex flex-col">
                      <span className="text-white font-medium flex items-center gap-2">
                        {detail.modelName}
                        {detail.isCustom && <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">خاص</span>}
                      </span>
                      <span className="text-xs text-slate-400">{detail.percent}٪ ترافیک ({(detail.messages).toLocaleString('fa-IR')} پیام)</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-white font-medium">{formatUSD(detail.costUsd)}</span>
                      <span className="block text-xs text-slate-400">{formatIRR(detail.costIrr)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700 flex justify-between items-center text-sm text-slate-400">
                <span>هزینه میانگین برای هر درخواست:</span>
                <span className="text-white font-medium bg-slate-800 px-3 py-1 rounded-full">
                  {formatUSD(calculation.avgCostPerMessageUsd)}
                </span>
              </div>

            </div>

          </div>
        </div>
      </div>
    </div>
  );
}