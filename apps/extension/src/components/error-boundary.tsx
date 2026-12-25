import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

const CrashScreen = ({ error }: { error: Error }) => {
  return (
    <div className="flex min-h-svh items-center justify-center p-8">
      <div className="max-w-xl border-l-2 border-primary pl-6">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Failed to mount
        </p>
        <h1 className="mt-2 font-instrument text-4xl italic">
          Moodmarks didn't start
        </h1>
        <pre className="mt-6 text-sm break-words whitespace-pre-wrap">
          {error.message}
        </pre>
        <p className="mt-4 text-sm text-muted-foreground">
          Reload the extension. If the problem continues, open the console for
          the full stack.
        </p>
      </div>
    </div>
  );
};

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (this.state.error) return <CrashScreen error={this.state.error} />;
    return this.props.children;
  }
}
