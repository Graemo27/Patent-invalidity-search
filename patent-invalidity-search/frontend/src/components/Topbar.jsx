export default function Topbar() {
  return (
    <header className="flex items-center justify-between px-8 py-4 bg-bg-1 w-full">
      <div className="h-7 flex items-center">
        <span className="text-xl font-bold tracking-tight text-fg-1">you.com</span>
      </div>
      <div className="flex gap-2 items-center">
        <button className="h-[38px] px-4 rounded-full text-sm font-semibold text-fg-1">
          Pricing
        </button>
        <button className="h-[38px] px-4 rounded-full bg-fg-1 text-sm font-semibold text-white">
          Try our APIs
        </button>
      </div>
    </header>
  );
}
