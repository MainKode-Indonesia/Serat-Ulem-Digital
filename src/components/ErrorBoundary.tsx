import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] text-[#1A1C1A] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E3DFD7] rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-serif font-medium mb-3">
              Terjadi Gangguan Koneksi
            </h2>
            <p className="text-sm text-[#5C5E5A] leading-relaxed mb-6">
              Maaf, halaman mengalami kendala saat memuat data undangan. Silakan muat ulang halaman untuk mencoba kembali.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#3D4F40] text-white text-sm font-medium rounded-lg hover:bg-[#314034] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
