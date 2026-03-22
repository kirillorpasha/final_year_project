import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-background px-4">
      <div className="text-center animate-fade-in">
        <div className="mb-6 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent">
            <BarChart3 className="h-10 w-10 text-primary" />
          </div>
        </div>
        <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Error 404
        </p>
        <h1 className="mb-2 text-7xl font-bold text-primary">404</h1>
        <h2 className="mb-3 text-xl font-semibold text-foreground">
          Page not found
        </h2>
        <p className="mb-8 max-w-sm text-sm text-muted-foreground">
          The page at{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            {location.pathname}
          </code>{" "}
          doesn't exist. It may have been moved or the URL might be incorrect.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/" className="gap-2">
              <Home className="h-4 w-4" />
              Go Home
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
