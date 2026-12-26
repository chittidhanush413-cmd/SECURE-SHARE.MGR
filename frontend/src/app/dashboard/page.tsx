
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface SharedFile {
    _id?: string;
    id?: string;
    filename?: string;
    originalName?: string;
    name?: string;
    size?: number;
    createdAt?: string;
}

export default function Dashboard() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const [files, setFiles] = useState<SharedFile[]>([]);
    const [fetching, setFetching] = useState(false);
    const [error, setError] = useState('');

    const fetchFiles = useCallback(async () => {
        setFetching(true);
        setError('');

        try {
            const response = await api.get('/files');

            const result = response.data;

            const fileList = Array.isArray(result)
                ? result
                : Array.isArray(result.files)
                    ? result.files
                    : [];

            setFiles(fileList);

        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to load files. Please try again.'
            );
        } finally {
            setFetching(false);
        }
    }, []);

    useEffect(() => {
        if (loading) return;

        if (!user) {
            router.replace('/login');
            return;
        }

        fetchFiles();
    }, [user, loading, router, fetchFiles]);

    const handleLogout = () => {
        logout();
        router.replace('/login');
    };

    const formatSize = (size?: number) => {
        if (size == null || !Number.isFinite(size)) {
            return '—';
        }

        if (size < 1024) {
            return `${size} B`;
        }

        if (size < 1024 * 1024) {
            return `${(size / 1024).toFixed(2)} KB`;
        }

        return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    };

    if (loading || !user) {
        return (
            <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
                <p className="text-white">Loading...</p>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            <header className="border-b border-neutral-800 bg-neutral-900">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">

                    <h1 className="text-2xl font-bold text-blue-500">
                        Secure Share
                    </h1>

                    <button
                        onClick={handleLogout}
                        className="rounded-md bg-red-600 px-4 py-2 hover:bg-red-700"
                    >
                        Logout
                    </button>

                </div>
            </header>

            <section className="max-w-6xl mx-auto px-6 py-10">

                <div className="mb-8">
                    <h2 className="text-3xl font-bold">
                        Welcome, {user.username || user.email}
                    </h2>

                    <p className="mt-2 text-neutral-400">
                        Manage your securely shared files.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">

                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <p className="text-neutral-400">
                            Total files
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {files.length}
                        </p>
                    </div>

                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <p className="text-neutral-400">
                            Account
                        </p>

                        <p className="mt-2 text-lg font-semibold break-all">
                            {user.email}
                        </p>
                    </div>

                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">

                    <div className="flex items-center justify-between gap-4 mb-6">

                        <h3 className="text-xl font-semibold">
                            My Files
                        </h3>

                        <button
                            onClick={fetchFiles}
                            disabled={fetching}
                            className="rounded-md bg-blue-600 px-4 py-2 hover:bg-blue-700 disabled:opacity-50"
                        >
                            {fetching ? 'Loading...' : 'Refresh'}
                        </button>

                    </div>

                    {error && (
                        <p className="mb-4 rounded-md bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    {fetching && files.length === 0 ? (
                        <p className="text-neutral-400">
                            Loading your files...
                        </p>
                    ) : files.length === 0 ? (
                        <p className="text-neutral-400">
                            No files found in your account.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full text-left">

                                <thead>
                                    <tr className="border-b border-neutral-700 text-neutral-400">
                                        <th className="py-3 pr-4">
                                            File name
                                        </th>

                                        <th className="py-3 pr-4">
                                            Size
                                        </th>

                                        <th className="py-3">
                                            Uploaded
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {files.map((file, index) => (
                                        <tr
                                            key={file._id || file.id || index}
                                            className="border-b border-neutral-800"
                                        >
                                            <td className="py-4 pr-4">
                                                {file.originalName ||
                                                    file.filename ||
                                                    file.name ||
                                                    'Unnamed file'}
                                            </td>

                                            <td className="py-4 pr-4 text-neutral-400">
                                                {formatSize(file.size)}
                                            </td>

                                            <td className="py-4 text-neutral-400">
                                                {file.createdAt
                                                    ? new Date(file.createdAt).toLocaleDateString()
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>

                        </div>
                    )}

                </div>

            </section>
        </main>
    );
}
