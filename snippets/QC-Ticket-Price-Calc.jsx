import React, { useState, useEffect, useMemo, useRef } from 'react';

// لیست مدل‌های پیش‌فرض با قیمت‌های ورودی و خروجی به ازای هر یک میلیون توکن (به دلار)
const PREDEFINED_MODELS = [
  { id: 'custom', name: 'تنظیم دستی (Custom)', inputPrice: 0, outputPrice: 0 },
  { id: 'google/gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Flash Lite', inputPrice: 0.25, outputPrice: 1.50 },
  { id: 'google/gemini-flash-latest', name: 'Gemini Flash Latest', inputPrice: 0.50, outputPrice: 3.00 },
  { id: 'google/gemini-3-flash-preview', name: 'Gemini 3 Flash Preview', inputPrice: 0.50, outputPrice: 3.00 },
  { id: 'google/gemini-pro-latest', name: 'Gemini Pro Latest', inputPrice: 2.00, outputPrice: 12.00 },
  { id: 'google/gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro Preview', inputPrice: 2.00, outputPrice: 12.00 },
  { id: 'openai/gpt-5.4-nano', name: 'GPT-5.4 Nano', inputPrice: 0.20, outputPrice: 1.25 },
  { id: 'openai/gpt-mini-latest', name: 'GPT Mini Latest', inputPrice: 0.75, outputPrice: 4.50 },
  { id: 'openai/gpt-5.4-mini', name: 'GPT-5.4 Mini', inputPrice: 0.75, outputPrice: 4.50 },
  { id: 'openai/gpt-5.2', name: 'GPT-5.2', inputPrice: 1.75, outputPrice: 14.00 },
  { id: 'openai/gpt-5.3-chat', name: 'GPT-5.3 Chat', inputPrice: 1.75, outputPrice: 14.00 },
  { id: 'openai/gpt-5.4', name: 'GPT-5.4', inputPrice: 2.50, outputPrice: 15.00 },
  { id: 'openai/gpt-latest', name: 'GPT Latest', inputPrice: 5.00, outputPrice: 30.00 },
  { id: 'openai/gpt-5.5', name: 'GPT-5.5', inputPrice: 5.00, outputPrice: 30.00 },
  { id: 'openai/gpt-5.5-pro', name: 'GPT-5.5 Pro', inputPrice: 30.00, outputPrice: 180.00 },
  { id: 'anthropic/claude-haiku-latest', name: 'Claude Haiku Latest', inputPrice: 1.00, outputPrice: 5.00 },
  { id: 'anthropic/claude-haiku-4.5', name: 'Claude Haiku 4.5', inputPrice: 1.00, outputPrice: 5.00 },
  { id: 'anthropic/claude-sonnet-latest', name: 'Claude Sonnet Latest', inputPrice: 3.00, outputPrice: 15.00 },
  { id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6', inputPrice: 3.00, outputPrice: 15.00 },
  { id: 'anthropic/claude-opus-latest', name: 'Claude Opus Latest', inputPrice: 5.00, outputPrice: 25.00 },
  { id: 'anthropic/claude-opus-4.7', name: 'Claude Opus 4.7', inputPrice: 5.00, outputPrice: 25.00 },
  { id: 'anthropic/claude-opus-4.6-fast', name: 'Claude Opus 4.6 Fast', inputPrice: 30.00, outputPrice: 150.00 },
];

// فرمت کردن اعداد برای نمایش بهتر
const formatCurrency = (value, currency) => {
  if (currency === 'USD') {
    return '$' + value.toFixed(5);
  }
  return Math.round(value).toLocaleString('fa-IR') + ' تومان';
};

// کامپوننت فرم هر مرحله به بیرون از App منتقل شد تا مشکل از دست رفتن فوکوس حل شود
const StepCard = ({ stepKey, stepData, cost, updateStep }) => {
  const isTicketReadonly = stepKey === 'llm1' || stepKey === 'llm2' || stepKey === 'judge';
  
  const getTicketTokenHint = () => {
    if (stepKey === 'llm1' || stepKey === 'llm2') return '(خروجی م۱)';
    if (stepKey === 'judge') return '(خروجی م۲ + م۳)';
    return '';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4 transition hover:shadow-md">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800">{stepData.title}</h3>
          <p className="text-sm text-slate-500 mt-1">{stepData.description}</p>
        </div>
        <div className="mt-3 md:mt-0 bg-blue-50 px-4 py-2 rounded-lg border border-blue-100 text-left w-full md:w-auto">
          <div className="text-sm text-blue-600 font-medium mb-1 text-right md:text-center">هزینه این مرحله:</div>
          <div className="font-bold text-blue-900">{formatCurrency(cost.toman, 'TOMAN')}</div>
          <div className="text-xs text-blue-700 opacity-80" dir="ltr">{formatCurrency(cost.usd, 'USD')}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        {/* انتخاب مدل */}
        <div className="lg:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1">مدل LLM</label>
          <select 
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
            value={stepData.modelId}
            onChange={(e) => updateStep(stepKey, 'modelId', e.target.value)}
          >
            {PREDEFINED_MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        {/* قیمت ورودی و خروجی */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:col-span-2">
          <div>
            <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">قیمت ۱ میلیون توکن ورودی ($)</label>
            <input 
              type="number" step="0.01" min="0"
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.inputPrice}
              onChange={(e) => updateStep(stepKey, 'inputPrice', parseFloat(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">قیمت ۱ میلیون توکن خروجی ($)</label>
            <input 
              type="number" step="0.01" min="0"
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.outputPrice}
              onChange={(e) => updateStep(stepKey, 'outputPrice', parseFloat(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
        </div>

        {/* توکن‌های ورودی و خروجی */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:col-span-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">توکن سیستم‌مسیج</label>
            <input 
              type="number" min="0"
              className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.systemMessageTokens}
              onChange={(e) => updateStep(stepKey, 'systemMessageTokens', parseInt(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center justify-between gap-1">
              <span>توکن تیکت</span>
              {isTicketReadonly && (
                <span className="text-[10px] text-blue-600 font-normal bg-blue-50 px-1 rounded border border-blue-100">{getTicketTokenHint()}</span>
              )}
            </label>
            <input 
              type="number" min="0"
              className={`w-full text-sm rounded-lg p-2 outline-none transition-colors border ${
                isTicketReadonly 
                  ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed' 
                  : 'bg-white border-slate-300 focus:ring-2 focus:ring-blue-500'
              }`}
              value={stepData.ticketTokens}
              onChange={(e) => !isTicketReadonly && updateStep(stepKey, 'ticketTokens', parseInt(e.target.value) || 0)}
              readOnly={isTicketReadonly}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">میانگین توکن خروجی</label>
            <input 
              type="number" min="0"
              className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.outputTokens}
              onChange={(e) => updateStep(stepKey, 'outputTokens', parseInt(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [dollarRate, setDollarRate] = useState(160000);
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState(null);

  // وضعیت (State) برای هر مرحله از پایپ‌لاین
  const [steps, setSteps] = useState({
    masking: {
      title: 'مرحله ۱: ماسک کردن اطلاعات (Masking)',
      description: 'حذف و ماسک کردن اطلاعات محرمانه تیکت خام.',
      modelId: 'google/gemini-flash-latest',
      inputPrice: 0.50,
      outputPrice: 3.00,
      systemMessageTokens: 300,
      ticketTokens: 500,
      outputTokens: 750,
    },
    llm1: {
      title: 'مرحله ۲: پردازش توسط LLM اول',
      description: 'ارسال تیکت ماسک شده به همراه ۳ سیستم‌مسیج.',
      modelId: 'google/gemini-flash-latest',
      inputPrice: 0.50,
      outputPrice: 3.00,
      systemMessageTokens: 1000,
      ticketTokens: 500,
      outputTokens: 400,
    },
    llm2: {
      title: 'مرحله ۳: پردازش توسط LLM دوم',
      description: 'ارسال تیکت ماسک شده به همراه ۳ سیستم‌مسیج (موازی با مدل اول).',
      modelId: 'anthropic/claude-haiku-latest',
      inputPrice: 1.00,
      outputPrice: 5.00,
      systemMessageTokens: 1000,
      ticketTokens: 500,
      outputTokens: 400,
    },
    judge: {
      title: 'مرحله ۴: داوری (Judge)',
      description: 'بررسی خروجی دو مدل قبلی و اعلام نتیجه نهایی QC.',
      modelId: 'openai/gpt-5.4',
      inputPrice: 2.50,
      outputPrice: 15.00,
      systemMessageTokens: 1500,
      ticketTokens: 1000,
      outputTokens: 150,
    },
  });

  // اعمال منطق وابستگی توکن‌های تیکت بین مراحل
  useEffect(() => {
    setSteps((prev) => {
      const step1Output = prev.masking.outputTokens || 0;
      const step2Output = prev.llm1.outputTokens || 0;
      const step3Output = prev.llm2.outputTokens || 0;
      const judgeInput = step2Output + step3Output;

      // بررسی اینکه آیا نیازی به آپدیت هست تا از لوپ بی‌نهایت جلوگیری شود
      if (
        prev.llm1.ticketTokens !== step1Output ||
        prev.llm2.ticketTokens !== step1Output ||
        prev.judge.ticketTokens !== judgeInput
      ) {
        return {
          ...prev,
          llm1: { ...prev.llm1, ticketTokens: step1Output },
          llm2: { ...prev.llm2, ticketTokens: step1Output },
          judge: { ...prev.judge, ticketTokens: judgeInput },
        };
      }
      return prev;
    });
  }, [steps.masking.outputTokens, steps.llm1.outputTokens, steps.llm2.outputTokens]);

  // توابع اکسپورت و ایمپورت
  const handleExport = () => {
    const dataToExport = { dollarRate, steps };
    const dataStr = JSON.stringify(dataToExport, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qc-config.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showMessage('تنظیمات با موفقیت ذخیره (اکسپورت) شد.', 'success');
  };

  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsedData = JSON.parse(e.target.result);
        if (parsedData.dollarRate !== undefined && parsedData.steps) {
          setDollarRate(parsedData.dollarRate);
          setSteps(parsedData.steps);
          showMessage('تنظیمات با موفقیت بارگذاری (ایمپورت) شد.', 'success');
        } else {
          showMessage('خطا: فرمت فایل نامعتبر است.', 'error');
        }
      } catch (error) {
        showMessage('خطا در خواندن فایل.', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = null; // ریست کردن اینپوت برای انتخاب مجدد فایل تکراری
  };

  const showMessage = (msg, type) => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(null), 3000);
  };

  // تابع به‌روزرسانی اطلاعات هر مرحله
  const updateStep = (stepKey, field, value) => {
    setSteps((prev) => {
      const updatedStep = { ...prev[stepKey], [field]: value };
      
      // اگر کاربر مدل را از لیست تغییر داد، قیمت‌ها را آپدیت کن
      if (field === 'modelId' && value !== 'custom') {
        const selectedModel = PREDEFINED_MODELS.find(m => m.id === value);
        if (selectedModel) {
          updatedStep.inputPrice = selectedModel.inputPrice;
          updatedStep.outputPrice = selectedModel.outputPrice;
        }
      } 
      // اگر کاربر به صورت دستی قیمت را تغییر داد، مدل را روی 'custom' تنظیم کن
      else if (field === 'inputPrice' || field === 'outputPrice') {
        updatedStep.modelId = 'custom';
      }

      return { ...prev, [stepKey]: updatedStep };
    });
  };

  // محاسبه هزینه هر مرحله
  const calculateStepCost = (step) => {
    const totalInputTokens = (step.systemMessageTokens || 0) + (step.ticketTokens || 0);
    const inputCostUSD = (totalInputTokens / 1000000) * step.inputPrice;
    const outputCostUSD = (step.outputTokens / 1000000) * step.outputPrice;
    const totalUSD = inputCostUSD + outputCostUSD;
    return {
      usd: totalUSD,
      toman: totalUSD * dollarRate
    };
  };

  // محاسبه هزینه‌های کل
  const costs = useMemo(() => {
    let totalUsd = 0;
    let totalToman = 0;
    const stepCosts = {};

    Object.entries(steps).forEach(([key, step]) => {
      const cost = calculateStepCost(step);
      stepCosts[key] = cost;
      totalUsd += cost.usd;
      totalToman += cost.toman;
    });

    return { totalUsd, totalToman, stepCosts };
  }, [steps, dollarRate]);

  return (
    <>
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.0.0/Vazirmatn-font-face.css');
        body {
          font-family: 'Vazirmatn', sans-serif;
          background-color: #f8fafc;
        }
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
      `}</style>
      
      <div className="min-h-screen pb-32" dir="rtl">
        {/* هدر سایت */}
        <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 text-white font-bold text-xl">
                QC
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">محاسبه‌گر هزینه QC تیکت</h1>
                <p className="text-xs text-slate-500">برآورد دقیق هزینه‌های توکن در پایپ‌لاین چند مدلی</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              {/* دکمه‌های اکسپورت و ایمپورت */}
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  onClick={() => fileInputRef.current.click()}
                  className="flex-1 sm:flex-none text-xs bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition font-medium flex items-center justify-center gap-1 shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  بارگذاری
                </button>
                <input type="file" hidden ref={fileInputRef} onChange={handleImport} accept=".json" />
                
                <button 
                  onClick={handleExport}
                  className="flex-1 sm:flex-none text-xs bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition font-medium flex items-center justify-center gap-1 shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  ذخیره
                </button>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200 w-full sm:w-auto">
                <label className="text-sm font-semibold text-slate-600 whitespace-nowrap">قیمت دلار (تومان):</label>
                <input 
                  type="number" 
                  className="w-32 text-left bg-white border border-slate-300 rounded-md p-1.5 focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-slate-800"
                  value={dollarRate}
                  onChange={(e) => setDollarRate(parseInt(e.target.value) || 0)}
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        </header>

        {/* پیام‌های سیستم (Toast) */}
        {message && (
          <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50">
            <div className={`px-4 py-2 rounded-lg shadow-lg text-sm font-semibold flex items-center gap-2 transition-all ${message.type === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
              {message.text}
            </div>
          </div>
        )}

        {/* محتوای اصلی */}
        <main className="max-w-5xl mx-auto px-4 py-8">
          {/* راهنمای منطق محاسبه */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex gap-3 text-sm text-blue-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0 text-blue-500 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="space-y-1 leading-relaxed">
              <p><strong>شفاف‌سازی جریان توکن‌ها:</strong> توکن تیکت ورودی در <strong>مرحله ۲ و ۳</strong> به صورت خودکار برابر با <em>خروجی مرحله ۱ (تیکت ماسک‌شده)</em> تنظیم می‌شود.</p>
              <p>همچنین توکن تیکت در <strong>مرحله ۴ (داوری)</strong> به طور خودکار از <em>مجموع خروجی‌های مرحله ۲ و ۳</em> محاسبه می‌گردد.</p>
            </div>
          </div>

          <div className="space-y-2">
            {Object.entries(steps).map(([key, stepData]) => (
              <StepCard 
                key={key} 
                stepKey={key} 
                stepData={stepData} 
                cost={costs.stepCosts[key]} 
                updateStep={updateStep}
              />
            ))}
          </div>
        </main>

        {/* فوتر چسبان - نمایش مجموع */}
        <footer className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 shadow-2xl p-4 z-20">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-slate-300 text-sm md:text-base text-center md:text-right">
              هزینه کل انجام QC برای <strong>یک تیکت</strong> با تنظیمات فعلی:
            </div>
            <div className="flex items-center gap-4 bg-slate-800 rounded-xl p-3 border border-slate-600">
              <div className="text-left" dir="ltr">
                <div className="text-xs text-slate-400 mb-0.5">Total (USD)</div>
                <div className="text-lg font-bold text-emerald-400">{formatCurrency(costs.totalUsd, 'USD')}</div>
              </div>
              <div className="w-px h-10 bg-slate-600 mx-2"></div>
              <div className="text-right">
                <div className="text-xs text-slate-400 mb-0.5">مجموع (تومان)</div>
                <div className="text-xl font-bold text-white">{formatCurrency(costs.totalToman, 'TOMAN')}</div>
              </div>
            </div>
          </div>
          
          <div className="max-w-5xl mx-auto mt-3 text-center md:text-right">
             <p className="text-xs text-slate-500">
               * برای برآورد هزینه ماهانه، عدد نهایی (تومان) را ضربدر تعداد تیکت‌های ماهانه خود کنید.
             </p>
          </div>
        </footer>
      </div>
    </>
  );
}