
'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function ResetPassword() {
    const params = useParams();
    const router = useRouter();

    const token = params.token as string;

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (password.length < 8) {
            setError('Password must be at least 8 characters');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            const res = await api.post(
                `/auth/reset-password/${token}`,
                { password }
            );

            setMessage(res.data.message);

            setTimeout(() => {
                router.push('/login');
            }, 2000);

        } catch (err: any) {
            setError(
                err.response?.data?.error || 'Password reset failed'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-lg p-8">

                <h1 className="text-2xl font-bold text-white text-center">
                    Reset Password
                </h1>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">

                    <div>
                        <label className="block text-sm text-neutral-300 mb-2">
                            New Password
                        </label>

                        <input
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full px-3 py-2 rounded-md bg-neutral-800 border border-neutral-700 text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-neutral-300 mb-2">
                            Confirm Password
                        </label>

                        <input
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            className="w-full px-3 py-2 rounded-md bg-neutral-800 border border-neutral-700 text-white"
                        />
                    </div>

                    {message && (
                        <p className="text-green-400 text-sm">{message}</p>
                    )}

                    {error && (
                        <p className="text-red-400 text-sm">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md disabled:opacity-50"
                    >
                        {loading ? 'Updating...' : 'Update Password'}
                    </button>

                </form>
            </div>
        </div>
    );
}
