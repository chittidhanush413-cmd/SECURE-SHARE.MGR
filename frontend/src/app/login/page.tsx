
'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import {
    UserRound,
    LockKeyhole,
    Mail,
    ShieldCheck
} from 'lucide-react';

export default function Login() {
    const router = useRouter();
    const { login } = useAuth();

    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    const [username, setUsername] = useState('');
    const [registerEmail, setRegisterEmail] = useState('');
    const [registerPassword, setRegisterPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loginError, setLoginError] = useState('');
    const [registerError, setRegisterError] = useState('');
    const [registerMessage, setRegisterMessage] = useState('');

    const [loginLoading, setLoginLoading] = useState(false);
    const [registerLoading, setRegisterLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoginLoading(true);
        setLoginError('');

        try {
            const res = await api.post('/auth/login', {
                email: loginEmail,
                password: loginPassword
            });

            if (!res.data.token) {
                throw new Error('Login token was not received');
            }

            const user = res.data.user || {
                id: res.data.userId,
                email: res.data.email,
                username: res.data.username
            };

            login(res.data.token, user);
            router.replace('/dashboard');

        } catch (err: any) {
            setLoginError(
                err.response?.data?.error ||
                err.response?.data?.message ||
                err.message ||
                'Login failed. Please try again.'
            );
        } finally {
            setLoginLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setRegisterError('');
        setRegisterMessage('');

        if (registerPassword.length < 8) {
            setRegisterError('Password must be at least 8 characters.');
            return;
        }

        if (registerPassword !== confirmPassword) {
            setRegisterError('Passwords do not match.');
            return;
        }

        setRegisterLoading(true);

        try {
            await api.post('/auth/register', {
                username,
                email: registerEmail,
                password: registerPassword
            });

            setRegisterMessage('Account created successfully! Please log in.');

            setLoginEmail(registerEmail);
            setLoginPassword('');

            setUsername('');
            setRegisterEmail('');
            setRegisterPassword('');
            setConfirmPassword('');

        } catch (err: any) {
            setRegisterError(
                err.response?.data?.error ||
                err.response?.data?.message ||
                'Registration failed. Please try again.'
            );
        } finally {
            setRegisterLoading(false);
        }
    };

    const inputClass =
        'w-full min-w-0 bg-white text-slate-700 placeholder-sky-600/70 ' +
        'px-4 py-4 outline-none focus:ring-2 focus:ring-sky-400';

    const iconClass =
        'bg-white/80 text-sky-600 px-4 flex items-center justify-center';

    return (
        <main className="min-h-screen bg-gradient-to-br from-sky-400 via-cyan-600 to-blue-700 flex items-center justify-center px-4 py-12">

            <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* LOGIN PANEL */}
                <section className="relative bg-white/25 backdrop-blur-xl border border-white/30 rounded-[35px] shadow-2xl px-6 sm:px-10 py-10 sm:py-14">

                    <div className="flex justify-center -mt-20 mb-8">
                        <div className="w-32 h-32 rounded-full bg-blue-700 border-8 border-sky-400/50 flex items-center justify-center shadow-xl">
                            <UserRound size={75} className="text-white" strokeWidth={1.5} />
                        </div>
                    </div>

                    <h1 className="text-center text-4xl font-light tracking-widest text-white mb-10">
                        LOGIN
                    </h1>

                    <form onSubmit={handleLogin} className="space-y-7">

                        {loginError && (
                            <div className="rounded-lg bg-red-100 text-red-700 p-3 text-sm">
                                {loginError}
                            </div>
                        )}

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <Mail size={22} />
                            </div>
                            <input
                                type="email"
                                required
                                value={loginEmail}
                                onChange={(e) => setLoginEmail(e.target.value)}
                                placeholder="Email address"
                                className={inputClass}
                            />
                        </div>

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <LockKeyhole size={22} />
                            </div>
                            <input
                                type="password"
                                required
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                placeholder="Password"
                                className={inputClass}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loginLoading}
                            className="block mx-auto w-60 max-w-full rounded-full bg-sky-700 hover:bg-blue-900 text-white py-4 tracking-widest font-medium transition disabled:opacity-50"
                        >
                            {loginLoading ? 'PLEASE WAIT...' : 'LOGIN'}
                        </button>

                    </form>

                    <p className="text-center text-white/90 text-sm mt-8">
                        Secure login to your account
                    </p>
                </section>

                {/* SIGN UP PANEL */}
                <section className="bg-white/25 backdrop-blur-xl border border-white/30 rounded-[35px] shadow-2xl px-6 sm:px-10 py-10">

                    <div className="flex items-center justify-center gap-3 mb-8">
                        <ShieldCheck size={34} className="text-white" />
                        <h2 className="text-4xl font-light tracking-widest text-white">
                            SIGN UP
                        </h2>
                    </div>

                    <form onSubmit={handleRegister} className="space-y-5">

                        {registerError && (
                            <div className="rounded-lg bg-red-100 text-red-700 p-3 text-sm">
                                {registerError}
                            </div>
                        )}

                        {registerMessage && (
                            <div className="rounded-lg bg-green-100 text-green-800 p-3 text-sm">
                                {registerMessage}
                            </div>
                        )}

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <UserRound size={22} />
                            </div>
                            <input
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username"
                                className={inputClass}
                            />
                        </div>

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <Mail size={22} />
                            </div>
                            <input
                                type="email"
                                required
                                value={registerEmail}
                                onChange={(e) => setRegisterEmail(e.target.value)}
                                placeholder="Email address"
                                className={inputClass}
                            />
                        </div>

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <LockKeyhole size={22} />
                            </div>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={registerPassword}
                                onChange={(e) => setRegisterPassword(e.target.value)}
                                placeholder="Password (minimum 8 characters)"
                                className={inputClass}
                            />
                        </div>

                        <div className="flex h-14 shadow-sm">
                            <div className={iconClass}>
                                <LockKeyhole size={22} />
                            </div>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm password"
                                className={inputClass}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={registerLoading}
                            className="block mx-auto w-60 max-w-full rounded-full bg-sky-700 hover:bg-blue-900 text-white py-4 tracking-widest font-medium transition disabled:opacity-50"
                        >
                            {registerLoading ? 'CREATING...' : 'CREATE ACCOUNT'}
                        </button>

                    </form>

                    <p className="text-center text-white/90 text-sm mt-7">
                        Already have an account? Use the Login panel.
                    </p>
                </section>

            </div>
        </main>
    );
}
