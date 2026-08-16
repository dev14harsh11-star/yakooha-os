export function AppFooter() {
  return (
    <footer className="border-t hairline">
      <div className="mx-auto w-full max-w-app px-4 py-8 md:px-8">
        <p className="select-none text-2xl font-semibold tracking-[0.45em] text-ink md:text-3xl">
          YAKOOHA
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          <span className="eyebrow">Internal Operating System</span>
          <span className="eyebrow">v0.1</span>
          <span className="eyebrow">Partners only</span>
        </div>
      </div>
    </footer>
  );
}
