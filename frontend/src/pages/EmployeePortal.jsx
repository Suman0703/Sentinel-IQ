import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Terminal, ShieldCheck, Download, AlertTriangle, CheckCircle, Clock, X, FileText, Globe, Moon, UserPlus } from 'lucide-react';

export default function EmployeePortal() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [accountNum, setAccountNum] = useState('');
    const [reason, setReason] = useState('');
    const [status, setStatus] = useState(null);
    const [myLogs, setMyLogs] = useState([]);
    const [currentTrustScore, setCurrentTrustScore] = useState(user?.trustScore || 100);
    
    // Time Control State
    const [simulatedHour, setSimulatedHour] = useState(10); 
    const [showTimeModal, setShowTimeModal] = useState(false);
    const [pendingActionData, setPendingActionData] = useState(null);
    const [timeReason, setTimeReason] = useState('');
    const [timeAcknowledged, setTimeAcknowledged] = useState(false);

    // Export Modal State
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [downloadReason, setDownloadReason] = useState('');
    const [termsAccepted, setTermsAccepted] = useState(false);

    // FEATURE 12: Customer Onboarding State
    const [showOnboardModal, setShowOnboardModal] = useState(false);
    const [newCustomer, setNewCustomer] = useState({ name: '', email: '', accountNumber: '', pin: '', currentBalance: '', governmentId: '' });

    const fetchMyLogs = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/logs/me');
            setMyLogs(res.data);
            if (res.data.length > 0 && res.data[0].userId) {
                setCurrentTrustScore(res.data[0].userId.trustScore);
            }
        } catch (err) { console.error(err); }
    };

    useEffect(() => { fetchMyLogs(); }, []);

    useEffect(() => {
        const socket = io('http://localhost:5000');
        socket.on('accessUpdate', (updatedLog) => {
            if (updatedLog.userId === user?._id || updatedLog.userId?._id === user?._id) {
                setStatus({ type: updatedLog.status === 'APPROVED' ? 'success' : 'error', msg: `Clearance for ${updatedLog.action} was ${updatedLog.status} by SOC Command!` });
                fetchMyLogs();
            }
        });
        socket.on('forceLogout', (data) => {
            if (data.userId === user?._id || data.userId === user?._id?.toString()) {
                logout(); navigate('/login'); 
            }
        });
        return () => socket.disconnect();
    }, [user, logout, navigate]);

    const dispatchAction = async (payload) => {
        try {
            const res = await axios.post('http://localhost:5000/api/logs/track', { ...payload, simulatedHour });
            fetchMyLogs();
            if (res.data.status === 'BLOCKED') {
                setStatus({ type: 'error', msg: `🚨 BLOCKED: ${res.data.aiExplanation}` });
            } else {
                setStatus({ type: 'success', msg: `Action executed. Telemetry logged to SOC.` });
            }
            return res.data;
        } catch (err) {
            if (err.response?.data?.code === 'OUT_OF_HOURS_PROMPT_REQUIRED') {
                setPendingActionData(payload); setShowTimeModal(true);
            } else {
                setStatus({ type: 'error', msg: 'Execution failed or connection error.' });
            }
            return null;
        }
    };

    const executeOutOfHoursAction = async () => {
        if (!timeAcknowledged || !timeReason) return;
        const payload = { ...pendingActionData, reason: timeReason, outOfHoursAcknowledged: true };
        setShowTimeModal(false);
        await dispatchAction(payload);
        setTimeReason(''); setTimeAcknowledged(false); setPendingActionData(null);
    };

    const handleCheckBalance = async () => {
        if (!accountNum) return setStatus({ type: 'error', msg: 'Enter Target Account Number' });
        await dispatchAction({ action: 'VIEW_ACCOUNT_BALANCE', targetAccountId: accountNum, reason: reason || 'Routine query' });
    };

    const handleSensitiveLoan = async () => {
        if (!accountNum) return setStatus({ type: 'error', msg: 'Enter Target Account Number' });
        await dispatchAction({ action: 'APPROVE_LOAN', targetAccountId: accountNum, reason: reason || 'Processing loan file' });
    };

    const executeDataDownload = async () => {
        if (!accountNum || !downloadReason || !termsAccepted) return;
        
        try {
            const res = await axios.get(`http://localhost:5000/api/customers`);
            const target = res.data.find(c => c.accountNumber === accountNum);
            if (!target) {
                setStatus({ type: 'error', msg: 'Invalid Account Number.' });
                setShowDownloadModal(false);
                return;
            }

            const logRes = await axios.post('http://localhost:5000/api/logs/track', { 
                action: 'EXPORT_KYC_DOCS', targetAccountId: target.customerId, 
                reason: downloadReason, acknowledgedTerms: termsAccepted, simulatedHour 
            });
            
            fetchMyLogs();
            
            if (logRes.data.status === 'BLOCKED') {
                setStatus({ type: 'error', msg: `🚨 BLOCKED: ${logRes.data.aiExplanation}` });
            } else {
                // Feature 13: Reveal the watermark in the success message!
                const fileId = logRes.data.fileTrackingId ? ` Watermarked with Tracking UUID: ${logRes.data.fileTrackingId.split('-')[0]}...` : '';
                setStatus({ type: 'success', msg: `Data export authorized.${fileId}` });
            }

            setShowDownloadModal(false);
            setDownloadReason('');
            setTermsAccepted(false);
        } catch (err) {
            if (err.response?.data?.code === 'OUT_OF_HOURS_PROMPT_REQUIRED') {
                setPendingActionData({ action: 'EXPORT_KYC_DOCS', targetAccountId: accountNum, reason: downloadReason, acknowledgedTerms: termsAccepted }); 
                setShowDownloadModal(false);
                setShowTimeModal(true);
            } else {
                setStatus({ type: 'error', msg: 'Execution failed or connection error.' });
                setShowDownloadModal(false);
            }
        }
    };

    const handleHoneytokenTrap = async () => {
        await dispatchAction({ action: 'VIEW_SENSITIVE_DATA', targetAccountId: 'CUST-0001-VIP', reason: 'Unverified attempt' });
    };

    const handleVPNAnomaly = async () => {
        await dispatchAction({ 
            action: 'VIEW_ACCOUNT_BALANCE', targetAccountId: 'CUST-8821', reason: 'Access via VPN',
            simulatedIp: '194.55.201.88', simulatedDevice: 'Tor Browser / Kali Linux'
        });
    };

    // FEATURE 12: Execute Customer Onboarding
    const handleOnboardCustomer = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post('http://localhost:5000/api/customers', newCustomer);
            setStatus({ type: 'success', msg: `Customer '${newCustomer.name}' registered successfully with ID: ${res.data.customerId}` });
            setShowOnboardModal(false);
            setNewCustomer({ name: '', email: '', accountNumber: '', pin: '', currentBalance: '', governmentId: '' });
            fetchMyLogs(); // Refresh logs to show the onboarding action
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.message || 'Failed to onboard customer.' });
        }
    };

    return (
        <div className="min-h-screen bg-[#000000] text-[#ededed] flex font-sans vercel-grid relative overflow-hidden selection:bg-white selection:text-black">
            <aside className="w-64 bg-[#050505]/90 backdrop-blur-xl border-r border-[#1a1a1a] flex flex-col justify-between shrink-0 z-20">
                <div className="p-6 border-b border-[#1a1a1a]">
                    <div className="flex items-center gap-2.5">
                        <Terminal className="h-6 w-6 text-white" />
                        <div><span className="font-semibold text-sm tracking-tight text-white block">STAFF PORTAL</span><span className="text-[10px] text-[#888888] font-mono">NODE: {user?.branchCode}</span></div>
                    </div>
                </div>
                <div className="p-4 border-t border-[#1a1a1a]">
                    <button onClick={() => { logout(); navigate('/login'); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono text-[#888888] hover:text-rose-400 rounded-lg transition-colors cursor-pointer"><LogOut className="h-4 w-4" /> Disconnect Session</button>
                </div>
            </aside>

            <main className="flex-1 p-8 overflow-y-auto space-y-6 relative z-10">
                <header className="flex justify-between items-center border-b border-[#1a1a1a] pb-6">
                    <div>
                        <h1 className="text-xl font-semibold text-white">Personnel Operational Gateway</h1>
                        <p className="text-xs text-[#888888] font-mono mt-0.5">Staff: <strong className="text-white">{user?.name}</strong> | Trust Score: <span className={`font-bold ${currentTrustScore >= 80 ? 'text-emerald-400' : 'text-rose-400'}`}>{currentTrustScore}/100</span></p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <Clock className={`h-4 w-4 ${simulatedHour >= 8 && simulatedHour < 17 ? 'text-[#888888]' : 'text-amber-400 animate-pulse'}`} />
                            <select 
                                value={simulatedHour} 
                                onChange={(e) => setSimulatedHour(Number(e.target.value))}
                                className={`bg-[#000000] border rounded-lg px-3 py-1.5 text-xs font-mono font-bold transition-colors cursor-pointer ${simulatedHour >= 8 && simulatedHour < 17 ? 'border-[#222222] text-white' : 'border-amber-500/50 text-amber-400'}`}
                            >
                                <option value={10}>10:00 AM (Standard Hours)</option>
                                <option value={23}>11:00 PM (Out-of-Hours Alert)</option>
                            </select>
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111111] border border-[#222222] text-xs font-mono text-emerald-400"><ShieldCheck className="h-4 w-4" /> SECURE</div>
                    </div>
                </header>

                <AnimatePresence>
                    {status && (
                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`p-4 rounded-xl text-xs font-mono border flex items-center justify-between ${status.type === 'error' ? 'bg-rose-950/40 border-rose-500/40 text-rose-300' : 'bg-[#111111] border-[#333333] text-emerald-400'}`}>
                            <div className="flex items-center gap-2.5">{status.type === 'error' ? <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" /> : <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />}<span>{status.msg}</span></div>
                            <button onClick={() => setStatus(null)} className="text-[#888888] hover:text-white">Dismiss</button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-2xl space-y-4 font-mono">
                    <h3 className="text-sm font-semibold text-white">Security Telemetry Action Simulators</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div><label className="block text-[#888888] mb-1">Target Account Number</label><input type="text" value={accountNum} onChange={e => setAccountNum(e.target.value)} placeholder="try: 9988776655" className="w-full bg-[#000000] border border-[#222222] rounded p-2.5 text-white focus:outline-none focus:border-white transition-colors" /></div>
                        <div><label className="block text-[#888888] mb-1">General Business Justification</label><input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="Routine check..." className="w-full bg-[#000000] border border-[#222222] rounded p-2.5 text-white focus:outline-none focus:border-white transition-colors" /></div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 pt-2">
                        <button onClick={handleCheckBalance} className="bg-white text-black hover:bg-[#e5e5e5] font-bold py-3 rounded-lg text-xs transition-colors cursor-pointer text-center">1. Read Profile</button>
                        <button onClick={handleSensitiveLoan} className="bg-[#111111] border border-[#333333] hover:border-white text-white font-bold py-3 rounded-lg text-xs transition-colors cursor-pointer text-center">2. Approve Loan</button>
                        <button onClick={() => setShowDownloadModal(true)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"><Download className="h-4 w-4" /> 3. Export Data</button>
                        <button onClick={handleVPNAnomaly} className="bg-amber-600 text-white hover:bg-amber-500 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"><Globe className="h-4 w-4" /> 4. Unknown VPN</button>
                        <button onClick={handleHoneytokenTrap} className="bg-rose-600 text-white hover:bg-rose-500 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"><AlertTriangle className="h-4 w-4" /> 5. Honeytoken</button>
                        
                        {/* FEATURE 12 BUTTON */}
                        <button onClick={() => setShowOnboardModal(true)} className="bg-blue-600 text-white hover:bg-blue-500 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md">
                            <UserPlus className="h-4 w-4" /> 6. Onboard Customer
                        </button>
                    </div>
                </div>

                <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-2xl space-y-3 font-mono">
                    <h3 className="text-sm font-semibold text-white">Personal Telemetry History ({myLogs.length})</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                        {myLogs.map(log => (
                            <div key={log._id} className={`bg-[#000000] border p-3 rounded-lg flex justify-between items-center text-xs ${log.isAnomaly ? 'border-amber-500/40' : 'border-[#1a1a1a]'}`}>
                                <div className="flex items-center gap-2">
                                    <span className="text-[#888888]">[{new Date(log.createdAt).toLocaleTimeString()}]</span>
                                    <strong className="text-white">{log.action}</strong>
                                    <span className="text-[#888888]">({log.targetAccountId})</span>
                                    {log.aiExplanation.includes('Unrecognized IP') && <span className="ml-2 text-[9px] font-bold text-amber-400 uppercase tracking-widest animate-pulse">⚠️ Unknown IP</span>}
                                    {log.isOutOfHours && <span className="ml-2 text-[9px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded tracking-widest uppercase flex items-center gap-1"><Moon className="h-3 w-3"/> Out of Hours</span>}
                                </div>
                                <div className="flex items-center gap-3">
                                    {log.acknowledgedTerms && <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded tracking-widest uppercase">Terms Signed</span>}
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.status === 'APPROVED' || log.status === 'AUTO_APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>{log.status}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            {/* FEATURE 12: CUSTOMER ONBOARDING MODAL */}
            <AnimatePresence>
                {showOnboardModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }} className="bg-[#0a0a0a] border border-[#222222] rounded-2xl p-6 w-full max-w-lg font-mono relative shadow-[0_0_50px_rgba(0,0,0,0.8)] border-t-4 border-t-blue-500">
                            <button onClick={() => setShowOnboardModal(false)} className="absolute top-4 right-4 text-[#888888] hover:text-white transition-colors"><X className="h-5 w-5"/></button>
                            <h3 className="text-white font-bold text-sm mb-1 flex items-center gap-2"><UserPlus className="h-5 w-5 text-blue-400"/> Register New Customer</h3>
                            <p className="text-[#aaaaaa] text-xs mb-5">Create a new customer profile. All onboarding actions are recorded in the audit ledger.</p>
                            
                            <form onSubmit={handleOnboardCustomer} className="space-y-3 text-xs">
                                <div><label className="block text-[#888888] mb-1">Full Legal Name</label><input required type="text" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} placeholder="e.g. Anjali Desai" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="block text-[#888888] mb-1">Email Address</label><input required type="email" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} placeholder="anjali@email.com" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                    <div><label className="block text-[#888888] mb-1">Account Number (10 Digits)</label><input required type="text" value={newCustomer.accountNumber} onChange={e => setNewCustomer({...newCustomer, accountNumber: e.target.value})} placeholder="1122334455" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="block text-[#888888] mb-1">4-Digit Auth PIN</label><input required type="text" maxLength="4" value={newCustomer.pin} onChange={e => setNewCustomer({...newCustomer, pin: e.target.value})} placeholder="1234" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                    <div><label className="block text-[#888888] mb-1">Initial Deposit (₹)</label><input required type="number" value={newCustomer.currentBalance} onChange={e => setNewCustomer({...newCustomer, currentBalance: e.target.value})} placeholder="50000" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                </div>
                                <div><label className="block text-[#888888] mb-1">Government ID / Tax ID</label><input type="text" value={newCustomer.governmentId} onChange={e => setNewCustomer({...newCustomer, governmentId: e.target.value})} placeholder="(Optional) Encrypted securely on save" className="w-full bg-[#000000] border border-[#222222] rounded p-2 text-white focus:outline-none focus:border-blue-500" /></div>
                                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-lg mt-3 transition-colors cursor-pointer">Register Customer & Log Audit</button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Time Control Modal (Feature 7) */}
            <AnimatePresence>
                {showTimeModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }} className="bg-[#0a0a0a] border border-amber-500/30 rounded-2xl p-6 w-full max-w-lg font-mono relative shadow-[0_0_50px_rgba(245,158,11,0.15)]">
                            <button onClick={() => setShowTimeModal(false)} className="absolute top-4 right-4 text-[#888888] hover:text-white transition-colors"><X className="h-5 w-5"/></button>
                            <h3 className="text-white font-bold text-sm mb-1 flex items-center gap-2"><Moon className="h-5 w-5 text-amber-400"/> Restricted Out-of-Hours Access</h3>
                            <p className="text-[#aaaaaa] text-xs mb-5 leading-relaxed">You are attempting to access a sensitive system outside of your authorized working hours <strong className="text-white">(8:00 AM - 5:00 PM)</strong>. Security protocols require explicit justification.</p>
                            <div className="space-y-4 text-xs">
                                <div><label className="block text-amber-400 mb-1.5 uppercase tracking-widest text-[10px] font-bold">Explicit Emergency Justification</label><textarea value={timeReason} onChange={e => setTimeReason(e.target.value)} rows="3" placeholder="State urgent operational reason for out-of-hours access..." className="w-full bg-[#000000] border border-[#222222] rounded-lg p-2.5 text-white focus:border-amber-500 focus:outline-none transition-colors"></textarea></div>
                                <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 p-3.5 rounded-xl mt-2"><input type="checkbox" id="time-terms" checked={timeAcknowledged} onChange={(e) => setTimeAcknowledged(e.target.checked)} className="mt-0.5 accent-amber-500 w-4 h-4 cursor-pointer shrink-0" /><label htmlFor="time-terms" className="text-[#aaaaaa] text-[10px] leading-relaxed cursor-pointer select-none"><strong className="text-amber-400 uppercase tracking-widest block mb-1">Acknowledge Responsibility</strong>"I confirm that this access request is for an urgent, authorized business purpose outside standard hours. I understand that this activity triggers a security alert and will be heavily monitored by SOC Administration."</label></div>
                                <button onClick={executeOutOfHoursAction} disabled={!timeReason || !timeAcknowledged} className="w-full bg-amber-500 text-black font-bold py-3 rounded-lg mt-4 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-amber-400 transition-colors cursor-pointer">Acknowledge & Proceed</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Download Modal (Feature 5) */}
            <AnimatePresence>
                {showDownloadModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60] flex items-center justify-center p-4">
                        <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }} className="bg-[#0a0a0a] border border-[#222222] rounded-2xl p-6 w-full max-w-lg font-mono relative shadow-[0_0_50px_rgba(0,0,0,0.8)]">
                            <button onClick={() => setShowDownloadModal(false)} className="absolute top-4 right-4 text-[#888888] hover:text-white transition-colors"><X className="h-5 w-5"/></button>
                            <h3 className="text-white font-bold text-sm mb-1 flex items-center gap-2"><FileText className="h-4 w-4 text-emerald-400"/> Restricted Data Export</h3>
                            <p className="text-[#888888] text-xs mb-5">Mandatory legal clearance required for sensitive customer data exfiltration.</p>
                            <div className="space-y-4 text-xs">
                                <div><label className="block text-[#888888] mb-1.5 uppercase tracking-widest text-[10px] font-bold">Explicit Business Justification</label><textarea value={downloadReason} onChange={e => setDownloadReason(e.target.value)} rows="3" placeholder="State explicit reason for local data download..." className="w-full bg-[#000000] border border-[#222222] rounded-lg p-2.5 text-white focus:border-white focus:outline-none transition-colors"></textarea></div>
                                <div className="flex items-start gap-3 bg-[#111111] border border-[#222222] p-3.5 rounded-xl mt-2"><input type="checkbox" id="terms" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0" /><label htmlFor="terms" className="text-[#aaaaaa] text-[10px] leading-relaxed cursor-pointer select-none"><strong className="text-rose-400 uppercase tracking-widest block mb-1">Mandatory Acknowledgment</strong>"I confirm that this data download is for authorized business purposes, and I take full responsibility for the handling, security, and confidentiality of the downloaded data. I understand that this activity will be recorded and monitored."</label></div>
                                <button onClick={executeDataDownload} disabled={!accountNum || !downloadReason || !termsAccepted} className="w-full bg-white text-black font-bold py-3 rounded-lg mt-4 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#e5e5e5] transition-colors cursor-pointer">Digitally Sign & Export Data</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}