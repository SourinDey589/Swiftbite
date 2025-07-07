
import Link from "next/link";

export function AgentFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="container flex flex-col items-center justify-between gap-4 py-6 md:h-20 md:flex-row md:py-0">
        <div className="flex flex-col items-center gap-4 px-8 md:flex-row md:gap-4 md:px-0">
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            &copy; {new Date().getFullYear()} SwiftBites Agent Portal.
          </p>
        </div>
        <p className="text-center text-sm text-muted-foreground md:text-left">
          For support, contact agent services.
        </p>
      </div>
    </footer>
  );
}
