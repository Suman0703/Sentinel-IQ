import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
// FIX: Added CheckCircle and LineChart to the import list!
import { 
    Terminal, ShieldCheck, Activity, BrainCircuit, Globe, Lock, 
    ArrowRight, ChevronRight, BarChart3, Database, Eye, Cpu, ShieldAlert, 
    Clock, LineChart, CheckCircle
} from 'lucide-react';
import { 
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
    BarChart, Bar, PieChart, Pie, Cell, CartesianGrid
} from 'recharts';

// --- Realistic Mock Data for the Dashboard Preview ---
const riskData = [
    { time: '08:00', risk: 10, baseline: 15 }, { time: '09:00', risk: 12, baseline: 15 },
    { time: '10:00', risk: 45, baseline: 15 }, { time: '11:00', risk: 85, baseline: 15 },
    { time: '12:00', risk: 95, baseline: 15 }, { time: '13:00', risk: 20, baseline: 15 },
    { time: '14:00', risk: 15, baseline: 15 },
];

const anomalyData = [
    { name: 'Data Exfil', value: 45 }, { name: 'Geo-Block', value: 25 },
    { name: 'After Hours', value: 20 }, { name: 'Privilege Abuse', value: 10 }
];

const PIE_COLORS = ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981'];

const trustData = [
    { department: 'Retail Banking', score: 98 }, { department: 'Wealth Mgt', score: 85 },
    { department: 'Loan Processing', score: 92 }, { department: 'IT Admins', score: 76 }
];

