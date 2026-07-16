import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LogOut, Users, UserPlus, Trash2, ShieldCheck, AlertTriangle, CheckCircle, 
    X, Terminal, Activity, Clock, FileText, AlertOctagon, Download, Search, 
    Moon, ShieldBan, Cpu, Globe, Fingerprint, FileCode2, MonitorSmartphone,
    BarChart3, PieChart as PieChartIcon, TrendingUp, Shield, Zap, Server
} from 'lucide-react';
import { 
    BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, 
    CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';

export default function SocDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // Changed default tab to the new Analytics Overview
    const [activeTab, setActiveTab] = useState('Analytics Overview');
    const [employees, setEmployees] = useState([]);
    const [logs, setLogs] = useState([]);
    const [liveAlerts, setLiveAlerts] = useState([]);
    
    // Alerts & Actions
    const [highRiskThresholdAlert, setHighRiskThresholdAlert] = useState(null);
    const [criticalAutoSuspendAlert, setCriticalAutoSuspendAlert] = useState(null);
    const [status, setStatus] = useState(null);
    const [isSweeping, setIsSweeping] = useState(false);
    
    // Filtering States
    const [filterType, setFilterType] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    // Feature 13: Track File State
    const [trackFileQuery, setTrackFileQuery] = useState('');
    const [trackedFile, setTrackedFile] = useState(null);

    const [showNewEmpModal, setShowNewEmpModal] = useState(false);
    const [newEmp, setNewEmp] = useState({ name: '', email: '', password: '', role: 'EMPLOYEE', branchCode: 'MUM-01' });

    const fetchAllData = async () => {
        try {
            const [empRes, logRes] = await Promise.all([
                axios.get('http://localhost:5000/api/users'),
                axios.get('http://localhost:5000/api/logs')
            ]);
            setEmployees(empRes.data);
            setLogs(logRes.data);
            setLiveAlerts(logRes.data.filter(l => l.isAnomaly || l.status === 'BLOCKED' || l.status === 'CRITICAL_BREACH'));
        } catch (err) { setStatus({ type: 'error', msg: 'Failed to sync live telemetry from database.' }); }
    };

    useEffect(() => { fetchAllData(); }, []);

    // LIVE WEBSOCKET TELEMETRY LISTENERS
    useEffect(() => {
        const socket = io('http://localhost:5000');
        
        socket.on('liveActivityStream', (newLog) => {
            setLogs(prev => [newLog, ...prev]);
            if (newLog.riskScore > 0 || newLog.action === 'AI_AUTO_SUSPENSION' || newLog.action === 'AI_BEHAVIORAL_ANALYSIS') {
                fetchAllData(); 
            }
        });

        socket.on('highRiskAlert', (highRiskLog) => {
            setLiveAlerts(prev => [highRiskLog, ...prev]);
            setLogs(prev => [highRiskLog, ...prev]);
            setStatus({ type: 'error', msg: `🚨 AGENTIC THREAT INTERCEPTED: ${highRiskLog.action} by ${highRiskLog.userId?.name || 'Personnel'} (Risk: ${highRiskLog.riskScore})` });
        });

        socket.on('highRiskUserThresholdReached', (alertData) => {
            setHighRiskThresholdAlert(alertData);
            fetchAllData();
        });

        socket.on('criticalAutoSuspendAlert', (alertData) => {
            setCriticalAutoSuspendAlert(alertData);
            fetchAllData();
        });

        socket.on('newCustomerAlert', (alertData) => {
            setStatus({ type: 'success', msg: alertData.message });
            fetchAllData();
        });

        return () => socket.disconnect();
    }, []);

    const handleRunAISweep = async () => {
        setIsSweeping(true);
        setStatus({ type: 'success', msg: 'Initiating AI Batch Threat Sweep across all personnel logs...' });
        try {
            await axios.post('http://localhost:5000/api/logs/run-agent');
            fetchAllData();
            setTimeout(() => {
                setStatus({ type: 'success', msg: 'AI Threat Sweep complete. Identified anomalies appended to Audit Ledger.' });
                setIsSweeping(false);
            }, 2000);
        } catch (err) {
            setStatus({ type: 'error', msg: 'Failed to communicate with AI Daemon.' });
            setIsSweeping(false);
        }
    };

    const handleTrackFile = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.get(`http://localhost:5000/api/logs/track-file/${trackFileQuery}`);
            setTrackedFile(res.data);
            setStatus({ type: 'success', msg: 'File forensic trace recovered successfully.' });
        } catch (err) {
            setTrackedFile(null);
            setStatus({ type: 'error', msg: err.response?.data?.message || 'File not found in immutable ledger.' });
        }
    };

    const handleAccessDecision = async (logId, decision) => {
        try {
            await axios.put(`http://localhost:5000/api/logs/${logId}/status`, { status: decision });
            setStatus({ type: 'success', msg: `Clearance request ${decision}.` });
            fetchAllData();
        } catch (err) { setStatus({ type: 'error', msg: 'Failed to update clearance.' }); }
    };

    const handleCreateEmployee = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/users', newEmp);
            setStatus({ type: 'success', msg: `Account '${newEmp.name}' provisioned and logged in audit ledger.` });
            setShowNewEmpModal(false);
            setNewEmp({ name: '', email: '', password: '', role: 'EMPLOYEE', branchCode: 'MUM-01' });
            fetchAllData();
        } catch (err) { setStatus({ type: 'error', msg: err.response?.data?.message || 'Provisioning failed.' }); }
    };

    const handleRoleChange = async (empId, newRole) => {
        try {
            await axios.put(`http://localhost:5000/api/users/${empId}/role`, { role: newRole });
            setStatus({ type: 'success', msg: 'Security clearance updated and logged.' });
            fetchAllData();
        } catch (err) { setStatus({ type: 'error', msg: err.response?.data?.message || 'Role alteration denied.' }); }
    };

    const handleSuspendToggle = async (empId) => {
        try {
            const res = await axios.put(`http://localhost:5000/api/users/${empId}/suspend`);
            setStatus({ type: 'success', msg: res.data.message });
            fetchAllData();
        } catch (err) { setStatus({ type: 'error', msg: err.response?.data?.message || 'Action failed.' }); }
    };

    const handleDeleteEmployee = async (empId, empName) => {
        if (!window.confirm(`⚠️ Permanently delete personnel '${empName}'? This action cannot be revoked.`)) return;
        try {
            await axios.delete(`http://localhost:5000/api/users/${empId}`);
            setStatus({ type: 'success', msg: `Identity '${empName}' purged.` });
            fetchAllData();
        } catch (err) { setStatus({ type: 'error', msg: err.response?.data?.message || 'Deletion denied.' }); }
    };

    const exportLogsToCSV = () => {
        const headers = ["Timestamp", "Action Executed", "Status", "Personnel Name", "Personnel Email", "Target Account ID", "IP Address", "Device / OS", "Risk Score", "File Tracking ID", "Out Of Hours", "System Analysis"];
        
        const csvRows = filteredLogs.map(log => [
            new Date(log.createdAt).toISOString(), log.action, log.status, log.userId?.name || "Unknown/Deleted",
            log.userId?.email || "Unknown/Deleted", log.targetAccountId || "N/A", log.ipAddress || "Unknown",
            `"${(log.device || "Unknown").replace(/"/g, '""')}"`, log.riskScore, 
            log.fileTrackingId || "N/A", 
            log.isOutOfHours ? "YES" : "NO", `"${(log.aiExplanation || "").replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers.join(","), ...csvRows.map(row => row.join(","))].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `SentinelIQ_Audit_Ledger_${new Date().toISOString().slice(0,10)}.csv`);
        link.style.visibility = 'hidden'; document.body.appendChild(link); link.click(); document.body.removeChild(link);
        
        setStatus({ type: 'success', msg: 'Immutable audit ledger successfully exported to CSV format.' });
    };

    const filteredLogs = logs.filter(l => {
        if (filterType === 'ANOMALY' && !l.isAnomaly && l.riskScore < 70) return false;
        if (filterType === 'ADMIN_ACTIONS' && !l.action.startsWith('ADMIN_') && l.action !== 'AI_BEHAVIORAL_ANALYSIS') return false;

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return l.action.toLowerCase().includes(query) || (l.userId?.name || '').toLowerCase().includes(query) ||
                   (l.userId?.email || '').toLowerCase().includes(query) || (l.targetAccountId || '').toLowerCase().includes(query) ||
                   (l.ipAddress || '').toLowerCase().includes(query) || (l.fileTrackingId || '').toLowerCase().includes(query);
        }
        return true;
    });

    const pendingRequests = logs.filter(l => l.status === 'PENDING' && l.action !== 'AI_BEHAVIORAL_ANALYSIS');

    // ==========================================
    // ANALYTICS DATA PROCESSING CALCULATIONS
    // ==========================================
    const totalEmployees = employees.length;
    const employeesAtRisk = employees.filter(e => e.riskScore >= 70).length;
    const safeEmployees = employees.filter(e => e.riskScore < 40).length;
    const avgRiskScore = totalEmployees ? (employees.reduce((acc, e) => acc + e.riskScore, 0) / totalEmployees).toFixed(1) : 0;
    const avgTrustScore = totalEmployees ? (employees.reduce((acc, e) => acc + e.trustScore, 0) / totalEmployees).toFixed(1) : 0;

    // Bar Chart Data (Top 10 Risk Scores)
    const barChartData = [...employees]
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 10)
        .map(e => ({ name: e.name.split(' ')[0], Risk: e.riskScore }));

    // Pie Chart Data (Suspicious Activities)
    const anomalyCounts = logs.filter(l => l.isAnomaly || l.status === 'BLOCKED' || l.status === 'CRITICAL_BREACH').reduce((acc, log) => {
        const actionLabel = log.action.replace(/_/g, ' ');
        acc[actionLabel] = (acc[actionLabel] || 0) + 1;
        return acc;
    }, {});
    const pieChartData = Object.keys(anomalyCounts).map(key => ({ name: key, value: anomalyCounts[key] }));
    const PIE_COLORS = ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#06b6d4'];

    // Line Chart Data (Risk Trend over last 20 events)
    const lineChartData = [...logs].reverse().slice(-20).map(l => ({
        time: new Date(l.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        RiskTrend: l.riskScore,
        Baseline: 15
    }));

    // Lists for Widgets
    const topHighRiskEmployeesList = [...employees].sort((a, b) => b.riskScore - a.riskScore).slice(0, 5);
    const recentSecurityAlertsList = liveAlerts.slice(0, 5);
    const latestEmployeeActivitiesList = logs.slice(0, 5);
    const aiInsightsList = logs.filter(l => l.action === 'AI_BEHAVIORAL_ANALYSIS' || l.action === 'AI_AUTO_SUSPENSION').slice(0, 3);
    const uniqueIPs = new Set(logs.map(l => l.ipAddress)).size;

    return (
        <div className="min-h-screen bg-[#000000] text-[#ededed] flex font-sans vercel-grid relative overflow-hidden selection:bg-white selection:text-black">
            {/* Sidebar */}
            <aside className="w-64 bg-[#050505]/90 backdrop-blur-xl border-r border-[#1a1a1a] flex flex-col justify-between shrink-0 z-20">
                <div>
                    <div className="p-6 border-b border-[#1a1a1a]">
                        <div className="flex items-center gap-2.5">
                            <Terminal className="h-6 w-6 text-white" />
                            <div>
                                <span className="font-semibold text-sm tracking-tight text-white block">SOC COMMAND</span>
                                <span className="text-[10px] text-[#888888] font-mono">NODE: {user?.branchCode} ({user?.role})</span>
                            </div>
                        </div>
                    </div>
                    <nav className="p-3 space-y-1">
                        {['Analytics Overview', 'Audit Ledger', 'Personnel Roster', 'Access Requests', 'Track Your File'].map((tab) => (
                            <button key={tab} onClick={() => setActiveTab(tab)} className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-mono rounded-lg transition-all text-left ${activeTab === tab ? 'bg-[#1a1a1a] text-white font-semibold' : 'text-[#888888] hover:text-white hover:bg-[#111111]'}`}>
                                <span className="flex items-center gap-2">
                                    {tab === 'Analytics Overview' && <BarChart3 className="h-4 w-4 text-indigo-400" />}
                                    {tab === 'Audit Ledger' && <Activity className="h-4 w-4 text-emerald-400" />}
                                    {tab === 'Personnel Roster' && <Users className="h-4 w-4" />}
                                    {tab === 'Access Requests' && <FileText className="h-4 w-4" />}
                                    {tab === 'Track Your File' && <Fingerprint className="h-4 w-4 text-blue-400" />}
                                    {tab}
                                </span>
                                {tab === 'Access Requests' && pendingRequests.length > 0 && <span className="bg-white text-black font-mono text-[10px] px-1.5 py-0.5 rounded-full font-bold animate-pulse">{pendingRequests.length}</span>}
                            </button>
                        ))}
                    </nav>
                </div>
                <div className="p-4 border-t border-[#1a1a1a]">
                    <button onClick={() => { logout(); navigate('/login'); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono text-[#888888] hover:text-rose-400 rounded-lg transition-colors cursor-pointer"><LogOut className="h-4 w-4" /> Disconnect Session</button>
                </div>
            </aside>

            {/* Main Workspace */}
            <main className="flex-1 flex flex-col overflow-hidden relative z-10">
                <header className="px-8 py-5 border-b border-[#1a1a1a] flex justify-between items-center bg-[#000000]/80 backdrop-blur-md">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-lg font-semibold text-white">{activeTab}</h1>
                            {activeTab === 'Audit Ledger' && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#111111] border border-[#222222] text-[11px] font-mono text-emerald-400">
                                    <span className="relative flex h-1.5 w-1.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span></span>
                                    LIVE TELEMETRY
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-[#888888] font-mono mt-0.5">Real-Time Insider Threat Audit & RBAC Governance</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <motion.button 
                            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={handleRunAISweep} disabled={isSweeping}
                            className="bg-[#111111] border border-[#333333] hover:border-emerald-500 text-emerald-400 font-medium px-4 py-2 rounded-lg text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm"
                        >
                            <Cpu className={`h-3.5 w-3.5 ${isSweeping ? 'animate-spin text-emerald-400' : ''}`} /> 
                            {isSweeping ? 'Analyzing Patterns...' : 'Run AI Threat Sweep'}
                        </motion.button>
                        
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowNewEmpModal(true)} className="bg-white text-black hover:bg-[#e5e5e5] font-medium px-4 py-2 rounded-lg text-xs flex items-center gap-2 transition-all cursor-pointer"><UserPlus className="h-3.5 w-3.5" /> Provision Identity</motion.button>
                    </div>
                </header>

                <section className="flex-1 p-8 overflow-y-auto space-y-6">
                    
                    {/* CRITICAL INCIDENT BANNER */}
                    <AnimatePresence>
                        {criticalAutoSuspendAlert && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} 
                                className="bg-rose-950 border-2 border-rose-500 text-rose-200 p-6 rounded-2xl shadow-[0_0_80px_rgba(244,63,94,0.4)] flex items-center justify-between"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-rose-500 flex items-center justify-center text-white shrink-0 shadow-[0_0_20px_rgba(244,63,94,0.8)]"><ShieldBan className="h-7 w-7 animate-pulse" /></div>
                                    <div>
                                        <h3 className="font-black text-white text-base">⛔ CRITICAL INCIDENT: AUTONOMOUS AI ACCOUNT LOCKOUT</h3>
                                        <p className="text-sm font-mono mt-1.5 leading-relaxed text-rose-200 font-bold">{criticalAutoSuspendAlert.message}</p>
                                        <div className="mt-3 flex gap-4 text-xs font-mono text-[#aaaaaa]">
                                            <span className="bg-[#000000] px-3 py-1 rounded border border-rose-500/50">User: <strong className="text-white">{criticalAutoSuspendAlert.name}</strong></span>
                                            <span className="bg-[#000000] px-3 py-1 rounded border border-rose-500/50">Terminal Risk Score: <strong className="text-rose-400 font-bold">{criticalAutoSuspendAlert.riskScore}/100</strong></span>
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => setCriticalAutoSuspendAlert(null)} className="bg-[#000000] border-2 border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white px-5 py-3 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all">Acknowledge Lockout</button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Standard Status Notification */}
                    <AnimatePresence>
                        {status && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`p-4 rounded-xl text-xs font-mono border flex items-center justify-between ${status.type === 'error' ? 'bg-rose-950/40 border-rose-500/40 text-rose-300' : 'bg-[#111111] border-[#333333] text-emerald-400'}`}>
                                <div className="flex items-center gap-2.5">{status.type === 'error' ? <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" /> : <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />}<span>{status.msg}</span></div>
                                <button onClick={() => setStatus(null)} className="text-[#888888] hover:text-white">Dismiss</button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* TAB 0: ANALYTICS OVERVIEW */}
                    {activeTab === 'Analytics Overview' && (
                        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                            
                            {/* Summary Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <motion.div whileHover={{ y: -2 }} className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-2xl shadow-lg relative overflow-hidden">
                                    <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-blue-500/10 rounded-full blur-2xl"></div>
                                    <div className="flex justify-between items-start mb-2 relative z-10">
                                        <p className="text-xs font-mono uppercase text-[#888888]">Total Personnel</p>
                                        <Users className="h-4 w-4 text-blue-400" />
                                    </div>
                                    <h3 className="text-3xl font-black text-white relative z-10">{totalEmployees}</h3>
                                </motion.div>

                                <motion.div whileHover={{ y: -2 }} className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-2xl shadow-lg relative overflow-hidden">
                                    <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-rose-500/10 rounded-full blur-2xl"></div>
                                    <div className="flex justify-between items-start mb-2 relative z-10">
                                        <p className="text-xs font-mono uppercase text-[#888888]">Employees at Risk</p>
                                        <ShieldBan className="h-4 w-4 text-rose-500" />
                                    </div>
                                    <h3 className="text-3xl font-black text-rose-400 relative z-10">{employeesAtRisk}</h3>
                                </motion.div>

                                <motion.div whileHover={{ y: -2 }} className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-2xl shadow-lg relative overflow-hidden">
                                    <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-emerald-500/10 rounded-full blur-2xl"></div>
                                    <div className="flex justify-between items-start mb-2 relative z-10">
                                        <p className="text-xs font-mono uppercase text-[#888888]">Safe Personnel</p>
                                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                                    </div>
                                    <h3 className="text-3xl font-black text-emerald-400 relative z-10">{safeEmployees}</h3>
                                </motion.div>

                                <motion.div whileHover={{ y: -2 }} className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-2xl shadow-lg relative overflow-hidden">
                                    <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-amber-500/10 rounded-full blur-2xl"></div>
                                    <div className="flex justify-between items-start mb-2 relative z-10">
                                        <p className="text-xs font-mono uppercase text-[#888888]">Avg Risk Baseline</p>
                                        <TrendingUp className="h-4 w-4 text-amber-400" />
                                    </div>
                                    <h3 className="text-3xl font-black text-amber-400 relative z-10">{avgRiskScore}%</h3>
                                </motion.div>
                            </div>

                            {/* Charts Row 1 */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Bar Chart */}
                                <div className="lg:col-span-2 bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-6"><BarChart3 className="h-4 w-4 text-indigo-400" /> Employee Risk Analysis</h3>
                                    <div style={{ width: '100%', height: 280 }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={barChartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" />
                                                <XAxis dataKey="name" stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                                                <YAxis stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                                                <Tooltip cursor={{ fill: '#1a1a1a' }} contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} />
                                                <Bar dataKey="Risk" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Pie Chart */}
                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl flex flex-col items-center justify-center">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-2 self-start w-full"><PieChartIcon className="h-4 w-4 text-emerald-400" /> Suspicious Activity Distribution</h3>
                                    <div style={{ width: '100%', height: 250 }}>
                                        {pieChartData.length > 0 ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={pieChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value" stroke="none">
                                                        {pieChartData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-xs text-[#666] font-mono border border-dashed border-[#222] rounded-xl w-full">No anomalous activities detected.</div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Charts Row 2 - Line Chart */}
                            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-rose-500/5 rounded-full blur-[100px] pointer-events-none"></div>
                                <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-6 relative z-10"><TrendingUp className="h-4 w-4 text-rose-400" /> Risk Trend Over Time (Last 20 Events)</h3>
                                <div style={{ width: '100%', height: 260 }} className="relative z-10">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={lineChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" />
                                            <XAxis dataKey="time" stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px', color: '#fff' }} />
                                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                                            <Line type="monotone" dataKey="Baseline" stroke="#666" strokeDasharray="4 4" dot={false} strokeWidth={2} />
                                            <Line type="monotone" dataKey="RiskTrend" stroke="#f43f5e" strokeWidth={3} dot={{ r: 3, fill: '#f43f5e' }} activeDot={{ r: 6 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Additional Widgets Row 1 */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-2"><AlertTriangle className="h-4 w-4 text-amber-400" /> Recent Security Alerts</h3>
                                    <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                                        {recentSecurityAlertsList.length === 0 ? <p className="text-xs text-[#666] font-mono text-center py-4">No recent security alerts.</p> : recentSecurityAlertsList.map(alert => (
                                            <div key={alert._id} className="text-xs bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                <div className="flex justify-between items-start mb-1">
                                                    <strong className="text-rose-400">{alert.action}</strong>
                                                    <span className="text-[#666]">{new Date(alert.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                                </div>
                                                <p className="text-[#aaaaaa] font-mono">By: {alert.userId?.name || 'Unknown'}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-2"><Shield className="h-4 w-4 text-rose-500" /> Top High-Risk Employees</h3>
                                    <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                                        {topHighRiskEmployeesList.length === 0 ? <p className="text-xs text-[#666] font-mono text-center py-4">No employees at risk.</p> : topHighRiskEmployeesList.map(emp => (
                                            <div key={emp._id} className="flex justify-between items-center text-xs bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                <div>
                                                    <p className="font-bold text-white">{emp.name}</p>
                                                    <p className="text-[#888] font-mono">{emp.role}</p>
                                                </div>
                                                <span className={`px-2 py-1 rounded font-bold font-mono ${emp.riskScore >= 70 ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>{emp.riskScore}/100</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-2"><Cpu className="h-4 w-4 text-emerald-400" /> AI Security Insights</h3>
                                    <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                                        {aiInsightsList.length === 0 ? <p className="text-xs text-[#666] font-mono text-center py-4 border border-dashed border-[#222] rounded-lg">System baseline stable. No recent AI interventions.</p> : aiInsightsList.map(insight => (
                                            <div key={insight._id} className="text-[11px] font-mono bg-[#000000] p-3 rounded-lg border border-emerald-500/30">
                                                <p className="text-emerald-400 mb-1 font-bold">{insight.action === 'AI_AUTO_SUSPENSION' ? 'AUTONOMOUS LOCKOUT' : 'BEHAVIORAL INSIGHT'}</p>
                                                <p className="text-[#aaaaaa] leading-relaxed">"{insight.aiExplanation}"</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Additional Widgets Row 2 */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-2"><Activity className="h-4 w-4 text-blue-400" /> Latest Employee Activities</h3>
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                        {latestEmployeeActivitiesList.map(log => (
                                            <div key={log._id} className="flex justify-between items-center text-[10px] font-mono bg-[#000000] p-2.5 rounded-lg border border-[#1f1f1f]">
                                                <div>
                                                    <span className="text-white font-bold block">{log.action.replace(/_/g, ' ')}</span>
                                                    <span className="text-[#666]">{log.userId?.name}</span>
                                                </div>
                                                <span className="text-[#888]">{new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl flex flex-col justify-center">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-6 border-b border-[#222222] pb-2"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Trust Score Overview</h3>
                                    <div className="text-center mb-6">
                                        <p className="text-xs font-mono uppercase text-[#888888] mb-2">Enterprise Average Trust</p>
                                        <p className="text-5xl font-black text-emerald-400">{avgTrustScore}</p>
                                    </div>
                                    <div className="w-full bg-[#1a1a1a] h-2.5 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500" style={{ width: `${avgTrustScore}%` }}></div>
                                    </div>
                                </div>

                                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-2"><Server className="h-4 w-4 text-cyan-400" /> Quick System Statistics</h3>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center text-xs font-mono border-b border-[#222222] pb-2">
                                            <span className="text-[#888888]">System Uptime</span>
                                            <span className="text-emerald-400 font-bold">99.99%</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs font-mono border-b border-[#222222] pb-2">
                                            <span className="text-[#888888]">Active Unique Nodes (IPs)</span>
                                            <span className="text-white font-bold">{uniqueIPs}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs font-mono border-b border-[#222222] pb-2">
                                            <span className="text-[#888888]">Total Processed Telemetry Events</span>
                                            <span className="text-white font-bold">{logs.length}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs font-mono">
                                            <span className="text-[#888888]">Global Threat Level</span>
                                            <span className={`font-bold ${avgRiskScore >= 50 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>{avgRiskScore >= 50 ? 'ELEVATED' : 'STANDARD'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* TAB 1: AUDIT LEDGER */}
                    {activeTab === 'Audit Ledger' && (
                        <div className="space-y-4">
                            <div className="flex flex-col xl:flex-row justify-between xl:items-center gap-4 bg-[#0a0a0a] p-4 rounded-xl border border-[#1a1a1a]">
                                <div className="flex gap-2 w-full xl:w-auto overflow-x-auto pb-2 xl:pb-0">
                                    <button onClick={() => setFilterType('ALL')} className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer shrink-0 ${filterType === 'ALL' ? 'bg-white text-black font-bold border-white' : 'bg-[#111111] border-[#222222] text-[#888888] hover:text-white'}`}>All Events</button>
                                    <button onClick={() => setFilterType('ANOMALY')} className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer shrink-0 ${filterType === 'ANOMALY' ? 'bg-rose-500/15 border-rose-500/50 text-rose-400 font-bold' : 'bg-[#111111] border-[#222222] text-[#888888] hover:text-white'}`}>High Risk / Anomalies</button>
                                    <button onClick={() => setFilterType('ADMIN_ACTIONS')} className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer shrink-0 ${filterType === 'ADMIN_ACTIONS' ? 'bg-blue-500/15 border-blue-500/50 text-blue-400 font-bold' : 'bg-[#111111] border-[#222222] text-[#888888] hover:text-white'}`}>Admin & RBAC Logs</button>
                                </div>

                                <div className="flex items-center gap-3 w-full xl:w-auto">
                                    <div className="relative flex-1 xl:w-64">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#666666]" />
                                        <input type="text" placeholder="Search IDs, Actions, IPs, UUIDs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#000000] border border-[#222222] rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white focus:border-white focus:outline-none transition-colors" />
                                    </div>
                                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={exportLogsToCSV} className="bg-white text-black hover:bg-[#e5e5e5] px-3.5 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition-colors cursor-pointer shrink-0 shadow-sm"><Download className="h-3.5 w-3.5" /> Export CSV</motion.button>
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                {filteredLogs.length === 0 ? (
                                    <div className="text-center py-12 text-[#888888] font-mono text-xs border border-dashed border-[#222222] rounded-xl">No telemetry matches your search parameters.</div>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={log._id}
                                            className={`bg-[#0a0a0a] border rounded-xl p-4 flex flex-col xl:flex-row justify-between xl:items-center gap-4 transition-all ${log.action === 'AI_AUTO_SUSPENSION' || log.action === 'GEO_LOCATION_BLOCK' ? 'border-rose-500 bg-rose-950/20 shadow-[0_0_20px_rgba(244,63,94,0.15)]' : log.action === 'AI_BEHAVIORAL_ANALYSIS' ? 'border-amber-500/60 bg-amber-950/10' : log.status === 'CRITICAL_BREACH' ? 'border-rose-500/60 bg-rose-950/10' : log.isAnomaly ? 'border-amber-500/40' : log.action.startsWith('ADMIN_') ? 'border-blue-500/30 bg-blue-950/5' : 'border-[#1a1a1a] hover:border-[#2a2a2a]'}`}
                                        >
                                            <div className="space-y-1.5 flex-1">
                                                <div className="flex flex-wrap items-center gap-2.5">
                                                    {log.action === 'AI_BEHAVIORAL_ANALYSIS' ? (
                                                        <span className="font-mono text-[10px] text-amber-400 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded"><Cpu className="h-3 w-3 animate-pulse" /> AI AGENT BATCH</span>
                                                    ) : (
                                                        <span className="font-mono text-[10px] text-[#888888] flex items-center gap-1.5 bg-[#000000] border border-[#1f1f1f] px-2 py-0.5 rounded"><Clock className="h-3 w-3" /> {new Date(log.createdAt).toLocaleString()}</span>
                                                    )}
                                                    
                                                    <span className="font-mono text-xs font-bold text-white">{log.action}</span>
                                                    
                                                    {/* Badges */}
                                                    {log.action === 'AI_AUTO_SUSPENSION' && <span className="text-[9px] font-mono font-bold text-white bg-rose-600 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><ShieldBan className="h-3 w-3" /> AUTONOMOUS LOCKOUT EXECUTED</span>}
                                                    {log.action === 'GEO_LOCATION_BLOCK' && <span className="text-[9px] font-mono font-bold text-white bg-rose-600 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><Globe className="h-3 w-3" /> GEO-BLOCKED</span>}
                                                    {log.acknowledgedTerms && <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Terms Signed</span>}
                                                    {log.isOutOfHours && <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><Moon className="h-3 w-3" /> Out of Hours</span>}
                                                    
                                                    {/* FEATURE 13: COPY FILE TRACKING ID */}
                                                    {log.fileTrackingId && (
                                                        <span 
                                                            onClick={() => { navigator.clipboard.writeText(log.fileTrackingId); setStatus({ type: 'success', msg: 'Copied Tracking UUID to clipboard.' }); }}
                                                            className="text-[9px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 cursor-pointer hover:bg-blue-500/20 transition-colors"
                                                            title="Click to copy full UUID"
                                                        >
                                                            <Fingerprint className="h-3 w-3" /> UUID: {log.fileTrackingId.split('-')[0]}...
                                                        </span>
                                                    )}

                                                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${log.status === 'APPROVED' || log.status === 'AUTO_APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : log.status === 'PENDING' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'}`}>{log.status}</span>
                                                </div>
                                                
                                                <p className="text-[11px] text-[#aaaaaa] font-mono leading-relaxed mt-1">
                                                    By: <strong className="text-white">{log.userId?.name || 'Deleted Account'}</strong> ({log.userId?.email || 'N/A'}) <br className="md:hidden"/> <span className="hidden md:inline">|</span> Target ID: <span className="text-white">{log.targetAccountId}</span> <br className="md:hidden"/> <span className="hidden md:inline">|</span> 
                                                    IP: <span className={`${log.aiExplanation.includes('Unrecognized IP') ? 'text-amber-400 font-bold bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/30 animate-pulse' : 'text-[#888888]'}`}>{log.ipAddress}</span><span className="hidden md:inline"> |</span> Device: <span className={`${log.aiExplanation.includes('Unknown Device') || log.aiExplanation.includes('Unrecognized origin') || log.aiExplanation.includes('Unrecognized IP') ? 'text-rose-400 font-bold' : 'text-[#666666]'}`}>{log.device}</span>
                                                </p>
                                                
                                                <p className="text-[10px] font-mono text-[#666666] italic bg-[#000000] p-1.5 rounded inline-block border border-[#111111]">"{log.reason}"</p>
                                            </div>

                                            <div className="bg-[#000000] p-3 rounded-lg border border-[#1f1f1f] xl:w-72 shrink-0">
                                                <div className="flex items-center justify-between mb-1.5 border-b border-[#111111] pb-1.5">
                                                    <span className="text-[9px] font-mono uppercase text-[#888888]">{log.action === 'AI_AUTO_SUSPENSION' || log.action === 'GEO_LOCATION_BLOCK' ? 'Terminal Risk' : 'Dynamic Risk Calc'}</span>
                                                    <span className={`text-xs font-mono font-bold ${log.riskScore >= 50 ? 'text-rose-400' : log.riskScore >= 25 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                        {log.action === 'AI_AUTO_SUSPENSION' || log.action === 'GEO_LOCATION_BLOCK' ? log.riskScore : `+${log.riskScore} Pts`}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] font-mono text-[#aaaaaa] leading-snug">
                                                    <span className="text-white font-semibold block mb-0.5">Agentic Analysis:</span> {log.aiExplanation}
                                                </p>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: FEATURE 13 - TRACK YOUR FILE */}
                    {activeTab === 'Track Your File' && (
                        <div className="max-w-4xl mx-auto space-y-6">
                            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8 text-center shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none"></div>
                                <Fingerprint className="h-12 w-12 text-blue-400 mx-auto mb-4" />
                                <h2 className="text-2xl font-bold text-white mb-2">Secure File Traceability</h2>
                                <p className="text-xs font-mono text-[#888888] max-w-lg mx-auto mb-8">Enter a File Tracking UUID to retrieve the complete cryptographic origin, including the employee who exported the data, their device signature, and exact IP origin.</p>
                                
                                <form onSubmit={handleTrackFile} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto relative z-10">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#666666]" />
                                        <input 
                                            type="text" 
                                            required
                                            placeholder="Paste File Tracking UUID here..."
                                            value={trackFileQuery}
                                            onChange={(e) => setTrackFileQuery(e.target.value)}
                                            className="w-full bg-[#000000] border border-[#222222] rounded-xl pl-11 pr-4 py-3 text-sm font-mono text-white focus:border-blue-500 focus:outline-none transition-colors"
                                        />
                                    </div>
                                    <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl text-sm font-mono transition-colors shadow-lg shadow-blue-500/20 cursor-pointer shrink-0">
                                        Trace Origin
                                    </button>
                                </form>
                            </div>

                            <AnimatePresence>
                                {trackedFile && (
                                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        
                                        {/* File Details */}
                                        <div className="bg-[#0a0a0a] border border-blue-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(59,130,246,0.1)]">
                                            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-3"><FileCode2 className="h-4 w-4 text-blue-400" /> Exported File Metadata</h3>
                                            <div className="space-y-3 text-xs font-mono text-[#aaaaaa]">
                                                <p><strong className="text-[#666]">File Name:</strong> <span className="text-white">{trackedFile.fileMetadata?.fileName}</span></p>
                                                <p><strong className="text-[#666]">File Type:</strong> {trackedFile.fileMetadata?.fileType}</p>
                                                <p><strong className="text-[#666]">Target Profile ID:</strong> <span className="text-white">{trackedFile.targetAccountId}</span></p>
                                                <p><strong className="text-[#666]">Tracking UUID:</strong> <br/><span className="text-blue-400 text-[10px] bg-blue-500/10 px-2 py-1 rounded inline-block mt-1">{trackedFile.fileTrackingId}</span></p>
                                            </div>
                                        </div>

                                        {/* Personnel Identity */}
                                        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6">
                                            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-3"><Users className="h-4 w-4 text-emerald-400" /> Insplicated Personnel</h3>
                                            <div className="space-y-3 text-xs font-mono text-[#aaaaaa]">
                                                <p><strong className="text-[#666]">Name:</strong> <span className="text-white">{trackedFile.userId?.name}</span></p>
                                                <p><strong className="text-[#666]">Email:</strong> {trackedFile.userId?.email}</p>
                                                <p><strong className="text-[#666]">Role:</strong> {trackedFile.userId?.role}</p>
                                                <p><strong className="text-[#666]">Node:</strong> {trackedFile.userId?.branchCode}</p>
                                            </div>
                                        </div>

                                        {/* Forensics */}
                                        <div className="md:col-span-2 bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6">
                                            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 border-b border-[#222222] pb-3"><MonitorSmartphone className="h-4 w-4 text-rose-400" /> Device & Forensics Timeline</h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono text-[#aaaaaa]">
                                                <div className="bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                    <p className="text-[#666] mb-1">Export Timestamp</p>
                                                    <p className="text-white">{new Date(trackedFile.createdAt).toLocaleString()}</p>
                                                </div>
                                                <div className="bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                    <p className="text-[#666] mb-1">Public IP Origin</p>
                                                    <p className="text-white">{trackedFile.ipAddress}</p>
                                                </div>
                                                <div className="bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                    <p className="text-[#666] mb-1">Operating System</p>
                                                    <p className="text-white">{trackedFile.fileMetadata?.os || 'Unknown'}</p>
                                                </div>
                                                <div className="bg-[#000000] p-3 rounded-lg border border-[#222222]">
                                                    <p className="text-[#666] mb-1">Web Client</p>
                                                    <p className="text-white">{trackedFile.fileMetadata?.browser || 'Unknown'}</p>
                                                </div>
                                            </div>
                                            <div className="mt-4 bg-[#000000] p-3 rounded-lg border border-[#222222] text-xs font-mono">
                                                <p className="text-[#666] mb-1">Employee Justification Provided:</p>
                                                <p className="text-white italic">"{trackedFile.reason}"</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}

                    {activeTab === 'Personnel Roster' && (
                        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                            <table className="w-full text-left text-xs whitespace-nowrap">
                                <thead className="bg-[#000000] text-[#888888] font-mono text-[10px] uppercase border-b border-[#1a1a1a]">
                                    <tr>
                                        <th className="p-4">Personnel Identity</th>
                                        <th className="p-4">Branch Node</th>
                                        <th className="p-4">RBAC Clearance</th>
                                        <th className="p-4">Dynamic Risk Score</th>
                                        <th className="p-4">Account Status</th>
                                        <th className="p-4 text-right">Admin Controls</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1a1a1a] font-mono">
                                    {employees.map((emp) => {
                                        const isAutoSuspended = emp.accountStatus === 'SUSPENDED' && emp.riskScore >= 90;
                                        return (
                                            <tr key={emp._id} className="hover:bg-[#111111]/50 transition-colors">
                                                <td className="p-4">
                                                    <div className="font-semibold text-white flex items-center gap-2">
                                                        {emp.name}
                                                        {emp.riskScore >= 70 && <span className="bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[9px] px-1.5 py-0.5 rounded uppercase font-bold animate-pulse">HIGH RISK</span>}
                                                    </div>
                                                    <div className="text-[#666666] text-[11px]">{emp.email}</div>
                                                </td>
                                                <td className="p-4 text-[#aaaaaa]">{emp.branchCode}</td>
                                                <td className="p-4">
                                                    <select value={emp.role} onChange={(e) => handleRoleChange(emp._id, e.target.value)} disabled={emp.role === 'SUPER_ADMIN' && user?.role !== 'SUPER_ADMIN'} className="bg-[#000000] border border-[#222222] rounded px-2.5 py-1 text-white text-[11px] font-mono focus:outline-none focus:border-white cursor-pointer disabled:opacity-50">
                                                        <option value="EMPLOYEE">EMPLOYEE</option>
                                                        <option value="BRANCH_MANAGER">BRANCH MANAGER</option>
                                                        <option value="SOC_ADMIN">SOC ADMIN</option>
                                                        {user?.role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">SUPER ADMIN</option>}
                                                    </select>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-16 bg-[#1a1a1a] h-1.5 rounded-full overflow-hidden">
                                                            <div className={`h-full ${emp.riskScore >= 70 ? 'bg-rose-500' : emp.riskScore >= 40 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${emp.riskScore}%` }}></div>
                                                        </div>
                                                        <span className={`font-bold ${emp.riskScore >= 70 ? 'text-rose-400' : emp.riskScore >= 40 ? 'text-amber-400' : 'text-emerald-400'}`}>{emp.riskScore}/100</span>
                                                    </div>
                                                </td>
                                                <td className="p-4"><span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${emp.accountStatus === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/15 text-rose-400 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]'}`}>{isAutoSuspended ? 'AI LOCKED' : emp.accountStatus}</span></td>
                                                <td className="p-4 text-right space-x-2">
                                                    <button onClick={() => handleSuspendToggle(emp._id)} disabled={emp.role === 'SUPER_ADMIN' || (isAutoSuspended && user?.role !== 'SUPER_ADMIN')} className={`px-2.5 py-1 rounded border text-xs font-mono transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${emp.accountStatus === 'ACTIVE' ? 'bg-[#111111] border-[#222222] hover:border-amber-500 text-amber-400' : 'bg-emerald-600 text-white hover:bg-emerald-500 font-bold shadow-md'}`}>{emp.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'}</button>
                                                    <button onClick={() => handleDeleteEmployee(emp._id, emp.name)} disabled={emp.role === 'SUPER_ADMIN'} className="p-1 rounded text-rose-400 hover:bg-rose-500/10 transition-colors inline-flex items-center cursor-pointer disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'Access Requests' && (
                        <div className="space-y-3">
                            {pendingRequests.length === 0 ? (
                                <div className="text-center py-12 text-[#888888] font-mono text-xs border border-dashed border-[#222222] rounded-xl">No pending JIT clearance requests. Queue is clean.</div>
                            ) : (
                                pendingRequests.map(req => (
                                    <div key={req._id} className="bg-[#0a0a0a] border border-amber-500/30 rounded-xl p-4 flex flex-col md:flex-row justify-between md:items-center gap-4">
                                        <div className="space-y-1 font-mono text-xs">
                                            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] px-2 py-0.5 rounded font-bold">PENDING APPROVAL</span>
                                            <p className="text-white font-bold text-sm mt-1">{req.action}</p>
                                            <p className="text-[#888888]">Requested By: <strong className="text-white">{req.userId?.name}</strong> | Target: <span className="text-white">{req.targetAccountId}</span></p>
                                            <p className="text-[#666666] italic">Justification: "{req.reason}"</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => handleAccessDecision(req._id, 'APPROVED')} className="bg-white text-black hover:bg-[#e5e5e5] px-3.5 py-2 rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors">Approve Access</button>
                                            <button onClick={() => handleAccessDecision(req._id, 'BLOCKED')} className="bg-[#111111] border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer transition-colors">Deny / Block</button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </section>
            </main>

            {/* PROVISIONING MODAL */}
            <AnimatePresence>
                {showNewEmpModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <div className="bg-[#0a0a0a] border border-[#222222] rounded-2xl p-6 w-full max-w-md relative font-mono">
                            <button onClick={() => setShowNewEmpModal(false)} className="absolute top-4 right-4 text-[#888888] hover:text-white"><X className="h-5 w-5" /></button>
                            <h3 className="text-white font-bold text-sm mb-1">Provision Identity</h3>
                            <p className="text-[#888888] text-xs mb-4">Create new personnel credential node and log to audit ledger.</p>
                            
                            <form onSubmit={handleCreateEmployee} className="space-y-3 text-xs">
                                <div><label className="block text-[#888888] mb-1">Full Name</label><input required type="text" value={newEmp.name} onChange={(e) => setNewEmp({...newEmp, name: e.target.value})} className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:border-white focus:outline-none" /></div>
                                <div><label className="block text-[#888888] mb-1">Email</label><input required type="email" value={newEmp.email} onChange={(e) => setNewEmp({...newEmp, email: e.target.value})} className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:border-white focus:outline-none" /></div>
                                <div><label className="block text-[#888888] mb-1">Password</label><input required type="password" value={newEmp.password} onChange={(e) => setNewEmp({...newEmp, password: e.target.value})} className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:border-white focus:outline-none" /></div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[#888888] mb-1">Role</label>
                                        <select value={newEmp.role} onChange={(e) => setNewEmp({...newEmp, role: e.target.value})} className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:border-white focus:outline-none cursor-pointer">
                                            <option value="EMPLOYEE">EMPLOYEE</option>
                                            <option value="BRANCH_MANAGER">BRANCH MANAGER</option>
                                            <option value="SOC_ADMIN">SOC ADMIN</option>
                                            {user?.role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">SUPER ADMIN</option>}
                                        </select>
                                    </div>
                                    <div><label className="block text-[#888888] mb-1">Branch Code</label><input required type="text" value={newEmp.branchCode} onChange={(e) => setNewEmp({...newEmp, branchCode: e.target.value})} className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:border-white focus:outline-none" /></div>
                                </div>
                                <button type="submit" className="w-full bg-white text-black font-bold py-2.5 rounded mt-3 cursor-pointer hover:bg-[#e5e5e5] transition-colors">Authorize & Onboard</button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
