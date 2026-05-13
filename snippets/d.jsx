import React, { useState, useEffect, useMemo, useRef } from 'react';

// لیست مدل‌های زبانی (LLM) برای هر دو مرحله تبدیل صوت و QC
const LLM_MODELS = [
  { id: 'custom', name: 'تنظیم دستی (Custom)', inputPrice: 0, outputPrice: 0 },
  { id: 'google/gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Flash Lite', inputPrice: 0.25, outputPrice: 1.50 },
  { id: 'google/gemini-flash-latest', name: 'Gemini Flash Latest', inputPrice: 0.50, outputPrice: 3.00 },
  { id: 'google/gemini-pro-latest', name: 'Gemini Pro Latest', inputPrice: 2.00, outputPrice: 12.00 },
  { id: 'google/gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro Preview', inputPrice: 2.00, outputPrice: 12.00 },
  { id: 'openai/gpt-5.4-nano', name: 'GPT-5.4 Nano', inputPrice: 0.20, outputPrice: 1.25 },
  { id: 'openai/gpt-5.4-mini', name: 'GPT-5.4 Mini', inputPrice: 0.75, outputPrice: 4.50 },
  { id: 'openai/gpt-5.4', name: 'GPT-5.4', inputPrice: 2.50, outputPrice: 15.00 },
  { id: 'anthropic/claude-haiku-latest', name: 'Claude Haiku Latest', inputPrice: 1.00, outputPrice: 5.00 },
  { id: 'anthropic/claude-sonnet-latest', name: 'Claude Sonnet Latest', inputPrice: 3.00, outputPrice: 15.00 },
];

const formatCurrency = (value, currency) => {
  if (currency === 'USD') {
    return '$' + value.toFixed(5);
  }
  return Math.round(value).toLocaleString('fa-IR') + ' تومان';
};

// کامپوننت مرحله تبدیل صوت به متن (بر اساس توکن LLM)
const VoiceToTextCard = ({ stepData, cost, updateStep }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4 transition hover:shadow-md border-l-4 border-l-purple-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800">{stepData.title}</h3>
          <p className="text-sm text-slate-500 mt-1">{stepData.description}</p>
        </div>
        <div className="mt-3 md:mt-0 bg-purple-50 px-4 py-2 rounded-lg border border-purple-100 text-left w-full md:w-auto">
          <div className="text-sm text-purple-600 font-medium mb-1 text-right md:text-center">هزینه این مرحله:</div>
          <div className="font-bold text-purple-900">{formatCurrency(cost.toman, 'TOMAN')}</div>
          <div className="text-xs text-purple-700 opacity-80" dir="ltr">{formatCurrency(cost.usd, 'USD')}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-4">
        {/* انتخاب مدل LLM */}
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">مدل پردازش صوت (LLM)</label>
          <select 
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.modelId}
            onChange={(e) => updateStep('stt', 'modelId', e.target.value)}
          >
            {LLM_MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        {/* قیمت ورودی */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">قیمت ۱ میلیون توکن ورودی ($)</label>
          <input 
            type="number" step="0.01" min="0"
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.inputPrice}
            onChange={(e) => updateStep('stt', 'inputPrice', parseFloat(e.target.value) || 0)}
            dir="ltr"
          />
        </div>

        {/* قیمت خروجی */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">قیمت ۱ میلیون توکن خروجی ($)</label>
          <input 
            type="number" step="0.01" min="0"
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.outputPrice}
            onChange={(e) => updateStep('stt', 'outputPrice', parseFloat(e.target.value) || 0)}
            dir="ltr"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
        {/* طول مکالمه */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">طول مکالمه (دقیقه)</label>
          <input 
            type="number" step="1" min="0"
            className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.callDurationMinutes}
            onChange={(e) => updateStep('stt', 'callDurationMinutes', parseInt(e.target.value) || 0)}
            dir="ltr"
          />
        </div>

        {/* توکن ورودی به ازای هر دقیقه */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">توکن ورودی در هر ۱ دقیقه</label>
          <input 
            type="number" step="1" min="0"
            className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.inputTokensPerMinute}
            onChange={(e) => updateStep('stt', 'inputTokensPerMinute', parseInt(e.target.value) || 0)}
            dir="ltr"
          />
          <p className="text-[10px] text-slate-400 mt-1">
            کل ورودی: {(stepData.callDurationMinutes * stepData.inputTokensPerMinute).toLocaleString()} توکن
          </p>
        </div>

        {/* توکن خروجی به ازای هر دقیقه */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">توکن خروجی در هر ۱ دقیقه</label>
          <input 
            type="number" step="1" min="0"
            className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-purple-500 outline-none"
            value={stepData.outputTokensPerMinute}
            onChange={(e) => updateStep('stt', 'outputTokensPerMinute', parseInt(e.target.value) || 0)}
            dir="ltr"
          />
          <p className="text-[10px] text-slate-400 mt-1">
            کل خروجی: {(stepData.callDurationMinutes * stepData.outputTokensPerMinute).toLocaleString()} توکن
          </p>
        </div>
      </div>
    </div>
  );
};

