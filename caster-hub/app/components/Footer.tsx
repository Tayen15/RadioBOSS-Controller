export function Footer() {
  return (
    <footer className="border-t border-borderLine bg-slateDeck/50 py-5 px-4 text-xs text-zinc-500">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div className="flex items-center gap-2.5">
          <span className="font-semibold text-zinc-300">CasterHub</span>
        </div>

        <div className="flex items-center gap-2 text-zinc-400">
          <span>© {new Date().getFullYear()}</span>
          <a
            href="https://hi.oktaa.my.id"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amberSignal hover:text-amberHover transition-colors font-semibold"
          >
            oktaamyid
          </a>
        </div>
      </div>
    </footer>
  );
}
