import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { ShieldAlert, Lock, Eye, EyeOff, AlertTriangle, ArrowRight, Terminal, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Login() {
    const [email, setEmail] = useState('admin@bank.com');
    const [password, setPassword] = useState('password123');
    
    // FEATURE 10: Geo-Location Simulator State
    const [simulatedCountry, setSimulatedCountry] = useState('India');
    
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const fillDemoCredentials = (roleEmail) => {
        setEmail(roleEmail);
        setPassword('password123');
        setError('');
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        // Assign fake IPs based on the simulated country
        let simulatedIp = '127.0.0.1';
        if (simulatedCountry === 'Russia') simulatedIp = '194.55.201.88';
        if (simulatedCountry === 'North Korea') simulatedIp = '175.45.176.10';
        if (simulatedCountry === 'USA') simulatedIp = '104.16.248.1';

        try {
            const res = await axios.post('http://localhost:5000/api/auth/login', { 
                email, password, simulatedCountry, simulatedIp 
            });
            login(res.data);
            navigate(res.data.role === 'SOC_ADMIN' || res.data.role === 'SUPER_ADMIN' ? '/soc' : '/employee');
        } catch (err) {
            setError(err.response?.data?.message || 'Authentication gateway connection failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-4 vercel-grid relative overflow-hidden selection:bg-white selection:text-black">
            <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] radial-glow pointer-events-none"></div>

            <motion.div 
                initial={{ opacity: 0, y: 15 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="bg-[#0a0a0a]/90 backdrop-blur-2xl border border-[#1f1f1f] rounded-2xl p-8 w-full max-w-md relative z-10 shadow-[0_0_50px_rgba(0,0,0,0.8)]"
            >
                <div className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-48 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent"></div>

                <div className="text-center mb-8 mt-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111111] border border-[#222222] text-[11px] font-mono text-[#888888] mb-4">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        ZERO-TRUST ARCHITECTURE v2.0
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-white flex items-center justify-center gap-2">
                        <Terminal className="h-6 w-6 text-white" /> SentinelIQ
                    </h1>
                    <p className="text-[#888888] text-xs mt-1.5 font-normal">Real-Time Insider Threat Telemetry Gateway</p>
                </div>

                <AnimatePresence>
                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                            className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3.5 rounded-xl mb-6 text-xs font-mono flex items-start gap-2.5 overflow-hidden"
                        >
                            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                            <div>
                                <p className="font-semibold text-rose-300">Authentication Blocked</p>
                                <p className="mt-0.5 text-[#aaaaaa] leading-relaxed">{error}</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="block text-[11px] font-mono uppercase text-[#888888] mb-1.5">Corporate Email</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#000000] border border-[#222222] rounded-lg focus:outline-none focus:border-white text-white text-xs font-mono transition-colors" required />
                    </div>

                    <div>
                        <label className="block text-[11px] font-mono uppercase text-[#888888] mb-1.5">Gateway Key</label>
                        <div className="relative">
                            <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#000000] border border-[#222222] rounded-lg focus:outline-none focus:border-white text-white text-xs font-mono pr-10 transition-colors" required />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] hover:text-white transition-colors">
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    {/* FEATURE 10: GEO-LOCATION SIMULATOR DROPDOWN */}
                    <div>
                        <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#888888] mb-1.5">
                            <Globe className="h-3.5 w-3.5" /> Geo-Location Origin (Simulator)
                        </label>
                        <select 
                            value={simulatedCountry} 
                            onChange={(e) => setSimulatedCountry(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-[#000000] border border-[#222222] rounded-lg focus:outline-none focus:border-white text-white text-xs font-mono transition-colors cursor-pointer"
                        >
                            <option value="India">📍 India (Allowed Headquarter)</option>
                            <option value="USA">📍 United States (Allowed Regional)</option>
                            <option value="Russia">🛑 Russia (Restricted Zone)</option>
                            <option value="North Korea">🛑 North Korea (Sanctioned Zone)</option>
                        </select>
                    </div>

                    <motion.button 
                        whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                        type="submit" disabled={loading} 
                        className="w-full flex justify-center items-center gap-2 bg-white text-black hover:bg-[#e5e5e5] font-medium py-2.5 px-4 rounded-lg transition-all disabled:opacity-50 mt-2 cursor-pointer text-xs"
                    >
                        <Lock className="h-3.5 w-3.5" /> {loading ? 'Verifying Cryptographic Tokens...' : 'Establish Session'} <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                </form>

                <div className="mt-8 pt-6 border-t border-[#1f1f1f]">
                    <p className="text-[10px] font-mono text-[#666666] uppercase text-center mb-3">⚡ Preset Identifiers</p>
                    <div className="grid grid-cols-2 gap-2.5">
                        <button type="button" onClick={() => fillDemoCredentials('admin@bank.com')} className={`p-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${email === 'admin@bank.com' ? 'bg-[#111111] border-white text-white' : 'bg-[#000000] border-[#1f1f1f] text-[#888888] hover:border-[#333333]'}`}>
                            <span>SOC Admin</span>
                        </button>
                        <button type="button" onClick={() => fillDemoCredentials('employee@bank.com')} className={`p-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${email === 'employee@bank.com' ? 'bg-[#111111] border-white text-white' : 'bg-[#000000] border-[#1f1f1f] text-[#888888] hover:border-[#333333]'}`}>
                            <span>Banking Staff</span>
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}