// --- Framer Motion Animation Variants ---
const fadeUp = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" } }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-black text-gray-200 font-sans overflow-x-hidden selection:bg-emerald-500/30 selection:text-emerald-200">
            
            {/* --- Ambient Background: Inline SVG Grid & Glows --- */}
            <div className="fixed inset-0 z-0 pointer-events-none opacity-20" 
                 style={{ backgroundImage: 'linear-gradient(to right, #333 1px, transparent 1px), linear-gradient(to bottom, #333 1px, transparent 1px)', backgroundSize: '40px 40px', maskImage: 'radial-gradient(circle at center, black, transparent 80%)', WebkitMaskImage: 'radial-gradient(circle at center, black, transparent 80%)' }}>
            </div>
            <div className="fixed top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
            <div className="fixed bottom-[-10%] right-[-10%] w-[50vw] h-[500px] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

            {/* ==================== SECURE NAVIGATION BAR ==================== */}
            <nav className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-xl border-b border-white/5">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    
                    {/* Brand */}
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        <div className="h-8 w-8 bg-gradient-to-br from-emerald-500 to-blue-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.4)]">
                            <Terminal className="h-5 w-5 text-white" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-white">SentinelIQ</span>
                    </div>
                    
                    {/* Desktop Links */}
                    <div className="hidden lg:flex items-center gap-10 text-sm font-mono text-gray-400">
                        <a href="#about" className="hover:text-white transition-colors">About</a>
                        <a href="#dashboard" className="hover:text-white transition-colors">Intelligence</a>
                        <a href="#features" className="hover:text-white transition-colors">Features</a>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-4">
                        <Link to="/customer" className="hidden sm:flex text-xs font-mono text-gray-400 hover:text-white transition-colors">
                            Client Portal
                        </Link>
                        <Link to="/login" className="bg-white text-black hover:bg-gray-200 px-5 py-2.5 rounded-lg text-sm font-bold font-mono transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_25px_rgba(255,255,255,0.3)] hover:-translate-y-0.5">
                            <Lock className="h-4 w-4" /> Employee Gateway
                        </Link>
                    </div>
                </div>
            </nav>

            {/* ==================== PREMIUM HERO SECTION ==================== */}
            <section className="relative z-10 pt-40 pb-20 px-6 flex flex-col items-center justify-center min-h-[90vh]">
                <div className="max-w-5xl mx-auto text-center w-full">
                    <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="space-y-8">
                        
                        <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400 mx-auto shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            ENTERPRISE ZERO-TRUST ENGINE ACTIVE
                        </motion.div>
                        
                        <motion.h1 variants={fadeUp} className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tighter text-white leading-[1.1]">
                            Neutralize Insider Threats <br className="hidden md:block" />
                            Before They <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500">Execute.</span>
                        </motion.h1>
                        
                        <motion.p variants={fadeUp} className="max-w-2xl mx-auto text-gray-400 text-lg md:text-xl leading-relaxed">
                            SentinelIQ utilizes continuous AI behavioral analysis to profile employees, detect anomalous data access, and autonomously lock down compromised identities in real-time.
                        </motion.p>
                        
                        <motion.div variants={fadeUp} className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-lg mx-auto">
                            <Link to="/login" className="w-full sm:w-1/2 bg-white text-black font-bold px-6 py-4 rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-gray-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.15)] hover:-translate-y-0.5">
                                Initialize Gateway <ArrowRight className="h-4 w-4" />
                            </Link>
                            <a href="#features" className="w-full sm:w-1/2 bg-transparent border border-white/20 text-white font-semibold px-6 py-4 rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-white/5 transition-all">
                                Explore Architecture <ChevronRight className="h-4 w-4" />
                            </a>
                        </motion.div>
                        
                    </motion.div>
                </div>

                {/* Decorative UI element representing data flow */}
                <motion.div 
                    initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 1 }}
                    className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 opacity-50"
                >
                    <div className="w-[1px] h-16 bg-gradient-to-b from-transparent via-emerald-500 to-transparent"></div>
                    <span className="font-mono text-[10px] tracking-widest text-emerald-500 uppercase rotate-90 origin-left translate-y-6">Live Telemetry</span>
                </motion.div>
            </section>

            {/* ==================== ABOUT SECTION ==================== */}
            <section id="about" className="relative z-10 py-24 px-6 border-t border-white/5 bg-black/40 backdrop-blur-sm">
                <div className="max-w-7xl mx-auto">
                    <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer} className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div variants={fadeUp} className="space-y-6">
                            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">The Perimeter is Dead. <br />The Threat is Inside.</h2>
                            <p className="text-gray-400 leading-relaxed text-base">
                                Traditional cybersecurity focuses on building walls to keep attackers out. But what happens when the attacker already has a key? Whether it's a malicious employee, a compromised contractor credential, or accidental negligence, insider threats cause catastrophic data breaches.
                            </p>
                            <p className="text-gray-400 leading-relaxed text-base">
                                SentinelIQ shifts the paradigm from perimeter defense to continuous identity and behavior verification. We analyze every query, click, and download to build dynamic risk profiles—stopping exfiltration exactly when it starts.
                            </p>
                            <ul className="space-y-4 pt-4">
                                {['Machine Learning Behavioral Profiling', 'Real-Time WebSockets Architecture', 'Automated Zero-Trust Lockouts'].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm font-mono text-gray-300">
                                        <CheckCircle className="h-4 w-4 text-emerald-500" /> {item}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                        <motion.div variants={fadeUp} className="relative">
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 to-blue-500/20 rounded-3xl blur-2xl"></div>
                            <div className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 shadow-2xl">
                                <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                                    <div className="flex gap-2">
                                        <div className="h-3 w-3 rounded-full bg-rose-500"></div>
                                        <div className="h-3 w-3 rounded-full bg-amber-500"></div>
                                        <div className="h-3 w-3 rounded-full bg-emerald-500"></div>
                                    </div>
                                    <span className="text-[10px] font-mono text-gray-500">AI_ANALYSIS_TERMINAL</span>
                                </div>
                                <div className="space-y-4 font-mono text-xs">
                                    <p className="text-emerald-400">➜ Analyzing node: employee@bank.com</p>
                                    <p className="text-gray-400">➜ Baseline trust score: 100/100</p>
                                    <p className="text-amber-400">➜ WARN: Unrecognized VPN detected (IP: 194.55.201.88)</p>
                                    <p className="text-amber-400">➜ WARN: Attempting bulk KYC export out of hours.</p>
                                    <p className="text-rose-400 font-bold">➜ CRITICAL: Dynamic Risk Threshold Exceeded (95/100).</p>
                                    <p className="text-white bg-rose-600 inline-block px-2 py-1 rounded">➜ EXECUTING AUTONOMOUS WEBSOCKET LOCKOUT</p>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* ==================== DASHBOARD PREVIEW BENTO GRID ==================== */}
            <section id="dashboard" className="relative z-10 py-32 px-6 border-t border-white/5">
                <div className="max-w-7xl mx-auto w-full">
                    <div className="text-center mb-20">
                        <span className="text-emerald-500 font-mono text-sm tracking-widest uppercase mb-2 block">SOC Command Center</span>
                        <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-4">Continuous Intelligence</h2>
                        <p className="text-gray-400 text-base max-w-2xl mx-auto">Visualizing complex telemetry into actionable insights. Real-time monitoring across your entire enterprise infrastructure.</p>
                    </div>

                    <motion.div 
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                        className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full"
                    >
                        {/* Huge Area Chart Card (Explicit Height Fix) */}
                        <motion.div variants={fadeUp} className="lg:col-span-2 bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-rose-500/5 rounded-full blur-[120px] pointer-events-none transition-opacity duration-700 opacity-50 group-hover:opacity-100"></div>
                            
                            <div className="flex justify-between items-center mb-8 relative z-10">
                                <h3 className="text-base font-semibold text-white flex items-center gap-2"><LineChart className="h-5 w-5 text-rose-500" /> Enterprise Risk Trajectory</h3>
                                <span className="px-2 py-1 bg-rose-500/10 text-rose-400 text-[10px] font-mono rounded border border-rose-500/20">LIVE</span>
                            </div>
                            
                            {/* EXPLICIT HEIGHT APPLIED HERE TO PREVENT RECHARTS COLLAPSE */}
                            <div style={{ width: '100%', height: 320 }} className="relative z-10">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={riskData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" />
                                        <XAxis dataKey="time" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                                        <Area type="monotone" dataKey="baseline" stroke="#666" strokeDasharray="4 4" fillOpacity={0} name="Baseline" />
                                        <Area type="monotone" dataKey="risk" stroke="#f43f5e" strokeWidth={3} fill="url(#colorRisk)" name="Threat Score" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </motion.div>

                        {/* Top Anomalies Pie Chart (Explicit Height Fix) */}
                        <motion.div variants={fadeUp} className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col relative overflow-hidden">
                            <div className="absolute -bottom-20 -right-20 w-[300px] h-[300px] bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>
                            <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-1 relative z-10"><BrainCircuit className="h-5 w-5 text-emerald-400" /> Threat Vectors</h3>
                            <p className="text-xs text-gray-500 font-mono mb-6 relative z-10">AI-Categorized Anomalies</p>
                            
                            {/* EXPLICIT HEIGHT APPLIED HERE */}
                            <div style={{ width: '100%', height: 300 }} className="relative z-10">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={anomalyData} cx="50%" cy="50%" innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value" stroke="none">
                                            {anomalyData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </motion.div>

                        {/* Trust Score Bar Chart (Explicit Height Fix) */}
                        <motion.div variants={fadeUp} className="lg:col-span-2 bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-2xl">
                            <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-8"><BarChart3 className="h-5 w-5 text-blue-400" /> Departmental Trust Baselines</h3>
                            
                            {/* EXPLICIT HEIGHT APPLIED HERE */}
                            <div style={{ width: '100%', height: 250 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={trustData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" />
                                        <XAxis dataKey="department" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{ fill: '#1a1a1a' }} contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                                        <Bar dataKey="score" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Trust Index" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </motion.div>

                        {/* KPI Stat Cards */}
                        <motion.div variants={fadeUp} className="grid grid-rows-2 gap-6 h-full">
                            <div className="bg-gradient-to-br from-rose-950/40 to-[#0a0a0a] border border-rose-500/20 rounded-2xl p-8 flex flex-col justify-center relative overflow-hidden h-full shadow-lg">
                                <ShieldAlert className="absolute right-[-20px] bottom-[-20px] h-32 w-32 text-rose-500/10 pointer-events-none" />
                                <p className="text-xs font-mono text-rose-200 uppercase tracking-widest mb-2 relative z-10">Critical Breaches Prevented</p>
                                <p className="text-5xl font-black text-rose-400 relative z-10">1,204</p>
                            </div>
                            <div className="bg-gradient-to-br from-emerald-950/40 to-[#0a0a0a] border border-emerald-500/20 rounded-2xl p-8 flex flex-col justify-center relative overflow-hidden h-full shadow-lg">
                                <ShieldCheck className="absolute right-[-20px] bottom-[-20px] h-32 w-32 text-emerald-500/10 pointer-events-none" />
                                <p className="text-xs font-mono text-emerald-200 uppercase tracking-widest mb-2 relative z-10">System Uptime & Accuracy</p>
                                <p className="text-5xl font-black text-emerald-400 relative z-10">99.9%</p>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* ==================== CORE FEATURES GRID ==================== */}
            <section id="features" className="relative z-10 py-32 px-6 border-t border-white/5 bg-black">
                <div className="max-w-7xl mx-auto w-full">
                    <div className="text-center mb-20">
                        <span className="text-blue-500 font-mono text-sm tracking-widest uppercase mb-2 block">Core Capabilities</span>
                        <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-4">Enterprise Defense Features</h2>
                        <p className="text-gray-400 text-base max-w-2xl mx-auto">Comprehensive tools built to intercept malicious insiders, compromised credentials, and negligent data handling before they become breaches.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                        {[
                            { icon: Cpu, title: 'AI Behavioral Engine', desc: 'Analyzes user actions in time-based batches to detect anomalies, privilege abuse, and unauthorized data exfiltration.', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20 hover:border-emerald-500/60 shadow-emerald-500/5' },
                            { icon: Database, title: 'Immutable Audit Ledger', desc: 'Every login, query, and download is cryptographically recorded in a read-only ledger for absolute forensic compliance.', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20 hover:border-blue-500/60 shadow-blue-500/5' },
                            { icon: ShieldAlert, title: 'Autonomous Auto-Lockout', desc: 'When dynamic risk scores breach critical thresholds, the AI instantly severs WebSockets and suspends the compromised identity.', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20 hover:border-rose-500/60 shadow-rose-500/5' },
                            { icon: Globe, title: 'Geo-Fencing & IP Anomalies', desc: 'Strict location-based access controls instantly block cross-border login attempts from sanctioned or unknown regions.', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20 hover:border-cyan-500/60 shadow-cyan-500/5' },
                            { icon: Clock, title: 'Time-Based Restrictions', desc: 'Forces explicit justifications and legal acknowledgments if sensitive enterprise systems are accessed outside standard hours.', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20 hover:border-amber-500/60 shadow-amber-500/5' },
                            { icon: Eye, title: 'Customer Transparency', desc: 'A dedicated public portal allowing clients to securely verify exactly which bank employees accessed their private profiles.', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20 hover:border-indigo-500/60 shadow-indigo-500/5' },
                        ].map((feat, i) => (
                            <motion.div 
                                key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ delay: i * 0.1 }}
                                className={`bg-[#0a0a0a] border p-8 rounded-2xl transition-all duration-300 group shadow-lg hover:shadow-2xl hover:-translate-y-1 ${feat.border}`}
                            >
                                <div className={`h-14 w-14 rounded-xl flex items-center justify-center mb-6 transition-colors border border-transparent group-hover:border-current ${feat.bg} ${feat.color}`}>
                                    <feat.icon className="h-7 w-7" />
                                </div>
                                <h3 className="text-white font-bold text-xl mb-3">{feat.title}</h3>
                                <p className="text-gray-400 text-sm leading-relaxed">{feat.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ==================== FOOTER ==================== */}
            <footer id="contact" className="border-t border-white/10 bg-[#050505] pt-20 pb-10 px-6 relative z-10">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-16 w-full">
                    <div className="md:col-span-2">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="h-8 w-8 bg-gradient-to-br from-emerald-500 to-blue-500 rounded-lg flex items-center justify-center">
                                <Terminal className="h-4 w-4 text-white" />
                            </div>
                            <span className="text-xl font-bold tracking-tight text-white">SentinelIQ</span>
                        </div>
                        <p className="text-gray-500 text-sm max-w-sm leading-relaxed">
                            Pioneering the next generation of Zero-Trust architecture. We protect financial institutions from their most unpredictable vulnerability: internal human behavior.
                        </p>
                    </div>
                    
                    <div>
                        <h4 className="text-white font-semibold text-base mb-6">Platform Access</h4>
                        <ul className="space-y-3 text-gray-500 text-sm font-mono">
                            <li><Link to="/login" className="hover:text-white transition-colors">Employee Gateway</Link></li>
                            <li><Link to="/customer" className="hover:text-white transition-colors">Customer Portal</Link></li>
                            <li><a href="#features" className="hover:text-white transition-colors">Architecture Breakdown</a></li>
                            <li><a href="#dashboard" className="hover:text-white transition-colors">SOC Command Center</a></li>
                        </ul>
                    </div>
                    
                    <div>
                        <h4 className="text-white font-semibold text-base mb-6">Legal & Support</h4>
                        <ul className="space-y-3 text-gray-500 text-sm font-mono">
                            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                            <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                            <li><a href="#" className="hover:text-white transition-colors">Compliance Audits</a></li>
                            <li><a href="#" className="hover:text-white transition-colors">Contact Engineering</a></li>
                        </ul>
                    </div>
                </div>
                
                <div className="max-w-7xl mx-auto border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 w-full">
                    <p className="text-gray-600 text-xs font-mono uppercase tracking-widest">
                        &copy; {new Date().getFullYear()} SentinelIQ Enterprise. All Rights Reserved.
                    </p>
                    <div className="flex gap-4">
                        <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                        <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                        <div className="h-2 w-2 rounded-full bg-rose-500"></div>
                    </div>
                </div>
            </footer>

        </div>
    );
}