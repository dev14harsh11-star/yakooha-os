import Image from "next/image";

export function AppFooter() {
  return (
    <footer className="border-t hairline">
      <div className="mx-auto w-full max-w-app px-4 py-8 md:px-8">
        <Image
          src="/yakooha-wordmark.png"
          alt="Yakooha"
          width={1490}
          height={336}
          className="h-7 w-auto select-none md:h-9"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          <span className="eyebrow">Internal Operating System</span>
          <span className="eyebrow">v0.1</span>
          <span className="eyebrow">Partners only</span>
        </div>
      </div>
    </footer>
  );
}
