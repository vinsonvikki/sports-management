export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-slate-100">
      <div className="max-w-sm space-y-4">
        <h1 className="text-3xl font-semibold">You are offline</h1>
        <p className="text-sm text-slate-300">
          Badminton Hub is still available for browsing cached data. Reconnect to sync new attendance and payment updates.
        </p>
        <p className="text-xs text-slate-500">Last synced data is shown in the app when you regain connectivity.</p>
      </div>
    </main>
  );
}
