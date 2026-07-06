"use client";

import { motion } from "framer-motion";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudRain,
  Cpu,
  Database,
  FileImage,
  Gauge,
  IndianRupee,
  Leaf,
  MapPinned,
  Mic2,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Route,
  ShieldCheck,
  Sparkles,
  Sprout,
  Target,
  TrendingUp,
  Upload,
  Volume2,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEffect, useMemo, useRef, useState } from "react";

import { Providers } from "@/components/providers";
import { FarmMap } from "@/components/farm-map";
import { fetchApi, uploadDiseaseImage } from "@/lib/api";

type Point = { date: string; value: number };
type Dashboard = {
  farmer: { name: string; village: string; crop: string; acreage: number };
  kpis: Record<string, number>;
  recommendation: string;
  best_market: { market: string; today: number; next_week: number; distance_km: number };
  charts: Analytics;
  notifications: { type: string; severity: string; message: string }[];
};

type Analytics = {
  crop_health: Point[];
  profit: Point[];
  rain: Point[];
  price: Point[];
  yield: Point[];
  disease_frequency: { name: string; value: number }[];
};

type NavId = "overview" | "scan" | "pipeline" | "markets" | "map";
type GuideState = "idle" | "running" | "blocked";

const fallbackAnalytics: Analytics = {
  crop_health: [
    { date: "D-6", value: 78 },
    { date: "D-5", value: 81 },
    { date: "D-4", value: 83 },
    { date: "D-3", value: 82 },
    { date: "D-2", value: 86 },
    { date: "D-1", value: 88 },
    { date: "Now", value: 86 },
  ],
  profit: [
    { date: "Mon", value: 36600 },
    { date: "Tue", value: 38200 },
    { date: "Wed", value: 40100 },
    { date: "Thu", value: 42800 },
    { date: "Fri", value: 45400 },
    { date: "Sat", value: 48200 },
  ],
  rain: [
    { date: "Today", value: 38 },
    { date: "Tue", value: 72 },
    { date: "Wed", value: 44 },
    { date: "Thu", value: 22 },
  ],
  price: [
    { date: "Today", value: 2360 },
    { date: "Tomorrow", value: 2440 },
    { date: "Week", value: 2590 },
  ],
  yield: [
    { date: "Base", value: 29 },
    { date: "Now", value: 33 },
    { date: "Plan", value: 36 },
  ],
  disease_frequency: [
    { name: "Leaf blight", value: 34 },
    { name: "Powdery mildew", value: 22 },
    { name: "Rust", value: 18 },
  ],
};

const fallbackDashboard: Dashboard = {
  farmer: { name: "Asha Verma", village: "Karnal, Haryana", crop: "Tomato", acreage: 4.8 },
  kpis: {
    crop_health_score: 86,
    disease_risk: 28,
    expected_rain: 72,
    market_price: 2360,
    profit_prediction: 48200,
  },
  recommendation:
    "Delay spraying until after tomorrow's rain window, hold tomatoes for 2-3 days, and inspect the north plot for fungal risk.",
  best_market: { market: "Karnal Mandi", today: 2360, next_week: 2590, distance_km: 12.4 },
  charts: fallbackAnalytics,
  notifications: [
    { type: "Disease Alert", severity: "medium", message: "Humidity is pushing leaf blight risk upward." },
    { type: "Price Increase", severity: "positive", message: "Tomato prices are forecast to rise this week." },
    { type: "Rain Window", severity: "high", message: "Heavy rain can wash off pesticide tomorrow." },
  ],
};

const fallbackMap = {
  center: [29.6857, 76.9905],
  fields: [
    { name: "North Tomato Plot", lat: 29.69, lng: 76.99, health: 86 },
    { name: "Canal Wheat Plot", lat: 29.672, lng: 76.974, health: 79 },
  ],
  markets: [{ name: "Karnal Mandi", lat: 29.694, lng: 76.984, price: 2360 }],
  alerts: [{ name: "Humidity Disease Cluster", lat: 29.704, lng: 77.008, risk: 67 }],
};

