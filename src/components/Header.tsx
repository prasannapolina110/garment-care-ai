interface HeaderProps {
  onStartConsultation: () => void;
}

export function Header({ onStartConsultation }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-sage-200/80 bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <a
          href="#top"
          className="font-serif text-lg font-medium tracking-tight text-forest-950 whitespace-nowrap shrink-0"
        >
          Smart Garment Care
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-600"
        >
          <a
            href="#care-studio"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 hover:underline underline-offset-4"
          >
            Care Studio
          </a>
          <a
            href="#fabric-guide"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 hover:underline underline-offset-4"
          >
            Fabric Guide
          </a>
          <a
            href="#knowledge-base"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 hover:underline underline-offset-4"
          >
            Knowledge Base
          </a>
          <a
            href="#sdg-12"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 hover:underline underline-offset-4"
          >
            SDG 12
          </a>
        </nav>

        <button
          type="button"
          onClick={onStartConsultation}
          className="rounded-md bg-forest-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ask AI
        </button>
      </div>
    </header>
  );
}
