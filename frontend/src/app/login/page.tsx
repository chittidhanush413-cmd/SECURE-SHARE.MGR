
'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await api.post('/auth/login', {
                email,
                password,
            });

            const user = res.data.user || {
                id: res.data.userId,
                email: res.data.email,
                username: res.data.username,
            };

            if (!res.data.token) {
                throw new Error('Login token was not received');
            }

            login(res.data.token, user);
            router.replace('/dashboard');

        } catch (err: any) {
            setError(
                err.response?.data?.error ||
                err.message ||
                'Login failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-white">
                    Secure Share
                </h2>
                <p className="mt-2 text-center text-sm text-neutral-400">
                    Sign in to your account
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-neutral-900 py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-neutral-800">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="text-red-500 text-sm bg-red-500/10 p-3 rounded-md">
                                {error}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-neutral-300">
                                Email address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                className="mt-1 block w-full px-3 py-2 border border-neutral-700 bg-neutral-800 rounded-md text-white"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-neutral-300">
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                className="mt-1 block w-full px-3 py-2 border border-neutral-700 bg-neutral-800 rounded-md text-white"
                            />
                        </div>

                        <div className="text-right">
                            <Link
                                href="/forgot-password"
                                className="text-sm font-medium text-blue-500 hover:text-blue-400"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading ? 'Signing in...' : 'Sign in'}
                        </button>
                    </form>

                    <div className="mt-6 text-center text-sm text-neutral-400">
                        Don't have an account?{' '}
                        <Link
                            href="/register"
                            className="font-medium text-blue-500 hover:text-blue-400"
                        >
                            Register
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
