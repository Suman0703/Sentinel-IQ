import { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Lock, Eye, EyeOff, AlertTriangle, ArrowRight, ShieldAlert, LogOut, CheckCircle, Clock, User, Download, FileText } from 'lucide-react';

export default function CustomerPortal() {
    // Local Auth State for Customer
    const [customer, setCustomer] = useState(null);
    const [token, setToken] = useState('');
    
    // Login State
    const [accountNumber, setAccountNumber] = useState('9988776655');
    const [pin, setPin] = useState('1234');
    const [showPin, setShowPin] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    
    // Dashboard State
    const [logs, setLogs] = useState([]);
    const [reportLogId, setReportLogId] = useState(null);
    const [reportReason, setReportReason] = useState('');
    const [status, setStatus] = useState(null);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError(''); setLoading(true);
        try {
            const res = await axios.post('http://localhost:5000/api/customers/login', { accountNumber, pin });
            setToken(res.data.token);
            setCustomer(res.data);
            fetchCustomerLogs(res.data.token);
        } catch (err) {
            setError(err.response?.data?.message || 'Authentication failed.');
        } finally { setLoading(false); }
    };

    const handleLogout = () => {
        setCustomer(null); setToken(''); setLogs([]);
    };

    const fetchCustomerLogs = async (authToken) => {
        try {
            const res = await axios.get('http://localhost:5000/api/logs/customer/me', {
                headers: { Authorization: `Bearer ${authToken}` }
            });
            setLogs(res.data);
        } catch (err) { console.error(err); }
    };

    // Live Socket Connection for Real-Time Updates
    useEffect(() => {
        if (!customer) return;
        const socket = io('http://localhost:5000');
        socket.on('liveActivityStream', (newLog) => {
            if (newLog.targetAccountId === customer.customerId) {
                setLogs(prev => [newLog, ...prev]);
            }
        });
        return () => socket.disconnect();
    }, [customer]);

    const handleReportSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/logs/customer/report', 
                { logId: reportLogId, reason: reportReason },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setStatus({ type: 'success', msg: 'Report instantly escalated to Bank Security Command Center.' });
            setReportLogId(null);
            setReportReason('');
            fetchCustomerLogs(token);
            setTimeout(() => setStatus(null), 5000);
        } catch (err) {
            setStatus({ type: 'error', msg: 'Failed to submit report.' });
        }
    };

    if (!customer) {
        return (
            <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-4 vercel-grid relative overflow-hidden">
                <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] radial-glow pointer-events-none"></div>
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="bg-[#0a0a0a]/90 backdrop-blur-2xl border border-[#1f1f1f] rounded-2xl p-8 w-full max-w-md relative z-10 shadow-[0_0_50px_rgba(0,0,0,0.8)]">
                    <div className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-48 h-[1px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent"></div>
                    <div className="text-center mb-8 mt-2">
                        <div className="h-14 w-14 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-4 shadow-[0_0_25px_rgba(16,185,129,0.2)]">
                            <ShieldCheck className="h-7 w-7 text-emerald-400" />
                        </div>
                        <h1 className="text-xl font-bold tracking-tight text-white mb-1">Customer Transparency Portal</h1>
                        <p className="text-[#888888] text-[11px] font-mono leading-relaxed">Securely authenticate to view a real-time, immutable audit trail of bank personnel accessing your data.</p>
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-lg mb-6 text-[11px] font-mono flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-[10px] font-mono uppercase text-[#888888] mb-1.5">Account Number</label>
                            <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#000000] border border-[#222222] rounded-lg focus:outline-none focus:border-emerald-500 text-white text-xs font-mono transition-colors" required />
                        </div>
                        <div>
                            <label className="block text-[10px] font-mono uppercase text-[#888888] mb-1.5">4-Digit Secure PIN</label>
                            <div className="relative">
                                <input type={showPin ? "text" : "password"} maxLength="4" value={pin} onChange={(e) => setPin(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#000000] border border-[#222222] rounded-lg focus:outline-none focus:border-emerald-500 text-white text-xs font-mono pr-10 transition-colors tracking-widest" required />
                                <button type="button" onClick={() => setShowPin(!showPin)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] hover:text-white transition-colors">
                                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <button type="submit" disabled={loading} className="w-full flex justify-center items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-lg transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50 mt-2 text-xs cursor-pointer">
                            <Lock className="h-3.5 w-3.5" /> {loading ? 'Authenticating...' : 'View My Audit Trail'}
                        </button>
                    </form>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#000000] text-[#ededed] font-sans vercel-grid relative overflow-x-hidden selection:bg-white selection:text-black">
            <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] radial-glow pointer-events-none"></div>

            <nav className="border-b border-[#1a1a1a] bg-[#000000]/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-center text-emerald-400"><ShieldCheck className="h-5 w-5" /></div>
                        <div>
                            <h1 className="text-sm font-bold text-white">Transparency Portal</h1>
                            <p className="text-[9px] font-mono text-[#888888] uppercase tracking-widest">Protected by SentinelIQ</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="text-xs font-mono text-[#888888] hover:text-rose-400 flex items-center gap-2 transition-colors cursor-pointer">
                        <LogOut className="h-3.5 w-3.5" /> Secure Logout
                    </button>
                </div>
            </nav>

            <main className="max-w-5xl mx-auto px-6 py-8 relative z-10 space-y-8">
                <AnimatePresence>
                    {status && (
                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`p-4 rounded-xl text-xs font-mono border flex items-center justify-between ${status.type === 'error' ? 'bg-rose-950/40 border-rose-500/40 text-rose-300' : 'bg-emerald-950/20 border-emerald-500/40 text-emerald-400'}`}>
                            <div className="flex items-center gap-2.5"><CheckCircle className="h-4 w-4 shrink-0" /><span>{status.msg}</span></div>
                            <button onClick={() => setStatus(null)} className="text-[#888888] hover:text-white">Dismiss</button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Dashboard Header */}
                <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Welcome, {customer.name}</h2>
                        <p className="text-xs font-mono text-[#888888] mt-1.5 flex items-center gap-2">
                            <span>Account: ••••••{customer.accountNumber.slice(-4)}</span> | 
                            <span>ID: {customer.customerId}</span>
                        </p>
                    </div>
                    <div className="bg-[#000000] border border-[#222222] p-4 rounded-xl text-right shrink-0">
                        <p className="text-[10px] uppercase font-mono text-[#888888] mb-1 tracking-widest">Available Funds</p>
                        <p className="text-2xl font-black text-emerald-400">₹{customer.currentBalance.toLocaleString()}</p>
                    </div>
                </div>

                {/* Audit Trail Section */}
                <div>
                    <div className="flex justify-between items-end mb-4">
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2"><FileText className="h-5 w-5 text-blue-400" /> Immutable Access History</h3>
                            <p className="text-[11px] font-mono text-[#888888] mt-1">Every time a bank employee accesses your profile, it is recorded here.</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {logs.length === 0 ? (
                            <div className="text-center py-12 text-[#666666] font-mono text-xs border border-dashed border-[#222222] rounded-xl bg-[#0a0a0a]">No access records found. Your profile has not been queried recently.</div>
                        ) : (
                            logs.map(log => (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={log._id} className={`bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 hover:border-[#333333] transition-colors relative overflow-hidden ${log.action === 'CUSTOMER_REPORTED_BREACH' ? 'border-rose-500/40 bg-rose-950/10' : ''}`}>
                                    {log.action === 'CUSTOMER_REPORTED_BREACH' && <div className="absolute top-0 left-0 w-1 h-full bg-rose-500"></div>}
                                    
                                    <div className="flex flex-col md:flex-row justify-between gap-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2.5">
                                                <span className="font-mono text-[10px] text-[#888888] flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {new Date(log.createdAt).toLocaleString()}</span>
                                                <span className="font-mono text-xs font-bold text-white flex items-center gap-1.5">
                                                    {log.action === 'EXPORT_KYC_DOCS' ? <Download className="h-3.5 w-3.5 text-amber-400"/> : log.action === 'CUSTOMER_REPORTED_BREACH' ? <ShieldAlert className="h-3.5 w-3.5 text-rose-500" /> : <Activity className="h-3.5 w-3.5 text-blue-400"/>}
                                                    {log.action.replace(/_/g, ' ')}
                                                </span>
                                            </div>
                                            
                                            <div className="text-[11px] font-mono text-[#aaaaaa]">
                                                <strong className="text-white">Accessed By: </strong> 
                                                {log.userId?.name || 'Authorized Bank System'} ({log.userId?.role || 'SYSTEM'})
                                            </div>
                                            
                                            <div className="bg-[#000000] border border-[#1f1f1f] p-2.5 rounded-lg text-[10px] font-mono text-[#888888] inline-block">
                                                <strong className="text-[#cccccc]">Stated Reason: </strong> "{log.reason}"
                                            </div>
                                        </div>

                                        <div className="flex flex-col items-start md:items-end justify-between">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border uppercase tracking-widest ${log.status === 'APPROVED' || log.status === 'AUTO_APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : log.status === 'PENDING' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'}`}>
                                                Status: {log.status}
                                            </span>
                                            
                                            {/* Report Button */}
                                            {log.action !== 'CUSTOMER_REPORTED_BREACH' && (
                                                <button onClick={() => setReportLogId(log._id)} className="mt-4 text-[10px] font-mono font-bold text-rose-400 border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer">
                                                    <AlertTriangle className="h-3.5 w-3.5" /> Report as Suspicious
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Inline Reporting Form */}
                                    <AnimatePresence>
                                        {reportLogId === log._id && (
                                            <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} onSubmit={handleReportSubmit} className="mt-4 pt-4 border-t border-[#1f1f1f] overflow-hidden">
                                                <label className="block text-[10px] font-mono uppercase text-rose-400 font-bold mb-1.5">Why are you reporting this action?</label>
                                                <div className="flex gap-2">
                                                    <input required type="text" value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="e.g. I did not request a balance check today..." className="flex-1 bg-[#000000] border border-[#222222] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-rose-500" />
                                                    <button type="submit" className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer">Submit to SOC</button>
                                                    <button type="button" onClick={() => setReportLogId(null)} className="text-[#888888] hover:text-white text-[10px] font-mono uppercase px-2 cursor-pointer">Cancel</button>
                                                </div>
                                            </motion.form>
                                        )}
                                    </AnimatePresence>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}