// کامپوننت مرحله سنجش کیفیت (LLM)
const QualityControlCard = ({ stepData, cost, updateStep }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4 transition hover:shadow-md border-l-4 border-l-blue-500 mt-8 relative">
      {/* فلش اتصال بین مراحل */}
      <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center justify-center text-slate-400">
         <div className="w-px h-6 bg-slate-300"></div>
         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400 -mt-1" viewBox="0 0 20 20" fill="currentColor">
           <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
         </svg>
      </div>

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
        {/* انتخاب مدل LLM */}
        <div className="lg:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1">مدل LLM</label>
          <select 
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
            value={stepData.modelId}
            onChange={(e) => updateStep('qc', 'modelId', e.target.value)}
          >
            {LLM_MODELS.map(m => (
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
              onChange={(e) => updateStep('qc', 'inputPrice', parseFloat(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1">قیمت ۱ میلیون توکن خروجی ($)</label>
            <input 
              type="number" step="0.01" min="0"
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.outputPrice}
              onChange={(e) => updateStep('qc', 'outputPrice', parseFloat(e.target.value) || 0)}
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
              onChange={(e) => updateStep('qc', 'systemMessageTokens', parseInt(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center justify-between gap-1">
              <span>توکن مکالمه (از م۱)</span>
            </label>
            <input 
              type="number" min="0"
              className="w-full text-sm rounded-lg p-2 outline-none transition-colors border bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed font-semibold"
              value={stepData.callTokens}
              readOnly={true}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">میانگین توکن خروجی QC</label>
            <input 
              type="number" min="0"
              className="w-full text-sm bg-white border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              value={stepData.outputTokens}
              onChange={(e) => updateStep('qc', 'outputTokens', parseInt(e.target.value) || 0)}
              dir="ltr"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [dollarRate, setDollarRate] = useState(100000); // به‌روزرسانی نرخ دلار پیش‌فرض
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState(null);

  // وضعیت برای پایپ‌لاین تماس صوتی
  const [steps, setSteps] = useState({
    stt: {
      title: 'مرحله ۱: پردازش صوت و تبدیل به متن (توسط LLM)',
      description: 'ارسال فایل صوتی به مدل‌هایی مانند Gemini برای استخراج متن.',
      modelId: 'google/gemini-flash-latest',
      inputPrice: 0.50,
      outputPrice: 3.00,
      callDurationMinutes: 5, // 5 دقیقه مکالمه
      inputTokensPerMinute: 2000, // تخمین توکن ورودی صوتی به ازای هر دقیقه
      outputTokensPerMinute: 180, // تخمین توکن متنی خروجی به ازای هر دقیقه
    },
    qc: {
      title: 'مرحله ۲: سنجش کیفیت مکالمه (LLM Judge)',
      description: 'بررسی متن استخراج شده توسط هوش مصنوعی بر اساس شاخص‌های QC.',
      modelId: 'openai/gpt-5.4-mini',
      inputPrice: 0.75,
      outputPrice: 4.50,
      systemMessageTokens: 1200, // سیستم مسیج و دستورالعمل‌های طولانی
      callTokens: 900, // (محاسبه خودکار: طول تماس * توکن خروجی م۱)
      outputTokens: 350, // فرم ارزیابی نهایی
    }
  });

  // محاسبه خودکار توکن‌های مکالمه برای مرحله دوم (طول مکالمه * توکن خروجی هر دقیقه از مرحله 1)
  useEffect(() => {
    setSteps((prev) => {
      const duration = prev.stt.callDurationMinutes || 0;
      const outputRate = prev.stt.outputTokensPerMinute || 0;
      const calculatedTokens = duration * outputRate;

      if (prev.qc.callTokens !== calculatedTokens) {
        return {
          ...prev,
          qc: { ...prev.qc, callTokens: calculatedTokens }
        };
      }
      return prev;
    });
  }, [steps.stt.callDurationMinutes, steps.stt.outputTokensPerMinute]);

  const handleExport = () => {
    const dataToExport = { dollarRate, steps };
    const dataStr = JSON.stringify(dataToExport, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voice-qc-config.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showMessage('تنظیمات با موفقیت ذخیره شد.', 'success');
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
          showMessage('تنظیمات با موفقیت بارگذاری شد.', 'success');
        } else {
          showMessage('خطا: فرمت فایل نامعتبر است.', 'error');
        }
      } catch (error) {
        showMessage('خطا در خواندن فایل.', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = null;
  };

  const showMessage = (msg, type) => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const updateStep = (stepKey, field, value) => {
    setSteps((prev) => {
      const updatedStep = { ...prev[stepKey], [field]: value };
      
      // آپدیت قیمت‌ها در صورت تغییر مدل از لیست LLM
      if (field === 'modelId' && value !== 'custom') {
        const selectedModel = LLM_MODELS.find(m => m.id === value);
        if (selectedModel) {
          updatedStep.inputPrice = selectedModel.inputPrice;
          updatedStep.outputPrice = selectedModel.outputPrice;
        }
      } 
      // تغییر مدل به دستی در صورت تغییر قیمت
      else if (field === 'inputPrice' || field === 'outputPrice') {
        updatedStep.modelId = 'custom';
      }

      return { ...prev, [stepKey]: updatedStep };
    });
  };

  const calculateCosts = useMemo(() => {
    // محاسبه هزینه STT (بر اساس توکن ورودی و خروجی LLM)
    const sttDuration = steps.stt.callDurationMinutes || 0;
    const sttInputTokens = sttDuration * (steps.stt.inputTokensPerMinute || 0);
    const sttOutputTokens = sttDuration * (steps.stt.outputTokensPerMinute || 0);
    
    const sttInputUsd = (sttInputTokens / 1000000) * steps.stt.inputPrice;
    const sttOutputUsd = (sttOutputTokens / 1000000) * steps.stt.outputPrice;
    const sttUsd = sttInputUsd + sttOutputUsd;
    
    // محاسبه هزینه QC LLM
    const qcInputTokens = (steps.qc.systemMessageTokens || 0) + (steps.qc.callTokens || 0);
    const qcInputUsd = (qcInputTokens / 1000000) * steps.qc.inputPrice;
    const qcOutputUsd = ((steps.qc.outputTokens || 0) / 1000000) * steps.qc.outputPrice;
    const qcUsd = qcInputUsd + qcOutputUsd;

    const totalUsd = sttUsd + qcUsd;

    return {
      stepCosts: {
        stt: { usd: sttUsd, toman: sttUsd * dollarRate },
        qc: { usd: qcUsd, toman: qcUsd * dollarRate }
      },
      totalUsd,
      totalToman: totalUsd * dollarRate
    };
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
        {/* هدر */}
        <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200 text-white font-bold">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">هزینه‌یابی QC تماس</h1>
                <p className="text-xs text-slate-500">پایپ‌لاین پردازش صوت و داوری LLM</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  onClick={() => fileInputRef.current.click()}
                  className="flex-1 sm:flex-none text-xs bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition font-medium flex items-center justify-center gap-1 shadow-sm"
                >
                  بارگذاری
                </button>
                <input type="file" hidden ref={fileInputRef} onChange={handleImport} accept=".json" />
                
                <button 
                  onClick={handleExport}
                  className="flex-1 sm:flex-none text-xs bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition font-medium flex items-center justify-center gap-1 shadow-sm"
                >
                  ذخیره
                </button>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200 w-full sm:w-auto">
                <label className="text-sm font-semibold text-slate-600 whitespace-nowrap">قیمت دلار (تومان):</label>
                <input 
                  type="number" 
                  className="w-28 text-left bg-white border border-slate-300 rounded-md p-1.5 focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-slate-800"
                  value={dollarRate}
                  onChange={(e) => setDollarRate(parseInt(e.target.value) || 0)}
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        </header>

        {message && (
          <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50">
            <div className={`px-4 py-2 rounded-lg shadow-lg text-sm font-semibold flex items-center gap-2 transition-all ${message.type === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
              {message.text}
            </div>
          </div>
        )}

        {/* محتوای اصلی */}
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-6 flex gap-3 text-sm text-indigo-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0 text-indigo-500 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <p className="leading-relaxed">
              <strong>اتصال هوشمند مراحل:</strong> تعداد توکن‌های ورودی در <em>مرحله ۲ (QC)</em>، به صورت خودکار از حاصل‌ضرب طول مکالمه در توکن‌های <strong>خروجی</strong> <em>مرحله ۱ (STT)</em> محاسبه می‌شود.
            </p>
          </div>

          <div className="space-y-2">
            <VoiceToTextCard 
              stepData={steps.stt} 
              cost={calculateCosts.stepCosts.stt} 
              updateStep={updateStep} 
            />
            
            <QualityControlCard 
              stepData={steps.qc} 
              cost={calculateCosts.stepCosts.qc} 
              updateStep={updateStep} 
            />
          </div>
        </main>

        {/* فوتر */}
        <footer className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 shadow-2xl p-4 z-20">
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-slate-300 text-sm md:text-base text-center md:text-right">
              هزینه پردازش و سنجش کیفیت <strong>یک تماس کامل</strong>:
            </div>
            <div className="flex items-center gap-4 bg-slate-800 rounded-xl p-3 border border-slate-600">
              <div className="text-left" dir="ltr">
                <div className="text-xs text-slate-400 mb-0.5">Total (USD)</div>
                <div className="text-lg font-bold text-emerald-400">{formatCurrency(calculateCosts.totalUsd, 'USD')}</div>
              </div>
              <div className="w-px h-10 bg-slate-600 mx-2"></div>
              <div className="text-right">
                <div className="text-xs text-slate-400 mb-0.5">مجموع (تومان)</div>
                <div className="text-xl font-bold text-white">{formatCurrency(calculateCosts.totalToman, 'TOMAN')}</div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}