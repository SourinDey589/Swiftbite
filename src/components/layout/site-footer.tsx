
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="container flex flex-col items-center justify-between gap-4 py-10 md:h-24 md:flex-row md:py-0">
        <div className="flex flex-col items-center gap-4 px-8 md:flex-row md:gap-4 md:px-0">
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            &copy; {new Date().getFullYear()} SwiftBites. All rights reserved.
          </p>
          <Link href="/partner-with-us" className="text-sm text-muted-foreground hover:text-primary transition-colors">
            Partner with us
          </Link>
          <Link href="/deliver-with-us" className="text-sm text-muted-foreground hover:text-primary transition-colors">
            Deliver with us
          </Link>
        </div>
        <p className="text-center text-sm text-muted-foreground md:text-left">
          Built with <span className="text-primary">❤</span> for delicious food.
        </p>
      </div>
    </footer>
  );
}
