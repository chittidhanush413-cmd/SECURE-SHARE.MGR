
'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');

        try {
            const res = await api.post('/auth/forgot-password', {
                email
            });

            setMessage(res.data.message);
        } catch (err: any) {
            setError(
                err.response?.data?.error || 'Unable to send reset link'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-lg p-8">

                <h1 className="text-2xl font-bold text-white text-center">
                    Forgot Password?
                </h1>

                <p className="text-neutral-400 text-sm text-center mt-3">
                    Enter your registered email address to receive a password reset link.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">

                    <div>
                        <label className="block text-sm text-neutral-300 mb-2">
                            Email Address
                        </label>

                        <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="w-full px-3 py-2 rounded-md bg-neutral-800 border border-neutral-700 text-white"
                        />
                    </div>

                    {message && (
                        <p className="text-green-400 text-sm">
                            {message}
                        </p>
                    )}

                    {error && (
                        <p className="text-red-400 text-sm">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md disabled:opacity-50"
                    >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>

                </form>

                <div className="text-center mt-6">
                    <Link
                        href="/login"
                        className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                        Back to Login
                    </Link>
                </div>

            </div>
        </div>
    );
}
