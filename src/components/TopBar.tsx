import { RotateCcw } from "lucide-react";

export type ActiveView = "chat" | "database" | "severity-guide";

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onNewConversation: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  onNewConversation,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView("chat")}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F4C81]"
        >
          DượcLâmSàng
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onSelectView("chat")}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === "chat"
                ? "border-[#0F4C81] text-slate-900 font-semibold"
                : "border-transparent hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            Hội thoại Dược sĩ
          </button>
          <button
            type="button"
            onClick={() => onSelectView("database")}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === "database"
                ? "border-[#0F4C81] text-slate-900 font-semibold"
                : "border-transparent hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            Tra cứu chuyên luận
          </button>
          <button
            type="button"
            onClick={() => onSelectView("severity-guide")}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === "severity-guide"
                ? "border-[#0F4C81] text-slate-900 font-semibold"
                : "border-transparent hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            Phân tầng mức độ
          </button>
        </nav>

        {/* Zone 3: Single primary session reset button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cuộc trò chuyện mới</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Điều hướng di động"
        className="flex md:hidden items-center gap-4 border-t border-slate-100 px-4 py-2 overflow-x-auto text-xs font-medium text-slate-600"
      >
        <button
          type="button"
          onClick={() => onSelectView("chat")}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 ${
            activeView === "chat"
              ? "border-[#0F4C81] text-slate-900 font-semibold"
              : "border-transparent"
          }`}
        >
          Hội thoại Dược sĩ
        </button>
        <button
          type="button"
          onClick={() => onSelectView("database")}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 ${
            activeView === "database"
              ? "border-[#0F4C81] text-slate-900 font-semibold"
              : "border-transparent"
          }`}
        >
          Tra cứu chuyên luận
        </button>
        <button
          type="button"
          onClick={() => onSelectView("severity-guide")}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 ${
            activeView === "severity-guide"
              ? "border-[#0F4C81] text-slate-900 font-semibold"
              : "border-transparent"
          }`}
        >
          Phân tầng mức độ
        </button>
      </nav>
    </header>
  );
}
