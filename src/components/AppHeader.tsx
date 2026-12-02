import { Link } from "@tanstack/react-router";

export function AppHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl text-gold">☾</span>
          <span className="font-display text-xl font-bold tracking-wide">NIGHT CALL</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">ouro · GC · COMEX</span>
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link to="/" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-gold" }} activeOptions={{ exact: true }}>Hoje</Link>
          <Link to="/agenda" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-gold" }}>Agenda</Link>
          <Link to="/historico" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-gold" }}>Histórico</Link>
        </nav>
      </div>
    </header>
  );
}
