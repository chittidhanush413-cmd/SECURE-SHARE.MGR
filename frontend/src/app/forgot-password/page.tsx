
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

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
                email,
            });

            setMessage(
                res.data.message ||
                'If the account exists, password reset instructions have been sent.'
            );
        } catch (err: any) {
            setError(
                err.response?.data?.error ||
                'Unable to process your request. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-lg p-8">

                <h1 className="text-3xl font-bold text-white text-center">
                    Forgot Password?
                </h1>

                <p className="text-neutral-400 text-center mt-3">
                    Enter your registered email address to reset your password.
                </p>

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">

                    <div>
                        <label className="block text-sm text-neutral-300 mb-2">
                            Email address
                        </label>

                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your registered email"
                            className="w-full px-3 py-3 bg-neutral-800 border border-neutral-700 rounded-md text-white"
                        />
                    </div>

                    {message && (
                        <div className="text-green-400 bg-green-500/10 p-3 rounded-md text-sm">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="text-red-400 bg-red-500/10 p-3 rounded-md text-sm">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-md disabled:opacity-50"
                    >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>

                </form>

                <div className="text-center mt-6">
                    <Link
                        href="/login"
                        className="text-blue-500 hover:text-blue-400 text-sm"
                    >
                        Back to Login
                    </Link>
                </div>

            </div>
        </div>
    );
}
