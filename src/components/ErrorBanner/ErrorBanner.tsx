import React from 'react';
import { CoreError } from '../../core/types';

interface ErrorBannerProps {
  error: CoreError;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ error }) => (
  <div className="banner banner-danger" role="alert">
    <div className="banner-title">输入错误：{error.message}</div>
    {error.detail && <div className="banner-detail">{error.detail}</div>}
  </div>
);
