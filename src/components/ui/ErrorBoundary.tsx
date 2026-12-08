import { Component, type ErrorInfo, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
    void supabase.from("client_error_logs").insert({
      error_message: error.message.slice(0, 500),
      component_stack: (info.componentStack ?? "").slice(0, 2000),
      url: typeof window !== "undefined" ? window.location.href : null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f9fa] px-6 text-center">
          <h1 className="text-xl font-bold text-gray-900">Terjadi kesalahan</h1>
          <p className="mt-2 text-sm text-gray-600">
            Halaman gagal dimuat. Silakan muat ulang aplikasi.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-[#9a8434] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#826f2a]"
          >
            Muat Ulang
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
