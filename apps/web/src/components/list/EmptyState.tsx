import { Layers } from "lucide-react";

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="p-12 flex flex-col items-center justify-center text-center opacity-40">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
        <Layers className="w-6 h-6" />
      </div>
      <p className="text-xs font-medium uppercase tracking-widest">{message}</p>
    </div>
  );
}