const navigationItems: { id: NavId; label: string; icon: any }[] = [
  { id: "overview", label: "Overview", icon: Gauge },
  { id: "scan", label: "Scan", icon: FileImage },
  { id: "pipeline", label: "Pipeline", icon: Database },
  { id: "markets", label: "Markets", icon: TrendingUp },
  { id: "map", label: "Map", icon: MapPinned },
];

const pipeline = [
  { title: "Ingest", text: "Cloud Storage receives sensor, market, image, and weather feeds.", icon: Cloud },
  { title: "Clean", text: "BigQuery normalizes farm, mandi, disease, and forecast tables.", icon: Database },
  { title: "Accelerate", text: "NVIDIA RAPIDS cuDF or Spark RAPIDS processes large row batches.", icon: Cpu },
  { title: "Decide", text: "Gemini agent explains the best next action for the farmer.", icon: Bot },
];

const explainability = [
  { factor: "Rain probability", impact: "Spray delay", weight: 35 },
  { factor: "Humidity trend", impact: "Disease risk", weight: 28 },
  { factor: "Mandi spread", impact: "Hold crop", weight: 24 },
  { factor: "Plot health", impact: "Inspect north plot", weight: 13 },
];

function Shell() {
  const [activeNav, setActiveNav] = useState<NavId>("overview");
  const [voiceState, setVoiceState] = useState<"idle" | "speaking">("idle");
  const [guideState, setGuideState] = useState<GuideState>("idle");
  const [guideIndex, setGuideIndex] = useState(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const guideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoGuideAttemptedRef = useRef(false);

  const dashboardQuery = useQuery({ queryKey: ["dashboard"], queryFn: () => fetchApi<Dashboard>("/dashboard") });
  const weatherQuery = useQuery({ queryKey: ["weather"], queryFn: () => fetchApi<any>("/weather") });
  const marketQuery = useQuery({ queryKey: ["market"], queryFn: () => fetchApi<any>("/market") });
  const mapQuery = useQuery({ queryKey: ["map"], queryFn: () => fetchApi<any>("/map") });
  const benchmarkQuery = useQuery({ queryKey: ["benchmark"], queryFn: () => fetchApi<any>("/benchmark?rows=250000") });
  const disease = useMutation({ mutationFn: uploadDiseaseImage });

  const dashboard = dashboardQuery.data ?? fallbackDashboard;
  const charts = dashboard.charts ?? fallbackAnalytics;
  const benchmark = benchmarkQuery.data ?? {
    rows: 250000,
    pandas_seconds: 0.92,
    cudf_seconds: 0.12,
    speedup: 7.7,
    memory_mb: 9.5,
    gpu_available: false,
  };
  const weather = weatherQuery.data?.current ?? { temperature: 27.8, humidity: 76, rain_probability: 72, wind_kph: 12 };
  const prices = marketQuery.data?.prices ?? [
    { crop: "Tomato", market: "Karnal Mandi", today: 2360, next_week: 2590 },
    { crop: "Tomato", market: "Panipat Mandi", today: 2290, next_week: 2460 },
    { crop: "Onion", market: "Sonipat APMC", today: 1810, next_week: 1955 },
  ];
  const map = mapQuery.data ?? fallbackMap;

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      const naturalVoice =
        available.find((voice) => /aria|jenny|guy|neural|natural|google us english/i.test(voice.name)) ??
        available.find((voice) => voice.lang.toLowerCase().startsWith("en-in")) ??
        available.find((voice) => voice.lang.toLowerCase().startsWith("en-us")) ??
        available[0];
      if (naturalVoice && !selectedVoiceURI) setSelectedVoiceURI(naturalVoice.voiceURI);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectedVoiceURI]);

  const botScript = useMemo(
    () =>
      `Hi, I am AgriPulse. Here is the field recommendation for ${dashboard.farmer.name}. ${dashboard.recommendation} ` +
      `I am using weather risk, humidity, mandi price spread, disease likelihood, and plot health. ` +
      `The accelerated pipeline is about ${benchmark.speedup} times faster on ${benchmark.rows.toLocaleString()} rows, so the farmer gets the recommendation while it is still actionable.`,
    [benchmark.rows, benchmark.speedup, dashboard.farmer.name, dashboard.recommendation],
  );

  const guideSteps = useMemo(
    () => [
      {
        id: "overview" as NavId,
        title: "Overview",
        script:
          `Welcome to AgriPulse AI. This is the farm command center for ${dashboard.farmer.name}, a tomato farmer in ${dashboard.farmer.village}. ` +
          `The real-world problem is simple but painful: a farmer has to decide when to spray, irrigate, harvest, and sell, while weather, disease risk, crop health, and market prices keep changing. ` +
          `The top decision card gives the immediate answer first. Today, crop health is strong, but humidity is raising fungal risk. The system recommends delaying pesticide spraying until the rain window passes, holding tomatoes for two to three days, and inspecting the north plot. ` +
          `Notice the KPI row below. It turns raw farm signals into operational numbers: crop health, disease risk, rain window, best market price, and profit forecast. This keeps the user focused on action, not spreadsheets.`,
      },
      {
        id: "scan" as NavId,
        title: "Disease scan and explainable AI",
        script:
          `Now we move to the crop scan area. A farmer or field officer can upload a leaf image here. The model returns a disease name, confidence score, and a treatment recommendation. ` +
          `Beside it, the explainable AI panel shows why the recommendation was made. Rain probability has the largest influence because spraying before rain can waste pesticide. Humidity trend increases fungal disease risk. Mandi price spread supports holding the crop, and plot health decides whether the system asks for inspection or immediate treatment. ` +
          `This explainability is important for trust. The farmer can see not only what AgriPulse recommends, but also which data pushed the decision.`,
      },
      {
        id: "pipeline" as NavId,
        title: "Data pipeline",
        script:
          `Next is the data pipeline. The system starts by ingesting weather feeds, IoT sensor readings, crop images, disease history, and mandi prices into Cloud Storage. ` +
          `Then BigQuery cleans and joins the farm, market, disease, and forecast tables so every recommendation uses consistent data. ` +
          `For large scale analysis, NVIDIA RAPIDS cuDF or Spark RAPIDS accelerates dataframe and aggregation workloads. This matters because alerts are only useful if they arrive before the farmer acts. ` +
          `Finally, a Gemini-style agent converts model outputs into a clear farm advisory. This is the application layer that explains the result in simple language.`,
      },
      {
        id: "markets" as NavId,
        title: "Markets and acceleration evidence",
        script:
          `Now we are in the market ranking section. AgriPulse compares nearby mandis and ranks where the farmer should sell. It looks at today's price, next week's expected price, and operational context such as distance and weather timing. ` +
          `The acceleration chart proves why GPU acceleration improves the experience. On this run, the benchmark processes ${benchmark.rows.toLocaleString()} rows and shows about ${benchmark.speedup} times faster analysis with the accelerated path. ` +
          `That lower time-to-insight means the platform can refresh recommendations quickly when prices or rain forecasts change. The alert panel beside it converts those changes into operational messages, such as disease alert, rain window, or price increase.`,
      },
      {
        id: "map" as NavId,
        title: "Field map and closing recommendation",
        script:
          `Finally, the field map shows where the decision applies. Field points show crop health, market points show selling options, and alert points show localized risk. ` +
          `The trend chart beside the map helps the advisor see whether crop health is improving or falling. ` +
          `So the complete AgriPulse workflow is: ingest raw data, clean and analyze it, accelerate the heavy processing, model the risk, explain the reason, and output a practical recommendation. ` +
          `For this farm, the recommended action is to wait through the rain window before spraying, inspect the north plot for fungal risk, and hold tomatoes briefly because market prices are expected to improve. This is the core value: faster, clearer, data-backed farm decisions.`,
      },
    ],
    [benchmark.rows, benchmark.speedup, dashboard.farmer.name, dashboard.farmer.village],
  );

  const selectedVoice = voices.find((voice) => voice.voiceURI === selectedVoiceURI);
  const isRefreshing =
    dashboardQuery.isFetching || weatherQuery.isFetching || marketQuery.isFetching || mapQuery.isFetching || benchmarkQuery.isFetching;

  const kpis = [
    { label: "Crop health", value: `${dashboard.kpis.crop_health_score}%`, icon: Leaf, tone: "text-emerald-700" },
    { label: "Disease risk", value: `${dashboard.kpis.disease_risk}%`, icon: ShieldCheck, tone: "text-rose-600" },
    { label: "Rain window", value: `${dashboard.kpis.expected_rain}%`, icon: CloudRain, tone: "text-sky-700" },
    { label: "Best price", value: `Rs ${dashboard.kpis.market_price}`, icon: IndianRupee, tone: "text-amber-700" },
    { label: "Profit forecast", value: `Rs ${dashboard.kpis.profit_prediction}`, icon: BarChart3, tone: "text-indigo-700" },
  ];

  function scrollToSection(id: NavId) {
    setActiveNav(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearGuideTimer() {
    if (guideTimerRef.current) {
      clearTimeout(guideTimerRef.current);
      guideTimerRef.current = null;
    }
  }

  function refreshAll() {
    dashboardQuery.refetch();
    weatherQuery.refetch();
    marketQuery.refetch();
    mapQuery.refetch();
    benchmarkQuery.refetch();
  }

  function speak() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (voiceState === "speaking") {
      window.speechSynthesis.cancel();
      setVoiceState("idle");
      setGuideState("idle");
      clearGuideTimer();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(botScript);
    utterance.voice = selectedVoice ?? null;
    utterance.rate = 0.88;
    utterance.pitch = 0.98;
    utterance.volume = 1;
    utterance.onend = () => setVoiceState("idle");
    utterance.onerror = () => setVoiceState("idle");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setVoiceState("speaking");
  }

  function stopGuide() {
    clearGuideTimer();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setVoiceState("idle");
    setGuideState("idle");
    setGuideIndex(0);
  }

  function speakGuideStep(index: number, auto = false) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const step = guideSteps[index];
    if (!step) {
      setGuideState("idle");
      setVoiceState("idle");
      setGuideIndex(0);
      return;
    }

    setGuideIndex(index);
    setActiveNav(step.id);
    document.getElementById(step.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    clearGuideTimer();

    guideTimerRef.current = setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(`Part ${index + 1} of ${guideSteps.length}. ${step.title}. ${step.script}`);
      utterance.voice = selectedVoice ?? null;
      utterance.rate = 0.82;
      utterance.pitch = 0.98;
      utterance.volume = 1;
      utterance.onend = () => {
        guideTimerRef.current = setTimeout(() => speakGuideStep(index + 1, auto), 900);
      };
      utterance.onerror = () => {
        setVoiceState("idle");
        setGuideState(auto ? "blocked" : "idle");
      };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setVoiceState("speaking");
      setGuideState("running");
    }, 850);
  }

  function startGuide(auto = false) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setGuideState("running");
    speakGuideStep(0, auto);
  }

  useEffect(() => {
    if (autoGuideAttemptedRef.current || !selectedVoiceURI) return;
    autoGuideAttemptedRef.current = true;
    const timer = setTimeout(() => startGuide(true), 1400);
    return () => clearTimeout(timer);
  }, [selectedVoiceURI]);

  useEffect(() => {
    return () => {
      clearGuideTimer();
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#f5f7f1] text-slate-950">
      <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <button onClick={() => scrollToSection("overview")} className="brand-button" title="Go to overview">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-slate-950 text-white">
              <Sprout size={22} />
            </span>
            <span>
              <span className="block text-left text-sm font-black uppercase tracking-[0.22em] text-emerald-800">AgriPulse AI</span>
              <span className="block text-left text-xs font-semibold text-slate-500">Farm command center</span>
            </span>
          </button>

          <div className="nav-toggle" aria-label="Page sections">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className={activeNav === item.id ? "nav-pill nav-pill-active" : "nav-pill"}
                title={`Go to ${item.label}`}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={() => startGuide(false)} className="secondary-button" title="Start guided voice tour">
              <Play size={17} />
              Auto guide
            </button>
            <button onClick={refreshAll} className="secondary-button" title="Refresh live data">
              <RefreshCw className={isRefreshing ? "animate-spin" : ""} size={17} />
              Refresh
            </button>
            <button onClick={speak} className="primary-button" title="Speak AI recommendation">
              {voiceState === "speaking" ? <Pause size={17} /> : <Volume2 size={17} />}
              Speak
            </button>
          </div>
        </div>
      </nav>

      <div className="guide-status">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Auto voice guide</p>
          <p className="text-sm font-semibold text-slate-700">
            {guideState === "running"
              ? `Speaking part ${guideIndex + 1} of ${guideSteps.length}: ${guideSteps[guideIndex]?.title}`
              : guideState === "blocked"
                ? "Browser blocked autoplay. Click Start auto guide to begin."
                : "Ready for a guided walkthrough of every section."}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => startGuide(false)} className="primary-button">
            <Play size={16} />
            Start auto guide
          </button>
          <button onClick={stopGuide} className="secondary-button">
            <Pause size={16} />
            Stop
          </button>
        </div>
      </div>

      <section id="overview" className="hero-band scroll-mt-24">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8">
          <div className="flex min-h-[430px] flex-col justify-between">
            <div className="inline-flex w-fit items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-bold text-slate-700 shadow-soft">
              <Target size={16} className="text-emerald-700" />
              Built for farmers, cooperatives, and agri-advisors
            </div>

            <div className="py-8">
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl text-4xl font-black leading-[1.05] tracking-normal text-slate-950 sm:text-5xl lg:text-6xl"
              >
                Decide when to spray, irrigate, harvest, and sell.
              </motion.h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-700">
                AgriPulse AI turns weather, disease, market, and plot telemetry into a ranked recommendation with
                explainable reasons and accelerated data processing.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Pill icon={Database} text="BigQuery" />
                <Pill icon={Cloud} text="Cloud Storage" />
                <Pill icon={Cpu} text="NVIDIA RAPIDS cuDF" />
                <Pill icon={Bot} text="Gemini Agent" />
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <button onClick={() => scrollToSection("scan")} className="primary-button">
                  <FileImage size={18} />
                  Run crop scan
                </button>
                <button onClick={() => scrollToSection("markets")} className="secondary-button">
                  <TrendingUp size={18} />
                  Compare markets
                </button>
                <button onClick={() => scrollToSection("map")} className="secondary-button">
                  <Navigation size={18} />
                  Open field map
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <HeroStat label="Time-to-insight" value={`${benchmark.speedup}x faster`} />
              <HeroStat label="Rows analyzed" value={benchmark.rows.toLocaleString()} />
              <HeroStat label="Decision output" value="Alert + plan" />
            </div>
          </div>

          <DecisionCard
            dashboard={dashboard}
            weather={weather}
            speak={speak}
            voiceState={voiceState}
            voices={voices}
            selectedVoiceURI={selectedVoiceURI}
            setSelectedVoiceURI={setSelectedVoiceURI}
            scrollToSection={scrollToSection}
            startGuide={startGuide}
            stopGuide={stopGuide}
            guideState={guideState}
            guideIndex={guideIndex}
            guideTotal={guideSteps.length}
          />
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        {kpis.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            className="metric-card"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-600">{item.label}</p>
              <item.icon className={item.tone} size={20} />
            </div>
            <p className="mt-3 text-3xl font-black">{item.value}</p>
          </motion.div>
        ))}
      </section>

      <section id="scan" className="mx-auto grid max-w-7xl scroll-mt-24 gap-4 px-4 pb-5 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-8">
        <Panel title="Interactive Disease Scan" icon={Upload}>
          <label className="scan-zone">
            <Upload className="text-emerald-700" size={30} />
            <span className="mt-3 text-lg font-black">Drop or upload a crop image</span>
            <span className="mt-1 text-sm text-slate-600">Returns diagnosis, confidence, and treatment action.</span>
            <input
              ref={uploadInputRef}
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) disease.mutate(file);
              }}
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => uploadInputRef.current?.click()} className="primary-button">
              <Upload size={17} />
              Upload image
            </button>
            <button onClick={() => scrollToSection("pipeline")} className="secondary-button">
              <Route size={17} />
              View pipeline
            </button>
          </div>
          <div className="mt-4 rounded-lg bg-slate-950 p-4 text-white">
            <p className="text-sm font-semibold text-emerald-300">
              {disease.data?.disease_name ?? (disease.isPending ? "Analyzing image..." : "Explainable image model ready")}
            </p>
            <p className="mt-2 text-2xl font-black">
              {disease.data ? `${Math.round(disease.data.confidence * 100)}% confidence` : "Awaiting image"}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {disease.data?.recommendation ??
                "The model compares leaf texture, color lesions, and moisture context before recommending treatment."}
            </p>
          </div>
        </Panel>

        <Panel title="Explainable AI Decision" icon={Sparkles}>
          <div className="grid gap-4 lg:grid-cols-[1fr_0.85fr]">
            <div className="h-[310px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.profit}>
                  <defs>
                    <linearGradient id="profit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.22} />
                  <XAxis dataKey="date" />
                  <YAxis hide />
                  <Tooltip />
                  <Area type="monotone" dataKey="value" stroke="#0f766e" fill="url(#profit)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {explainability.map((item) => (
                <div key={item.factor} className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold">{item.factor}</p>
                    <p className="text-sm font-semibold text-slate-500">{item.weight}%</p>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${item.weight * 2.1}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.impact}</p>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </section>

      <section id="pipeline" className="mx-auto scroll-mt-24 px-4 pb-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeader
            eyebrow="Data workflow"
            title="A complete pipeline from raw farm signals to operational decisions"
            action={
              <button onClick={() => scrollToSection("markets")} className="secondary-button">
                Markets
                <ChevronRight size={17} />
              </button>
            }
          />
          <div className="grid gap-4 lg:grid-cols-4">
            {pipeline.map((step, index) => (
              <div key={step.title} className="pipeline-card">
                <div className="flex items-center justify-between">
                  <step.icon size={24} className="text-emerald-700" />
                  <span className="rounded-full bg-slate-950 px-2 py-1 text-xs font-bold text-white">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-xl font-black">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="markets" className="mx-auto grid max-w-7xl scroll-mt-24 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-3 lg:px-8">
        <Panel title="Market Ranking" icon={IndianRupee}>
          <div className="space-y-3">
            {prices.slice(0, 5).map((item: any) => (
              <div key={`${item.crop}-${item.market}`} className="list-row">
                <div>
                  <p className="font-bold">{item.crop}</p>
                  <p className="text-sm text-slate-600">{item.market}</p>
                </div>
                <div className="text-right">
                  <p className="font-black">Rs {item.today}</p>
                  <p className="text-sm font-semibold text-emerald-700">Week Rs {item.next_week}</p>
                </div>
              </div>
            ))}
          </div>
          <button onClick={refreshAll} className="mt-4 w-full justify-center secondary-button">
            <RefreshCw className={isRefreshing ? "animate-spin" : ""} size={17} />
            Refresh ranking
          </button>
        </Panel>

        <Panel title="Acceleration Evidence" icon={Zap}>
          <div className="h-[235px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: "Pandas", seconds: benchmark.pandas_seconds },
                  { name: "cuDF", seconds: benchmark.cudf_seconds },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.22} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="seconds" fill="#2563eb" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-sm leading-6 text-slate-600">
            Lower processing time means alerts and recommendations arrive sooner during market or weather changes.
          </p>
        </Panel>

        <Panel title="Operational Alerts" icon={AlertTriangle}>
          <div className="space-y-3">
            {dashboard.notifications.map((item) => (
              <div key={item.type} className="list-row items-start">
                <CheckCircle2 className="mt-1 text-emerald-700" size={18} />
                <div>
                  <p className="font-bold">{item.type}</p>
                  <p className="text-sm leading-6 text-slate-600">{item.message}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section id="map" className="mx-auto grid max-w-7xl scroll-mt-24 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <Panel title="Live Field Map" icon={MapPinned}>
          <div className="h-[350px] overflow-hidden rounded-lg">{map && <FarmMap data={map} />}</div>
        </Panel>

        <Panel title="Health and Rain Trend" icon={Gauge}>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.crop_health}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.22} />
                <XAxis dataKey="date" />
                <YAxis domain={[60, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#dc2626" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </section>
    </main>
  );
}

function DecisionCard({
  dashboard,
  weather,
  speak,
  voiceState,
  voices,
  selectedVoiceURI,
  setSelectedVoiceURI,
  scrollToSection,
  startGuide,
  stopGuide,
  guideState,
  guideIndex,
  guideTotal,
}: {
  dashboard: Dashboard;
  weather: any;
  speak: () => void;
  voiceState: "idle" | "speaking";
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  setSelectedVoiceURI: (voiceURI: string) => void;
  scrollToSection: (id: NavId) => void;
  startGuide: (auto?: boolean) => void;
  stopGuide: () => void;
  guideState: GuideState;
  guideIndex: number;
  guideTotal: number;
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border border-white/70 bg-white/95 p-4 shadow-soft backdrop-blur-xl"
    >
      <div className="rounded-lg bg-slate-950 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-emerald-300">Today&apos;s farm decision</p>
            <h2 className="mt-2 text-3xl font-black">{dashboard.farmer.crop} action plan</h2>
          </div>
          <button onClick={speak} className="icon-button" title="Speak decision">
            {voiceState === "speaking" ? <Pause size={20} /> : <Play size={20} />}
          </button>
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-300">{dashboard.recommendation}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Mini label="Best mandi" value={dashboard.best_market.market} />
          <Mini label="Price" value={`Rs ${dashboard.best_market.today}/qtl`} />
          <Mini label="Rain" value={`${weather.rain_probability}%`} />
          <Mini label="Humidity" value={`${weather.humidity}%`} />
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-2">
          <Mic2 size={19} className="text-emerald-700" />
          <p className="font-black">Human-like speakbot</p>
        </div>
        <select
          value={selectedVoiceURI}
          onChange={(event) => setSelectedVoiceURI(event.target.value)}
          className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
          title="Choose speakbot voice"
        >
          {voices.length === 0 ? (
            <option>Browser default voice</option>
          ) : (
            voices
              .filter((voice) => voice.lang.toLowerCase().startsWith("en"))
              .map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))
          )}
        </select>
        <button onClick={speak} className="mt-3 w-full justify-center primary-button">
          {voiceState === "speaking" ? <Pause size={17} /> : <Volume2 size={17} />}
          {voiceState === "speaking" ? "Stop speaking" : "Speak recommendation"}
        </button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button onClick={() => startGuide(false)} className="justify-center secondary-button">
            <Play size={16} />
            3 min auto guide
          </button>
          <button onClick={stopGuide} className="justify-center secondary-button">
            <Pause size={16} />
            Stop guide
          </button>
        </div>
        <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-600">
          {guideState === "running"
            ? `Guiding part ${guideIndex + 1} of ${guideTotal}.`
            : guideState === "blocked"
              ? "Autoplay blocked. Click the guide button once."
              : "Auto guide scrolls and explains each section."}
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button onClick={() => scrollToSection("scan")} className="action-tile bg-emerald-700 text-white">
          <FileImage size={20} />
          <span>Scan crop</span>
        </button>
        <button onClick={() => scrollToSection("markets")} className="action-tile bg-amber-400 text-slate-950">
          <Route size={20} />
          <span>Choose mandi</span>
        </button>
      </div>
    </motion.aside>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <section className="panel">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={19} className="text-emerald-700" />
        <h2 className="text-lg font-black">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function SectionHeader({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-700">{eyebrow}</p>
        <h2 className="mt-1 max-w-3xl text-2xl font-black text-slate-950 sm:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function Pill({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-bold shadow-sm">
      <Icon size={16} />
      {text}
    </span>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/90 p-4 shadow-soft">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-black">{value}</p>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/10 p-3">
      <p className="text-xs uppercase text-slate-400">{label}</p>
      <p className="mt-1 font-black">{value}</p>
    </div>
  );
}

export default function Home() {
  return (
    <Providers>
      <Shell />
    </Providers>
  );
}
