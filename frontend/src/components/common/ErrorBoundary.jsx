import React from 'react';
import i18n from '../../locales/index.js';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || '' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F8F2] text-[#182521] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#123D2B]/15 bg-white p-7 shadow-sm text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#123D2B]">
              {i18n.t('errors.boundaryTitle')}
            </h1>
            <p className="text-sm text-[#182521]/75">{i18n.t('errors.boundaryDesc')}</p>
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#123D2B] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a523b]"
              >
                <RotateCcw className="w-4 h-4" />
                {i18n.t('errors.reloadBtn')}
              </button>
              <a
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-[#123D2B]/20 px-4 py-2.5 text-sm font-semibold text-[#123D2B] hover:bg-[#F7F8F2]"
              >
                <Home className="w-4 h-4" />
                {i18n.t('errors.homeBtn')}
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
