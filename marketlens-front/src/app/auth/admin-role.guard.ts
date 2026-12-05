import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const adminRoleGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('marketlens_token');
  if (!token) return router.parseUrl('/admin/login');

  try {
    const storedUser = localStorage.getItem('marketlens_usuario');
    const user = storedUser ? JSON.parse(storedUser) as { rol?: string } : null;
    return user?.rol === 'ADMIN' ? true : router.parseUrl('/403');
  } catch {
    return router.parseUrl('/403');
  }
};
