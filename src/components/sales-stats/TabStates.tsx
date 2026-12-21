export function TabSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-24 rounded-2xl bg-dark-800/40" />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-dark-800/40" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-dark-800/40" />
        <div className="h-64 rounded-2xl bg-dark-800/40" />
      </div>
    </div>
  );
}

export function TabError({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-error-500/30 bg-error-500/10 px-4 py-10 text-center text-sm text-error-300">
      {message}
    </div>
  );
}
