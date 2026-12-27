'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Sparkles,
  Lock,
  Copy,
  Check,
  Share2,
  Calculator,
  FileText,
  CloudSun,
  Send,
  Play,
  Crown,
  Heart,
  AlertTriangle,
  Trash2,
  UserPlus,
  Globe,
  RefreshCw,
  MessageSquare,
  X,
  Eye,
  FolderHeart,
  Gift,
  Info,
  Image as ImageIcon,
} from 'lucide-react';
import { ScreenshotImport } from '../components/ScreenshotImport';
import {
  initBilling,
  checkSubscriptionStatus,
  purchaseDobraPlan,
  restoreDobraPurchases,
} from '../lib/billing';

const TEXTS = {
  brand: 'Dobra',
  tagline: 'Satır aralarını insani bir gözle oku',
  placeholder: 'WhatsApp veya Instagram mesajını buraya yapıştır...',
  modeLabel: 'Analiz Merceği',
  modes: {
    net: { name: 'Net', desc: 'Sakin, ılımlı ve objektif özet', pro: false },
    filtresiz: { name: 'Filtresiz', desc: 'Yumuşatmadan dürüst gerçekler', pro: true },
    icgoru: { name: 'İçgörü', desc: 'Empatik derin bağlam okuması', pro: true },
    hamle: { name: 'Hamle', desc: 'Özsaygıyı koruyan hazır yanıtlar', pro: true },
  },
  analyzeBtn: 'Analiz Et',
  analyzing: 'Satır araları okunuyor...',
  watchAdBtn: 'Kısa Reklam İzle (+1 Hak Aç)',
  upgradeBtn: 'Günlük Hak Doldu • Plus / Pro Aç',
  zeroLogBadge: 'Sıfır Sunucu Kaydı • RAM’de İşlenir ve Anında Silinir',
  quotaLeft: 'Bugünkü kalan hak',
  scoreLabel: 'İlgi & Yatırım Skoru',
  redFlagsLabel: 'Kırmızı Bayrak',
  noRedFlags: 'Temiz • Manipülasyon Görünmüyor',
  deepInsightTitle: 'Derin Psikolojik İçgörü',
  repliesTitle: 'Atabileceğin 3 Dengeli Karşı Hamle',
  lockedTitle: 'Plus / Pro ile Kilidi Aç',
  lockedDesc: 'Derin karakter okuması, 3 hazır karşı hamle, 14 günlük kişi hafızası ve kamufle ekran modu.',
  unlockCta: 'Paketleri İncele',
  shareCardBtn: 'Sansürlü Dedikodu Kartı İndir',
  shareNote: 'Mesajların gizli kalır; sadece skor ve etiket paylaşılır.',
  draftTitle: 'Atmadan Önce Test Et',
  draftPlaceholder: 'Ona göndermeyi düşündüğün cevabı yaz, kendini küçük düşürüp düşürmediğine bakalım...',
  draftBtn: 'Cevabımı Puanla',
  memoryTab: '14 Günlük Hafıza',
  analyzeTab: 'Mesaj Analizi',
  modulesTab: 'Yakında',
  memoryDesc: 'Kişi notları yalnızca kendi cihazında 14 gün tutulur, sonra otomatik silinir.',
  personNamePlaceholder: 'Kişi adı veya rumuz (örn: Can)',
  saveMemoryBtn: 'Bu Analizi Kişiye Ekle',
  disguiseLabel: 'Kamufle Ekran Modu',
  paywallTitle: 'Dobra Plus & Pro',
  paywallSubtitle: 'Derdini kimseye anlatamadığın anlarda 7/24 yanında olan dürüst sırdaş.',
  billingNotice50:
    '🎉 %50 Lansman Hediyen tanımlı! Google Play mağaza ödemesi açıldığında seçtiğin paket otomatik olarak yarı fiyatına uygulanacaktır.',
  billingNoticeRegular:
    'Google Play Faturalandırma (Google Play Billing) mağaza paketi yayına alındığında aktif olacaktır.',
  giftPrompt: 'Hediye Kodu Kullan',
  giftPlaceholder: 'Hediye kodunu gir',
  giftActivate: 'Uygula',
  giftActiveBadge: '%50 Lansman Hediyesi Aktif • Tüm paketler yarı fiyatına!',
  disclaimerShort:
    'Yapay zeka destekli iletişim içgörüsüdür; profesyonel psikolojik veya tıbbi terapi yerine geçmez.',
  privacyBtn: 'Gizlilik & Kullanım Şartları',
};

function getArtForAnalysis(res) {
  if (!res) return '/art/kum-saati.jpeg';
  const score = res.score || 50;
  const redFlags = res.redFlagsCount || 0;
  const archetype = (res.archetype || '').toLowerCase();

  if (redFlags >= 2 || archetype.includes('manipülasyon') || archetype.includes('kaçın') || archetype.includes('maske')) {
    return '/art/maske.jpeg';
  }
  if (score >= 75) {
    return '/art/yildiz.jpeg';
  }
  if (score <= 35) {
    return '/art/golge.jpeg';
  }
  if (redFlags > 0 || archetype.includes('gerilim') || archetype.includes('öfke')) {
    return '/art/alev.jpeg';
  }
  if (archetype.includes('belirsiz') || archetype.includes('karmaşa')) {
    return '/art/labirent.jpeg';
  }
  if (archetype.includes('yakın') || archetype.includes('sıcak') || archetype.includes('samimi')) {
    return '/art/eller.jpeg';
  }
  if (archetype.includes('denge') || archetype.includes('ölçü')) {
    return '/art/terazi.jpeg';
  }
  return '/art/kum-saati.jpeg';
}

function getTodayDateStr() {
  if (typeof window === 'undefined') return '2026-01-01';
  return new Date().toISOString().slice(0, 10);
}

