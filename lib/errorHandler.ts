/**
 * Handler centralizado de erros
 */

export interface AppError {
  code: string;
  message: string;
  severity: 'critical' | 'error' | 'warning' | 'info';
  timestamp: Date;
  context?: Record<string, any>;
  stack?: string;
}

class ErrorHandler {
  private errors: AppError[] = [];
  private errorCallbacks: ((error: AppError) => void)[] = [];

  log(error: Error | string, context?: Record<string, any>, severity: AppError['severity'] = 'error'): void {
    const appError: AppError = {
      code: error instanceof Error ? error.name : 'GENERIC_ERROR',
      message: error instanceof Error ? error.message : String(error),
      severity,
      timestamp: new Date(),
      context,
      stack: error instanceof Error ? error.stack : undefined,
    };

    console.error(`[${appError.code}] ${appError.message}`, context);

    this.errors.push(appError);
    this.errorCallbacks.forEach(cb => cb(appError));

    // Manter apenas últimos 50 erros
    if (this.errors.length > 50) {
      this.errors.shift();
    }
  }

  onError(callback: (error: AppError) => void): () => void {
    this.errorCallbacks.push(callback);
    return () => {
      this.errorCallbacks = this.errorCallbacks.filter(cb => cb !== callback);
    };
  }

  getLastError(): AppError | null {
    return this.errors[this.errors.length - 1] || null;
  }

  getErrors(severity?: AppError['severity']): AppError[] {
    if (!severity) return [...this.errors];
    return this.errors.filter(e => e.severity === severity);
  }

  clear(): void {
    this.errors = [];
  }
}

export const errorHandler = new ErrorHandler();

// Hook para usar em componentes
import { useState, useEffect } from 'react';

export function useErrors() {
  const [errors, setErrors] = useState<AppError[]>([]);

  useEffect(() => {
    const unsubscribe = errorHandler.onError((error) => {
      setErrors(prev => [...prev, error].slice(-10)); // Manter últimos 10
    });

    return unsubscribe;
  }
, []);

  return errors;
}
