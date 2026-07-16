import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LogOut, Users, UserPlus, Trash2, ShieldCheck, 
    AlertTriangle, CheckCircle, X, Terminal, Activity, 
    Clock, FileText, Filter, AlertOctagon, Download, Search, Moon, ShieldBan, Cpu, Globe
} from 'lucide-react';

export default function SocDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('Audit Ledger');
    const [employees, setEmployees] = useState([]);
    const [logs, setLogs] = useState([]);
    const [liveAlerts, setLiveAlerts] = useState([]);
    
    // Alert & Action States
    const [highRiskThresholdAlert, setHighRiskThresholdAlert] = useState(null);
    const [criticalAutoSuspendAlert, setCriticalAutoSuspendAlert] = useState(null);
    const [status, setStatus] = useState(null);
    const [isSweeping, setIsSweeping] = useState(false);
    
    // Filtering States
    const [filterType, setFilterType] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    // Provisioning Modal State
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
        } catch (err) {
            setStatus({ type: 'error', msg: 'Failed to sync live telemetry from database.' });
        }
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
            setStatus({
                type: 'error',
                msg: `🚨 AGENTIC THREAT INTERCEPTED: ${highRiskLog.action} by ${highRiskLog.userId?.name || 'Personnel'} (Risk: ${highRiskLog.riskScore})`
            });
        });

        socket.on('highRiskUserThresholdReached', (alertData) => {
            setHighRiskThresholdAlert(alertData);
            fetchAllData();
        });

        socket.on('criticalAutoSuspendAlert', (alertData) => {
            setCriticalAutoSuspendAlert(alertData);
            fetchAllData();
        });

        // FEATURE 12: NEW CUSTOMER ONBOARDING ALERT
        socket.on('newCustomerAlert', (alertData) => {
            setStatus({ type: 'success', msg: alertData.message });
            fetchAllData(); // Refresh the ledger immediately
        });

        return () => socket.disconnect();
    }, []);

    // MANUAL AI THREAT SWEEP
    const handleRunAISweep = async () => {
        setIsSweeping(true);
        setStatus({ type: 'success', msg: 'Initiating AI Batch Threat Sweep across all personnel logs...' });
        try {
            await axios.post('http://localhost:5000/api/logs/run-agent');
            fetchAllData();
            setTimeout(() => {
                setStatus({ type: 'success', msg: 'AI Threat Sweep complete. Any identified anomalies have been appended to the Audit Ledger.' });
                setIsSweeping(false);
            }, 2000);
        } catch (err) {
            setStatus({ type: 'error', msg: 'Failed to communicate with AI Background Daemon.' });
            setIsSweeping(false);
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
        const headers = ["Timestamp", "Action Executed", "Status", "Personnel Name", "Personnel Email", "Target Account ID", "IP Address", "Device / User-Agent", "Risk Score", "Terms Acknowledged", "Out Of Hours", "System Analysis", "Stated Justification"];
        
        const csvRows = filteredLogs.map(log => [
            new Date(log.createdAt).toISOString(), log.action, log.status, log.userId?.name || "Unknown/Deleted",
            log.userId?.email || "Unknown/Deleted", log.targetAccountId || "N/A", log.ipAddress || "Unknown",
            `"${(log.device || "Unknown").replace(/"/g, '""')}"`, log.riskScore, log.acknowledgedTerms ? "YES" : "NO",
            log.isOutOfHours ? "YES" : "NO", `"${(log.aiExplanation || "").replace(/"/g, '""')}"`, `"${(log.reason || "").replace(/"/g, '""')}"`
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
                   (l.ipAddress || '').toLowerCase().includes(query);
        }
        return true;
    });

    const pendingRequests = logs.filter(l => l.status === 'PENDING' && l.action !== 'AI_BEHAVIORAL_ANALYSIS');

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
                        {['Audit Ledger', 'Personnel Roster', 'Access Requests'].map((tab) => (
                            <button key={tab} onClick={() => setActiveTab(tab)} className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-mono rounded-lg transition-all text-left ${activeTab === tab ? 'bg-[#1a1a1a] text-white font-semibold' : 'text-[#888888] hover:text-white hover:bg-[#111111]'}`}>
                                <span className="flex items-center gap-2">
                                    {tab === 'Audit Ledger' && <Activity className="h-4 w-4 text-emerald-400" />}
                                    {tab === 'Personnel Roster' && <Users className="h-4 w-4" />}
                                    {tab === 'Access Requests' && <FileText className="h-4 w-4" />}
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
                            onClick={handleRunAISweep} 
                            disabled={isSweeping}
                            className="bg-[#111111] border border-[#333333] hover:border-emerald-500 text-emerald-400 font-medium px-4 py-2 rounded-lg text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm"
                        >
                            <Cpu className={`h-3.5 w-3.5 ${isSweeping ? 'animate-spin text-emerald-400' : ''}`} /> 
                            {isSweeping ? 'Analyzing Patterns...' : 'Run AI Threat Sweep'}
                        </motion.button>
                        
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowNewEmpModal(true)} className="bg-white text-black hover:bg-[#e5e5e5] font-medium px-4 py-2 rounded-lg text-xs flex items-center gap-2 transition-all cursor-pointer"><UserPlus className="h-3.5 w-3.5" /> Provision Identity</motion.button>
                    </div>
                </header>

                <section className="flex-1 p-8 overflow-y-auto space-y-6">
                    
                    {/* CRITICAL INCIDENT: AUTONOMOUS SUSPENSION BANNER */}
                    <AnimatePresence>
                        {criticalAutoSuspendAlert && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} 
                                className="bg-rose-950 border-2 border-rose-500 text-rose-200 p-6 rounded-2xl shadow-[0_0_80px_rgba(244,63,94,0.4)] flex items-center justify-between"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-rose-500 flex items-center justify-center text-white shrink-0 shadow-[0_0_20px_rgba(244,63,94,0.8)]">
                                        <ShieldBan className="h-7 w-7 animate-pulse" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-white text-base">⛔ CRITICAL INCIDENT: AUTONOMOUS AI ACCOUNT LOCKOUT</h3>
                                        <p className="text-sm font-mono mt-1.5 leading-relaxed text-rose-200 font-bold">{criticalAutoSuspendAlert.message}</p>
                                        <div className="mt-3 flex gap-4 text-xs font-mono text-[#aaaaaa]">
                                            <span className="bg-[#000000] px-3 py-1 rounded border border-rose-500/50">User: <strong className="text-white">{criticalAutoSuspendAlert.name}</strong></span>
                                            <span className="bg-[#000000] px-3 py-1 rounded border border-rose-500/50">Terminal Risk Score: <strong className="text-rose-400 font-bold">{criticalAutoSuspendAlert.riskScore}/100</strong></span>
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => setCriticalAutoSuspendAlert(null)} className="bg-[#000000] border-2 border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white px-5 py-3 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all">
                                    Acknowledge Lockout
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Standard Threshold Banner */}
                    <AnimatePresence>
                        {highRiskThresholdAlert && !criticalAutoSuspendAlert && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="bg-rose-950/60 border-2 border-rose-500/80 text-rose-200 p-5 rounded-2xl shadow-[0_0_40px_rgba(244,63,94,0.3)] flex items-center justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="h-10 w-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0"><AlertOctagon className="h-6 w-6 animate-pulse" /></div>
                                    <div><h3 className="font-bold text-white text-sm">SECURITY ALARM: HIGH-RISK THRESHOLD REACHED / AI RECOMMENDATION</h3><p className="text-xs font-mono mt-1 leading-relaxed text-rose-300">{highRiskThresholdAlert.message}</p></div>
                                </div>
                                <button onClick={() => setHighRiskThresholdAlert(null)} className="bg-[#000000] border border-rose-500/40 text-rose-400 hover:bg-rose-500/20 px-3.5 py-2 rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors">Acknowledge & Dismiss</button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* General Status Notification */}
                    <AnimatePresence>
                        {status && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`p-4 rounded-xl text-xs font-mono border flex items-center justify-between ${status.type === 'error' ? 'bg-rose-950/40 border-rose-500/40 text-rose-300' : 'bg-[#111111] border-[#333333] text-emerald-400'}`}>
                                <div className="flex items-center gap-2.5">{status.type === 'error' ? <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" /> : <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />}<span>{status.msg}</span></div>
                                <button onClick={() => setStatus(null)} className="text-[#888888] hover:text-white">Dismiss</button>
                            </motion.div>
                        )}
                    </AnimatePresence>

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
                                        <input type="text" placeholder="Search IDs, Actions, IPs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#000000] border border-[#222222] rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white focus:border-white focus:outline-none transition-colors" />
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
                                                        <span className="font-mono text-[10px] text-amber-400 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                                                            <Cpu className="h-3 w-3 animate-pulse" /> AI AGENT BATCH
                                                        </span>
                                                    ) : (
                                                        <span className="font-mono text-[10px] text-[#888888] flex items-center gap-1.5 bg-[#000000] border border-[#1f1f1f] px-2 py-0.5 rounded">
                                                            <Clock className="h-3 w-3" /> {new Date(log.createdAt).toLocaleString()}
                                                        </span>
                                                    )}
                                                    
                                                    <span className="font-mono text-xs font-bold text-white">{log.action}</span>
                                                    
                                                    {/* FEATURE 10 & OTHER BADGES */}
                                                    {log.action === 'AI_AUTO_SUSPENSION' && <span className="text-[9px] font-mono font-bold text-white bg-rose-600 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><ShieldBan className="h-3 w-3" /> AUTONOMOUS LOCKOUT EXECUTED</span>}
                                                    {log.action === 'GEO_LOCATION_BLOCK' && <span className="text-[9px] font-mono font-bold text-white bg-rose-600 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><Globe className="h-3 w-3" /> GEO-BLOCKED</span>}
                                                    {log.acknowledgedTerms && <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Terms Signed</span>}
                                                    {log.isOutOfHours && <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1 animate-pulse"><Moon className="h-3 w-3" /> Out of Hours</span>}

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

                    {/* TAB 2: PERSONNEL ROSTER & RISK MONITORING */}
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
                                                        {emp.riskScore >= 70 && (
                                                            <span className="bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[9px] px-1.5 py-0.5 rounded uppercase font-bold animate-pulse">
                                                                HIGH RISK
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[#666666] text-[11px]">{emp.email}</div>
                                                </td>
                                                <td className="p-4 text-[#aaaaaa]">{emp.branchCode}</td>
                                                <td className="p-4">
                                                    <select 
                                                        value={emp.role} 
                                                        onChange={(e) => handleRoleChange(emp._id, e.target.value)}
                                                        disabled={emp.role === 'SUPER_ADMIN' && user?.role !== 'SUPER_ADMIN'}
                                                        className="bg-[#000000] border border-[#222222] rounded px-2.5 py-1 text-white text-[11px] font-mono focus:outline-none focus:border-white cursor-pointer disabled:opacity-50"
                                                    >
                                                        <option value="EMPLOYEE">EMPLOYEE</option>
                                                        <option value="BRANCH_MANAGER">BRANCH MANAGER</option>
                                                        <option value="SOC_ADMIN">SOC ADMIN</option>
                                                        {user?.role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">SUPER ADMIN</option>}
                                                    </select>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-16 bg-[#1a1a1a] h-1.5 rounded-full overflow-hidden">
                                                            <div 
                                                                className={`h-full ${emp.riskScore >= 70 ? 'bg-rose-500' : emp.riskScore >= 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                                style={{ width: `${emp.riskScore}%` }}
                                                            ></div>
                                                        </div>
                                                        <span className={`font-bold ${emp.riskScore >= 70 ? 'text-rose-400' : emp.riskScore >= 40 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                            {emp.riskScore}/100
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${emp.accountStatus === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/15 text-rose-400 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]'}`}>
                                                        {isAutoSuspended ? 'AI LOCKED' : emp.accountStatus}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-right space-x-2">
                                                    <button 
                                                        onClick={() => handleSuspendToggle(emp._id)} 
                                                        disabled={emp.role === 'SUPER_ADMIN' || (isAutoSuspended && user?.role !== 'SUPER_ADMIN')}
                                                        className={`px-2.5 py-1 rounded border text-xs font-mono transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${emp.accountStatus === 'ACTIVE' ? 'bg-[#111111] border-[#222222] hover:border-amber-500 text-amber-400' : 'bg-emerald-600 text-white hover:bg-emerald-500 font-bold shadow-md'}`}
                                                        title={isAutoSuspended && user?.role !== 'SUPER_ADMIN' ? 'Only Super Admin can unlock AI Suspended accounts' : ''}
                                                    >
                                                        {emp.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDeleteEmployee(emp._id, emp.name)} 
                                                        disabled={emp.role === 'SUPER_ADMIN'}
                                                        className="p-1 rounded text-rose-400 hover:bg-rose-500/10 transition-colors inline-flex items-center cursor-pointer disabled:opacity-30"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* TAB 3: ACCESS REQUESTS QUEUE */}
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