export default function Home() {
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  const [lang, setLang] = useState('tr');
  const [tier, setTier] = useState('free');
  const [vipCode, setVipCode] = useState('');

  const [appliedPromoCode, setAppliedPromoCode] = useState(() => {
    try {
      if (typeof window === 'undefined') return '';
      return localStorage.getItem('dobra_vera_promo50') || '';
    } catch {}
    return '';
  });
  const [giftInput, setGiftInput] = useState('');
  const [giftError, setGiftError] = useState('');
  const [giftVerifying, setGiftVerifying] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState('');

  const [activeTab, setActiveTab] = useState('analyze');
  const [disguise, setDisguise] = useState('default');

  const [message, setMessage] = useState('');
  const [mode, setMode] = useState('net');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [freeUsed, setFreeUsed] = useState(() => {
    try {
      if (typeof window === 'undefined') return 0;
      const today = getTodayDateStr();
      const quotaData = JSON.parse(localStorage.getItem('dobra_vera_quota') || '{}');
      if (quotaData.date === today) {
        return quotaData.used || 0;
      }
    } catch {}
    return 0;
  });
  const [adsWatched, setAdsWatched] = useState(() => {
    try {
      if (typeof window === 'undefined') return 0;
      const today = getTodayDateStr();
      const quotaData = JSON.parse(localStorage.getItem('dobra_vera_quota') || '{}');
      if (quotaData.date === today) {
        return quotaData.ads || 0;
      }
    } catch {}
    return 0;
  });
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adCountdown, setAdCountdown] = useState(5);

  const [paywallOpen, setPaywallOpen] = useState(false);
  const [billingNoticeOpen, setBillingNoticeOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const [draftReply, setDraftReply] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftResult, setDraftResult] = useState(null);

  const [personName, setPersonName] = useState('');
  const [selectedPerson, setSelectedPerson] = useState('');
  const [memories, setMemories] = useState(() => {
    try {
      if (typeof window === 'undefined') return [];
      const savedMemories = JSON.parse(localStorage.getItem('dobra_vera_memories') || '[]');
      const now = Date.now();
      const fourteenDays = 14 * 24 * 60 * 60 * 1000;
      const valid = savedMemories.filter((item) => now - item.createdAt < fourteenDays);
      localStorage.setItem('dobra_vera_memories', JSON.stringify(valid));
      return valid;
    } catch {}
    return [];
  });
  const [nowTime] = useState(() => (typeof window !== 'undefined' ? Date.now() : 0));

  const t = TEXTS;
  const isPaid = tier === 'plus' || tier === 'pro';
  const has50Discount = Boolean(appliedPromoCode);
  const totalFreeAllowed = 1 + adsWatched;
  const freeRemaining = Math.max(0, totalFreeAllowed - freeUsed);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setSplashFading(true), 1400);
    const hideTimer = setTimeout(() => setSplashVisible(false), 1900);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    const setupBilling = async () => {
      await initBilling();
      const status = await checkSubscriptionStatus();
      if (status !== 'free') {
        setTier(status);
      }
    };
    setupBilling();

    try {
      const today = getTodayDateStr();
      const quotaData = JSON.parse(localStorage.getItem('dobra_vera_quota') || '{}');
      if (quotaData.date !== today) {
        localStorage.setItem(
          'dobra_vera_quota',
          JSON.stringify({ date: today, used: freeUsed, ads: adsWatched })
        );
      }

      const savedVip = localStorage.getItem('dobra_vera_vip') || '';
      if (savedVip) {
        fetch('/api/Api', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'redeem_code', giftCode: savedVip, lang: 'tr' }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.valid && d.type === 'vip') {
              setVipCode(savedVip);
              setTier('pro');
            } else {
              localStorage.removeItem('dobra_vera_vip');
            }
          })
          .catch(() => {});
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handlePlanPurchase = async (planId) => {
    const resultStatus = await purchaseDobraPlan(planId);
    if (resultStatus === 'web') {
      setBillingNoticeOpen(true);
      return;
    }
    if (resultStatus === 'pro' || resultStatus === 'plus') {
      setTier(resultStatus);
      setPaywallOpen(false);
    }
  };

  const handleRestore = async () => {
    setRestoreLoading(true);
    setRestoreMsg('');
    try {
      const status = await restoreDobraPurchases();
      if (status === 'pro' || status === 'plus') {
        setTier(status);
        setPaywallOpen(false);
      } else {
        setRestoreMsg(
          lang === 'tr'
            ? 'Aktif bir abonelik veya satın alma bulunamadı.'
            : 'No active subscription or purchase found.'
        );
      }
    } catch {
      setRestoreMsg(
        lang === 'tr'
          ? 'Geri yükleme şu an yapılamadı.'
          : 'Restore could not be completed.'
      );
    } finally {
      setRestoreLoading(false);
    }
  };

  const persistQuota = (newUsed, newAds) => {
    try {
      localStorage.setItem(
        'dobra_vera_quota',
        JSON.stringify({
          date: getTodayDateStr(),
          used: newUsed,
          ads: newAds,
        })
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const titles = {
      default: lang === 'tr' ? 'Dobra by Kage — Mesaj İçgörüsü' : 'Vera by Kage — Message Insight',
      calc: lang === 'tr' ? 'Hesap Makinesi' : 'Calculator',
      notes: lang === 'tr' ? 'Notlarım' : 'Quick Notes',
      weather: lang === 'tr' ? 'Hava Durumu • 21°C' : 'Weather • 70°F',
    };
    document.title = titles[disguise];
  }, [disguise, lang]);

  useEffect(() => {
    if (!adModalOpen) return;
    if (adCountdown <= 0) return;
    const timer = setTimeout(() => setAdCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [adModalOpen, adCountdown]);

  const handleRedeemGiftCode = async () => {
    if (!giftInput.trim()) return;
    setGiftVerifying(true);
    setGiftError('');
    try {
      const res = await fetch('/api/Api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'redeem_code',
          giftCode: giftInput.trim(),
          lang,
        }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        if (data.type === 'vip') {
          setVipCode(giftInput.trim());
          setTier('pro');
          localStorage.setItem('dobra_vera_vip', giftInput.trim());
          setGiftInput('');
          setPaywallOpen(false);
        } else if (data.type === 'promo50') {
          setAppliedPromoCode(data.code);
          localStorage.setItem('dobra_vera_promo50', data.code);
          setGiftInput('');
        }
      } else {
        setGiftError(data.error || 'Kod geçersiz.');
      }
    } catch {
      setGiftError('Bağlantı hatası.');
    } finally {
      setGiftVerifying(false);
    }
  };

  const handleRemovePromoCode = () => {
    setAppliedPromoCode('');
    setBillingNoticeOpen(false);
    try {
      localStorage.removeItem('dobra_vera_promo50');
    } catch {
      // ignore
    }
  };

  const handleModeSelect = (key) => {
    if (t.modes[key].pro && !isPaid) {
      setBillingNoticeOpen(false);
      setPaywallOpen(true);
      return;
    }
    setMode(key);
  };

  const handleAnalyze = async () => {
    if (!message.trim()) return;
    if (!isPaid && freeRemaining <= 0) {
      if (adsWatched < 2) {
        setAdCountdown(5);
        setAdModalOpen(true);
      } else {
        setBillingNoticeOpen(false);
        setPaywallOpen(true);
      }
      return;
    }

    setLoading(true);
    setError('');
    setDraftResult(null);

    const personHistory = selectedPerson
      ? memories
          .filter((m) => m.name.toLowerCase() === selectedPerson.toLowerCase())
          .map((m) => `[${new Date(m.createdAt).toLocaleDateString()}] Skor:%${m.score} (${m.archetype}): ${m.summary}`)
          .join(' | ')
      : '';

    try {
      const res = await fetch('/api/Api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze',
          message,
          mode: isPaid ? mode : 'net',
          vipCode,
          lang,
          personContext: personHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Bir sorun oluştu.');
      } else {
        setResult(data);
        if (!isPaid) {
          const nextUsed = freeUsed + 1;
          setFreeUsed(nextUsed);
          persistQuota(nextUsed, adsWatched);
        }
      }
    } catch {
      setError(lang === 'tr' ? 'Bağlantı hatası oluştu.' : 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteAd = () => {
    const nextAds = adsWatched + 1;
    setAdsWatched(nextAds);
    persistQuota(freeUsed, nextAds);
    setAdModalOpen(false);
  };

  const handleCheckDraft = async () => {
    if (!draftReply.trim()) return;
    if (!isPaid) {
      setBillingNoticeOpen(false);
      setPaywallOpen(true);
      return;
    }
    setDraftLoading(true);
    try {
      const res = await fetch('/api/Api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'check_reply',
          message,
          draftReply,
          vipCode,
          lang,
        }),
      });
      const data = await res.json();
      if (res.ok) setDraftResult(data);
    } finally {
      setDraftLoading(false);
    }
  };

  const handleSaveMemory = () => {
    if (!isPaid) {
      setBillingNoticeOpen(false);
      setPaywallOpen(true);
      return;
    }
    if (!personName.trim() || !result) return;
    const entry = {
      id: Date.now(),
      name: personName.trim(),
      score: result.score,
      archetype: result.archetype,
      summary: result.summary,
      createdAt: Date.now(),
    };
    const updated = [entry, ...memories];
    setMemories(updated);
    localStorage.setItem('dobra_vera_memories', JSON.stringify(updated));
    setPersonName('');
    setActiveTab('memory');
  };

  const handleDeleteMemory = (id) => {
    const updated = memories.filter((m) => m.id !== id);
    setMemories(updated);
    localStorage.setItem('dobra_vera_memories', JSON.stringify(updated));
  };

  const handleDownloadShareCard = () => {
    if (!result) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, '#09090b');
    grad.addColorStop(0.5, '#181024');
    grad.addColorStop(1, '#1f0c18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.lineWidth = 4;
    ctx.roundRect(70, 70, 940, 1210, 48);
    ctx.stroke();

    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.brand.toUpperCase(), 540, 185);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '24px sans-serif';
    ctx.fillText('by Kage', 540, 222);

    ctx.fillStyle = '#71717a';
    ctx.font = '24px sans-serif';
    ctx.fillText(
      lang === 'tr' ? 'SANSÜRLÜ İLİŞKİ OTOPSİ KARTI' : 'CENSORED MESSAGE INSIGHT CARD',
      540,
      272
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 210px sans-serif';
    ctx.fillText(`%${result.score}`, 540, 540);

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '34px sans-serif';
    ctx.fillText(t.scoreLabel, 540, 610);

    ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
    ctx.beginPath();
    ctx.roundRect(190, 690, 700, 110, 55);
    ctx.fill();

    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(result.archetype || '', 540, 760);

    ctx.fillStyle = result.redFlagsCount > 0 ? '#fb7185' : '#34d399';
    ctx.font = 'bold 38px sans-serif';
    const flagText =
      result.redFlagsCount > 0
        ? `${result.redFlagsCount} ${t.redFlagsLabel}`
        : t.noRedFlags;
    ctx.fillText(flagText, 540, 910);

    ctx.fillStyle = '#71717a';
    ctx.font = '26px sans-serif';
    ctx.fillText(
      lang === 'tr'
        ? 'Özel mesajlar gizlendi • Sıfır sunucu kaydı'
        : 'Private chat hidden • Zero server logs',
      540,
      1150
    );

    const link = document.createElement('a');
    link.download = `${t.brand.toLowerCase()}-kart.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const copyReply = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const renderBrandHeader = () => {
    if (disguise === 'calc') {
      return (
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center text-emerald-400">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base text-zinc-100">
              {lang === 'tr' ? 'Hesap Makinesi' : 'Calculator'}
            </h1>
            <p className="text-[11px] text-zinc-500">v1.0</p>
          </div>
        </div>
      );
    }
    if (disguise === 'notes') {
      return (
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center text-amber-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base text-zinc-100">
              {lang === 'tr' ? 'Not Defteri' : 'Quick Notes'}
            </h1>
            <p className="text-[11px] text-zinc-500">v1.0</p>
          </div>
        </div>
      );
    }
    if (disguise === 'weather') {
      return (
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center text-sky-400">
            <CloudSun className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base text-zinc-100">
              {lang === 'tr' ? 'Hava Durumu' : 'Weather'}
            </h1>
            <p className="text-[11px] text-zinc-500">21°C</p>
          </div>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/10 shadow-lg shadow-violet-500/15 bg-zinc-950 shrink-0">
          <img
            src="/icon.png"
            alt={t.brand}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <div className="flex items-baseline gap-1.5">
            <h1 className="font-bold text-lg tracking-tight text-white">{t.brand}</h1>
            <span className="text-[10px] text-zinc-500 font-medium">by Kage</span>
          </div>
          <p className="text-[11px] text-zinc-400">{t.tagline}</p>
        </div>
      </div>
    );
  };

  return (
    <div translate="no" className="min-h-screen bg-zinc-950 text-zinc-100 flex justify-center px-3 py-4 sm:py-8">
      {/* KAGE BRANDED OPENING SPLASH SCREEN */}
      {splashVisible && (
        <div
          className={`fixed inset-0 z-[100] bg-zinc-950 flex flex-col items-center justify-center px-6 overflow-hidden transition-all duration-500 ${
            splashFading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-rose-600/20 via-pink-500/15 to-violet-600/25 blur-3xl pointer-events-none" />

          <div className="relative flex items-center justify-center mb-7">
            <div className="absolute -inset-3 rounded-3xl bg-gradient-to-r from-rose-500/35 via-fuchsia-500/30 to-violet-600/40 blur-xl animate-pulse" />
            <div className="relative w-24 h-24 rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-zinc-950">
              <img
                src="/icon.png"
                alt={t.brand}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="relative flex flex-col items-center">
            <div className="absolute -inset-x-8 -inset-y-2 rounded-full bg-gradient-to-r from-rose-500/35 via-fuchsia-500/30 to-violet-600/35 blur-2xl animate-pulse pointer-events-none" />
            <h1 className="relative text-5xl font-black tracking-[0.22em] uppercase bg-gradient-to-r from-white via-rose-100 to-violet-200 bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(244,63,94,0.65)] pl-[0.22em]">
              {t.brand.toUpperCase()}
            </h1>
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="text-xs lowercase font-normal tracking-[0.2em] text-zinc-500">
              by
            </span>
            <span className="text-sm font-bold tracking-[0.22em] text-zinc-200">
              Kage
            </span>
          </div>

          <p className="mt-4 text-xs text-zinc-400 text-center max-w-xs">
            {t.tagline}
          </p>

          <div className="mt-8 w-28 h-0.5 rounded-full bg-zinc-800/90 overflow-hidden">
            <div className="h-full w-full bg-gradient-to-r from-rose-500 via-pink-500 to-violet-500 animate-pulse" />
          </div>
        </div>
      )}

      <div className="w-full max-w-md space-y-6 pb-20">
        {/* Top Bar */}
        <header className="flex items-center justify-between border-b border-zinc-800/40 pb-4 pt-2">
          {renderBrandHeader()}

          <div className="flex items-center gap-2">
            {isPaid ? (
              <span className="px-2.5 py-1 rounded text-[11px] font-medium bg-zinc-900 text-zinc-200 border border-zinc-800 flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" />
                <span>{tier === 'pro' ? 'PRO' : 'PLUS'}</span>
              </span>
            ) : (
              <button
                onClick={() => {
                  setBillingNoticeOpen(false);
                  setPaywallOpen(true);
                }}
                className="px-2.5 py-1 rounded text-[11px] font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 transition flex items-center gap-1"
              >
                <Crown className="w-3 h-3 text-rose-400" />
                <span>{has50Discount ? 'PLUS %50' : 'PLUS'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-6 border-b border-zinc-800/40 pb-3 text-xs font-medium">
          <button
            onClick={() => setActiveTab('analyze')}
            className={`transition pb-1 relative ${
              activeTab === 'analyze'
                ? 'text-white font-semibold'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t.analyzeTab}
            {activeTab === 'analyze' && (
              <span className="absolute -bottom-[13px] left-0 right-0 h-0.5 bg-white" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('memory')}
            className={`transition pb-1 relative flex items-center gap-1.5 ${
              activeTab === 'memory'
                ? 'text-white font-semibold'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span>{t.memoryTab}</span>
            {!isPaid && <Lock className="w-3 h-3 text-zinc-500" />}
            {activeTab === 'memory' && (
              <span className="absolute -bottom-[13px] left-0 right-0 h-0.5 bg-white" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`transition pb-1 relative ${
              activeTab === 'modules'
                ? 'text-white font-semibold'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t.modulesTab}
            {activeTab === 'modules' && (
              <span className="absolute -bottom-[13px] left-0 right-0 h-0.5 bg-white" />
            )}
          </button>
        </nav>

        {/* TAB 1: ANALYZE */}
        {activeTab === 'analyze' && (
          <main className="space-y-6">
            <div className="space-y-4">
              {isPaid && memories.length > 0 && (
                <div className="flex justify-end">
                  <div className="flex items-center gap-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded px-2.5 py-1">
                    <FolderHeart className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <select
                      value={selectedPerson}
                      onChange={(e) => setSelectedPerson(e.target.value)}
                      className="bg-transparent text-[11px] text-zinc-300 focus:outline-none cursor-pointer"
                    >
                      <option value="" className="bg-[#09090B]">
                        Kişi seç (İsteğe bağlı)
                      </option>
                      {[...new Set(memories.map((m) => m.name))].map((name) => (
                        <option key={name} value={name} className="bg-[#09090B]">
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <ScreenshotImport
                lang="tr"
                onExtractText={(text) =>
                  setMessage((prev) => (prev ? `${prev}\n\n${text}` : text))
                }
              />

              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.placeholder}
                className="w-full bg-[#09090B] border border-zinc-800/90 focus:border-zinc-500 rounded-xl p-4 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none resize-none transition duration-150"
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400 font-medium px-0.5">
                  <span>{t.modeLabel}</span>
                  {!isPaid && (
                    <span className="text-[11px] text-zinc-500">
                      {t.quotaLeft}: <strong className="text-zinc-300 font-normal">{freeRemaining}</strong>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(t.modes).map(([key, item]) => {
                    const active = mode === key;
                    return (
                      <button
                        key={key}
                        onClick={() => handleModeSelect(key)}
                        className={`p-3 rounded-xl border text-left transition duration-150 ${
                          active
                            ? 'bg-zinc-900 border-zinc-600 text-white'
                            : 'bg-zinc-900/30 border-zinc-800/80 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-200">{item.name}</span>
                          {item.pro && !isPaid && (
                            <Lock className="w-3 h-3 text-zinc-500" />
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-1 line-clamp-1 font-light">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {loading && (
                <div className="my-3 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-center space-y-3">
                  <div className="relative w-full h-40 mx-auto overflow-hidden rounded-xl border border-zinc-800/80">
                    <img
                      src="/art/kum-saati.jpeg"
                      alt="Dobra Atmosfer"
                      className="w-full h-full object-cover animate-pulse duration-700 opacity-90 scale-[1.02]"
                    />
                  </div>
                  <p className="text-xs text-zinc-400 font-light tracking-wide animate-pulse">{t.analyzing}</p>
                </div>
              )}

              {!isPaid && freeRemaining <= 0 && adsWatched < 2 ? (
                <button
                  onClick={() => {
                    setAdCountdown(5);
                    setAdModalOpen(true);
                  }}
                  className="w-full py-3.5 rounded-xl bg-zinc-200 hover:bg-white text-zinc-950 font-medium text-sm flex items-center justify-center gap-2 transition duration-150"
                >
                  <Play className="w-4 h-4 fill-current text-zinc-950" />
                  <span>{t.watchAdBtn} ({2 - adsWatched}/2)</span>
                </button>
              ) : !isPaid && freeRemaining <= 0 ? (
                <button
                  onClick={() => {
                    setBillingNoticeOpen(false);
                    setPaywallOpen(true);
                  }}
                  className="w-full py-3.5 rounded-xl bg-zinc-200 hover:bg-white text-zinc-950 font-medium text-sm flex items-center justify-center gap-2 transition duration-150"
                >
                  <Crown className="w-4 h-4 text-zinc-950" />
                  <span>{t.upgradeBtn}</span>
                </button>
              ) : (
                <button
                  onClick={handleAnalyze}
                  disabled={loading || !message.trim()}
                  className="w-full py-3.5 rounded-xl bg-zinc-100 hover:bg-white disabled:opacity-30 text-zinc-950 font-medium text-sm flex items-center justify-center gap-2 transition duration-150"
                >
                  {loading ? (
                    <span key="loading" className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
                      <span>{t.analyzing}</span>
                    </span>
                  ) : (
                    <span key="idle" className="flex items-center justify-center gap-2">
                      <Sparkles className="w-4 h-4 text-zinc-950" />
                      <span>{t.analyzeBtn}</span>
                    </span>
                  )}
                </button>
              )}

              {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-center">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-zinc-500 font-light">
                <Shield className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                <span>{t.zeroLogBadge}</span>
              </div>
            </div>

            {/* ANALYSIS RESULT SECTION */}
            {result && (
              <section className="border-t border-zinc-800/60 pt-6 space-y-6">
                <div className="relative w-full h-44 overflow-hidden rounded-2xl border border-zinc-800/80 shadow-2xl bg-zinc-900 mb-2">
                  <img
                    src={getArtForAnalysis(result)}
                    alt="Atmosferik Sahne"
                    className="w-full h-full object-cover opacity-90 transition-all duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-transparent opacity-80" />
                  <span className="absolute bottom-3 left-4 text-[11px] font-medium text-zinc-300 tracking-wider uppercase bg-zinc-950/70 px-2.5 py-1 rounded border border-zinc-800/80 backdrop-blur-sm">
                    {result.archetype}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-widest text-zinc-500 font-medium">
                      {t.scoreLabel}
                    </span>
                    <div className="text-5xl font-light text-white tracking-tight mt-1">
                      %{result.score}
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    <span className="text-[11px] text-zinc-400 font-medium block">
                      {result.archetype}
                    </span>
                    <span className="text-[10px] text-zinc-600 block">
                      {result.modelUsed}
                    </span>
                  </div>
                </div>

                <div className="border-y border-zinc-800/40 py-3 flex items-center justify-between text-xs">
                  <div
                    className={`flex items-center gap-2 font-medium ${
                      result.redFlagsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>
                      {result.redFlagsCount > 0
                        ? `${result.redFlagsCount} ${t.redFlagsLabel}`
                        : t.noRedFlags}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-light text-zinc-300 leading-relaxed">
                    {result.summary}
                  </p>
                  {result.redFlags?.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-zinc-800/40">
                      {result.redFlags.map((flag, i) => (
                        <li key={i} className="text-xs text-rose-300/90 flex items-start gap-2 font-light">
                          <span className="text-rose-500">•</span>
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {isPaid ? (
                  <div className="space-y-6 pt-2">
                    <div className="border-t border-zinc-800/60 pt-4 space-y-2">
                      <h3 className="text-xs font-medium text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                        <Eye className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{t.deepInsightTitle}</span>
                      </h3>
                      <p className="text-xs font-light text-zinc-300 leading-relaxed">
                        {result.deepInsight}
                      </p>
                    </div>

                    <div className="border-t border-zinc-800/60 pt-4 space-y-3">
                      <h3 className="text-xs font-medium text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                        <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{t.repliesTitle}</span>
                      </h3>
                      <div className="space-y-2.5">
                        {result.replies?.map((rep, idx) => (
                          <div
                            key={idx}
                            className="bg-zinc-900/30 border border-zinc-800/70 rounded-xl p-3.5 flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <span className="text-[10px] uppercase tracking-wider font-medium text-zinc-400 block">
                                {rep.tone}
                              </span>
                              <p className="text-xs font-light text-zinc-200">{rep.text}</p>
                            </div>
                            <button
                              onClick={() => copyReply(rep.text, idx)}
                              className="p-2 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 shrink-0 transition"
                            >
                              {copiedIdx === idx ? (
                                <span key="copied">
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                </span>
                              ) : (
                                <span key="copy">
                                  <Copy className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/60 pt-4 flex gap-2">
                      <input
                        type="text"
                        value={personName}
                        onChange={(e) => setPersonName(e.target.value)}
                        placeholder={t.personNamePlaceholder}
                        className="flex-1 bg-[#09090B] border border-zinc-800/90 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition"
                      />
                      <button
                        onClick={handleSaveMemory}
                        className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{t.saveMemoryBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-zinc-800/60 pt-4">
                    <div className="relative rounded-2xl overflow-hidden border border-zinc-800/80 bg-zinc-900/30 p-5">
                      <div className="blur-sm select-none pointer-events-none space-y-2 opacity-30">
                        <div className="h-4 bg-zinc-800 rounded w-1/2" />
                        <div className="h-3 bg-zinc-800 rounded w-full" />
                        <div className="h-3 bg-zinc-800 rounded w-5/6" />
                      </div>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-[#09090B]/85 backdrop-blur-[1px]">
                        <Lock className="w-5 h-5 text-zinc-400 mb-2" />
                        <h4 className="text-xs font-medium text-white">{t.lockedTitle}</h4>
                        <p className="text-[11px] font-light text-zinc-400 mt-1 max-w-xs">
                          {t.lockedDesc}
                        </p>
                        <button
                          onClick={() => {
                            setBillingNoticeOpen(false);
                            setPaywallOpen(true);
                          }}
                          className="mt-3 px-4 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-medium transition"
                        >
                          {t.unlockCta}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="border-t border-zinc-800/60 pt-6 space-y-6">
                  <div className="space-y-2">
                    <button
                      onClick={handleDownloadShareCard}
                      className="w-full py-3 rounded-xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition"
                    >
                      <Share2 className="w-4 h-4 text-zinc-400" />
                      <span>{t.shareCardBtn}</span>
                    </button>
                    <p className="text-[10px] text-zinc-500 text-center font-light">{t.shareNote}</p>
                  </div>

                  <div className="border-t border-zinc-800/60 pt-4 space-y-3">
                    <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                      <Send className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{t.draftTitle}</span>
                    </h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draftReply}
                        onChange={(e) => setDraftReply(e.target.value)}
                        placeholder={t.draftPlaceholder}
                        className="flex-1 bg-[#09090B] border border-zinc-800/90 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition"
                      />
                      <button
                        onClick={handleCheckDraft}
                        disabled={draftLoading}
                        className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 shrink-0 transition"
                      >
                        <span key={draftLoading ? 'draft-loading' : 'draft-idle'}>
                          {draftLoading ? '...' : t.draftBtn}
                        </span>
                      </button>
                    </div>
                    {draftResult && (
                      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-3.5 space-y-1.5 text-xs font-light">
                        <div className="flex justify-between font-medium text-zinc-200">
                          <span>{draftResult.verdict}</span>
                          <span>%{draftResult.score}</span>
                        </div>
                        <p className="text-zinc-300">{draftResult.feedback}</p>
                        <p className="text-zinc-200 pt-1 border-t border-zinc-800/40 font-normal">
                          → {draftResult.betterAlternative}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </main>
        )}

        {/* TAB 2: 14-DAY LOCAL MEMORY & STEALTH SCREEN MODE */}
        {activeTab === 'memory' && (
          <section className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">{t.disguiseLabel}</span>
                {!isPaid && (
                  <span className="text-[10px] text-rose-400 font-semibold">PLUS / PRO</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'default', label: t.brand, icon: Sparkles },
                  { id: 'calc', label: lang === 'tr' ? 'Hesap' : 'Calc', icon: Calculator },
                  { id: 'notes', label: lang === 'tr' ? 'Notlar' : 'Notes', icon: FileText },
                  { id: 'weather', label: lang === 'tr' ? 'Hava' : 'Weather', icon: CloudSun },
                ].map((item) => {
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (!isPaid) {
                          setBillingNoticeOpen(false);
                          setPaywallOpen(true);
                        } else {
                          setDisguise(item.id);
                        }
                      }}
                      className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-[11px] transition ${
                        disguise === item.id
                          ? 'bg-violet-500/20 border-violet-500 text-white'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-3 space-y-2">
              <p className="text-[11px] text-zinc-400">{t.memoryDesc}</p>
              {memories.length === 0 ? (
                <div className="text-center py-8 text-xs text-zinc-500">
                  Henüz cihazına kaydedilmiş kişi notu yok.
                </div>
              ) : (
                <div className="space-y-2">
                  {memories.map((m) => {
                    const daysLeft = Math.max(
                      1,
                      14 - Math.floor((nowTime - m.createdAt) / (1000 * 60 * 60 * 24))
                    );
                    return (
                      <div
                        key={m.id}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{m.name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                              %{m.score} • {m.archetype}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {daysLeft} gün kaldı
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">{m.summary}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteMemory(m.id)}
                          className="p-1.5 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: UPCOMING MODULES */}
        {activeTab === 'modules' && (
          <section className="space-y-3">
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-400" />
                  <span>{lang === 'tr' ? 'Bana Uygun mu? (Derin Uyumluluk)' : 'Are We Compatible?'}</span>
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                  V1.1
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {lang === 'tr'
                  ? 'Kendi beklentilerini ve karşı tarafın özelliklerini gir; 3 ay sonra nerede tıkanacağınızı dürüstçe gör.'
                  : 'Enter your traits and theirs to see where power dynamics and friction will show up.'}
              </p>
            </div>

            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>{lang === 'tr' ? 'WhatsApp .txt İlişki Röntgeni' : 'WhatsApp .txt Chat X-Ray'}</span>
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                  V1.2
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {lang === 'tr'
                  ? 'Kim daha çok yazıyor, ortalama cevap süresi kaç dakika ve ilgi ne zaman soğudu — %100 cihaz içi analiz.'
                  : 'Who texts more, average reply delay, and interest trend—processed 100% locally on your phone.'}
              </p>
            </div>
          </section>
        )}

        {/* Legal & Privacy Footer */}
        <footer className="pt-2 pb-4 text-center space-y-1.5">
          <p className="text-[10px] text-zinc-500 px-4 leading-relaxed">
            {t.disclaimerShort}
          </p>
          <div className="flex items-center justify-center gap-3 text-[11px] text-zinc-400">
            <span className="font-semibold text-zinc-500">Kage</span>
            <span>•</span>
            <button
              onClick={() => setLegalModalOpen(true)}
              className="hover:text-zinc-200 underline inline-flex items-center gap-1"
            >
              <Info className="w-3 h-3" />
              <span>{t.privacyBtn}</span>
            </button>
          </div>
        </footer>
      </div>

      {/* REWARDED AD MODAL */}
      {adModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <Play className="w-6 h-6 fill-current" />
            </div>
            <h3 className="text-base font-bold text-white">
              {lang === 'tr' ? 'Ödüllü Video Reklam' : 'Rewarded Video Ad'}
            </h3>
            <p className="text-xs text-zinc-400">
              {lang === 'tr'
                ? 'Android sürümünde burada Google AdMob video reklamı oynar ve sana +1 ücretsiz analiz hakkı kazandırır.'
                : 'On Android, a Google AdMob rewarded video plays here to grant +1 free read.'}
            </p>
            <button
              disabled={adCountdown > 0}
              onClick={handleCompleteAd}
              className="w-full py-3 rounded-xl bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-bold text-xs"
            >
              <span key={adCountdown > 0 ? 'counting' : 'ready'}>
                {adCountdown > 0
                  ? `${adCountdown}s...`
                  : lang === 'tr'
                  ? '+1 Analiz Hakkını Al'
                  : 'Claim +1 Read'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* PAYWALL MODAL */}
      {paywallOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white">{t.paywallTitle}</h3>
                <p className="text-xs text-zinc-400 mt-0.5">{t.paywallSubtitle}</p>
              </div>
              <button
                onClick={() => setPaywallOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {has50Discount && (
              <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 font-semibold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{t.giftActiveBadge}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 font-mono">
                    {appliedPromoCode}
                  </span>
                  <button
                    onClick={handleRemovePromoCode}
                    className="p-1 rounded hover:bg-emerald-500/20 text-emerald-200"
                    title={lang === 'tr' ? 'Kodu Kaldır' : 'Remove Code'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {billingNoticeOpen && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 text-center">
                {has50Discount ? t.billingNotice50 : t.billingNoticeRegular}
              </div>
            )}

            <div className="space-y-2.5">
              {/* PRO PLAN */}
              <div
                onClick={() => handlePlanPurchase('dobra_pro_monthly')}
                className="cursor-pointer p-3.5 rounded-2xl bg-gradient-to-r from-rose-500/20 to-violet-600/20 border-2 border-rose-500 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-white">
                    {t.brand} Pro ({lang === 'tr' ? 'Aylık' : 'Monthly'})
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                    {has50Discount
                      ? lang === 'tr'
                        ? '%50 HEDİYE İNDİRİMİ'
                        : '50% GIFT OFF'
                      : lang === 'tr'
                      ? 'EN POPÜLER'
                      : 'MOST POPULAR'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  {has50Discount && (
                    <span className="text-sm text-zinc-400 line-through">
                      {lang === 'tr' ? '199,99 ₺' : '$12.99'}
                    </span>
                  )}
                  <span className="text-xl font-black text-white">
                    {has50Discount
                      ? lang === 'tr'
                        ? '99,99 ₺ / ay'
                        : '$6.49 / mo'
                      : lang === 'tr'
                      ? '199,99 ₺ / ay'
                      : '$12.99 / mo'}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300">
                  {lang === 'tr'
                    ? 'Aylık 80 Derin Analiz • Güçlü AI Motoru • Kamufle Ekran • 14 Günlük Hafıza • Sıfır Reklam'
                    : '80 Deep Reads/mo • Pro Reasoning Engine • Stealth Screen • 14-Day Memory • No Ads'}
                </p>
              </div>

              {/* PLUS PLAN */}
              <div
                onClick={() => handlePlanPurchase('dobra_plus_weekly')}
                className="cursor-pointer p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">
                    {t.brand} Plus ({lang === 'tr' ? 'Haftalık' : 'Weekly'})
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    {has50Discount && (
                      <span className="text-xs text-zinc-500 line-through">
                        {lang === 'tr' ? '79,99 ₺' : '$4.99'}
                      </span>
                    )}
                    <span className="text-sm font-extrabold text-rose-400">
                      {has50Discount
                        ? lang === 'tr'
                          ? '39,99 ₺ / hafta'
                          : '$2.49 / wk'
                        : lang === 'tr'
                        ? '79,99 ₺ / hafta'
                        : '$4.99 / wk'}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-400">
                  {lang === 'tr'
                    ? 'Haftalık 20 Derin Analiz • Tüm Analiz Mercekleri • Kamufle Ekran • Sıfır Reklam'
                    : '20 Deep Reads/wk • All Analysis Lenses • Stealth Screen • No Ads'}
                </p>
              </div>
            </div>

            {/* TEK SEFERLİK PAKETLER */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => handlePlanPurchase('dobra_pack_10')}
                className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-left hover:border-zinc-700"
              >
                <div className="text-xs font-bold text-white">
                  {lang === 'tr' ? 'Netlik Paketi' : 'Clarity Pack'}
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  {has50Discount && (
                    <span className="text-[11px] text-zinc-500 line-through">
                      {lang === 'tr' ? '44,99 ₺' : '$2.99'}
                    </span>
                  )}
                  <span className="text-sm font-extrabold text-violet-400">
                    {has50Discount
                      ? lang === 'tr'
                        ? '22,49 ₺'
                        : '$1.49'
                      : lang === 'tr'
                      ? '44,99 ₺'
                      : '$2.99'}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {lang === 'tr' ? '10 Derin Analiz (Süresiz)' : '10 Deep Reads (Never expires)'}
                </div>
              </button>

              <button
                onClick={() => handlePlanPurchase('dobra_pack_25')}
                className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-left hover:border-zinc-700"
              >
                <div className="text-xs font-bold text-white">
                  {lang === 'tr' ? 'Devam Paketi' : 'Keep Going Pack'}
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  {has50Discount && (
                    <span className="text-[11px] text-zinc-500 line-through">
                      {lang === 'tr' ? '89,99 ₺' : '$5.99'}
                    </span>
                  )}
                  <span className="text-sm font-extrabold text-violet-400">
                    {has50Discount
                      ? lang === 'tr'
                        ? '44,99 ₺'
                        : '$2.99'
                      : lang === 'tr'
                      ? '89,99 ₺'
                      : '$5.99'}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {lang === 'tr' ? '25 Derin Analiz (Süresiz)' : '25 Deep Reads (Never expires)'}
                </div>
              </button>
            </div>

            {/* SATIN ALIMLARI GERİ YÜKLE */}
            <div className="border-t border-zinc-800 pt-3 space-y-1.5">
              <button
                type="button"
                disabled={restoreLoading}
                onClick={handleRestore}
                className="w-full py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${restoreLoading ? 'animate-spin' : ''}`} />
                <span>
                  {restoreLoading
                    ? lang === 'tr'
                      ? 'Kontrol ediliyor...'
                      : 'Checking...'
                    : lang === 'tr'
                    ? 'Satın Alımları Geri Yükle'
                    : 'Restore Purchases'}
                </span>
              </button>
              {restoreMsg && (
                <p className="text-[11px] text-zinc-400 text-center">{restoreMsg}</p>
              )}
            </div>

            {/* HEDİYE KODU KULLAN BÖLÜMÜ */}
            <div className="border-t border-zinc-800 pt-3 space-y-2">
              <label className="text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-rose-400" />
                <span>{t.giftPrompt}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={giftInput}
                  onChange={(e) => setGiftInput(e.target.value.toUpperCase())}
                  placeholder={t.giftPlaceholder}
                  className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-rose-500/60 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 placeholder-zinc-500 focus:outline-none uppercase"
                />
                <button
                  onClick={handleRedeemGiftCode}
                  disabled={giftVerifying}
                  className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white transition"
                >
                  <span key={giftVerifying ? 'verifying' : 'verify'}>
                    {giftVerifying ? '...' : t.giftActivate}
                  </span>
                </button>
              </div>
              {giftError && <p className="text-[11px] text-rose-400">{giftError}</p>}
            </div>
          </div>
        </div>
      )}

      {/* LEGAL & PRIVACY MODAL */}
      {legalModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-5 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{t.privacyBtn}</h3>
              <button
                onClick={() => setLegalModalOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-zinc-300 space-y-2.5 leading-relaxed">
              <p>
                <strong>1. Sıfır Sunucu Kaydı:</strong> Analiz için yapıştırdığınız mesajlar hiçbir veritabanına kaydedilmez. İstek yalnızca geçici bellek (RAM) üzerinde işlenir ve yanıt üretildiği an silinir.
              </p>
              <p>
                <strong>2. Cihaz İçi 14 Günlük Hafıza:</strong> Kaydettiğiniz kişi özetleri yalnızca kendi cihazınızın yerel depolama alanında tutulur ve 14 gün sonunda otomatik olarak silinir.
              </p>
              <p>
                <strong>3. Reklamlar (Google AdMob):</strong> Ücretsiz kullanım hakkını artırmak için sunulan ödüllü reklamlar Google AdMob altyapısı üzerinden sağlanır.
              </p>
              <p>
                <strong>4. Abonelikler (Google Play &amp; RevenueCat):</strong> Dobra Plus/Pro abonelikleri ve paketler yalnızca Google Play Billing üzerinden işlenir. Kart bilgileriniz Dobra tarafından saklanmaz; abonelik doğrulama ve geri yükleme için RevenueCat altyapısı kullanılır.
              </p>
              <p>
                <strong>5. İptal ve İade:</strong> Abonelikler dönem bitiminden en az 24 saat önce iptal edilmediği sürece yenilenir. İstediğiniz zaman <em>Google Play Store &gt; Ödemeler ve abonelikler</em> menüsünden iptal edebilirsiniz.
              </p>
              <p>
                <strong>6. Yasal Sorumluluk Reddi:</strong> Dobra (Kage) yapay zeka tabanlı bir iletişim içgörü aracıdır; profesyonel psikolojik, tıbbi veya hukuki tavsiye yerine geçmez.
              </p>
              <p className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">kageappsupport@gmail.com</span>
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-rose-400 hover:underline font-medium"
                >
                  Tam Sayfa →
                </a>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}