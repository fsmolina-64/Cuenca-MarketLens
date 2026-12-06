import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('marketlens_token');
  const authenticatedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        localStorage.removeItem('marketlens_token');
        localStorage.removeItem('marketlens_usuario');
        const returnUrl = router.url.split(/[?#]/, 1)[0];
        const loginUrl = returnUrl === '/admin' || returnUrl.startsWith('/admin/')
          ? '/admin/login'
          : '/login';
        if (returnUrl !== loginUrl) void router.navigateByUrl(loginUrl);
      }
      return throwError(() => error);
    }),
  );
};
