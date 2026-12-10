import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthSessionService } from './auth-session.service';

export const authGuard: CanActivateChildFn = async () => {
  const session = inject(AuthSessionService);
  const router = inject(Router);

  return (await session.isAuthenticated()) || router.createUrlTree(['/auth']);
};
