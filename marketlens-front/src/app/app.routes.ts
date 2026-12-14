import { Routes } from '@angular/router';
import { RegistroComponent } from './registro/registro.component';
import { AdminLoginComponent } from './auth/admin-login.component';
import { LoginComponent } from './auth/login.component';
import { Landing } from './landing/landing';
import { SolicitarRecuperacionComponent } from './auth/solicitar-recuperacion.component';
import { RestablecerContrasenaComponent } from './auth/restablecer-contrasena.component';
import { ContactoComponent } from './contacto/contacto.component';
import { TerminosComponent } from './terminos/terminos.component';
import { AlcanceComponent } from './alcance/alcance.component';
import { authGuard } from './auth/auth.guard';
import { adminRoleGuard } from './auth/admin-role.guard';

export const routes: Routes = [
  { path: '', component: Landing, pathMatch: 'full' },
  { path: 'admin/login', component: AdminLoginComponent },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin-shell.component').then((module) => module.AdminShellComponent),
    canActivate: [adminRoleGuard],
    canActivateChild: [adminRoleGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./admin/admin-dashboard.component').then((module) => module.AdminDashboardComponent) },
      { path: 'negocios', loadComponent: () => import('./admin/admin-negocios.component').then((module) => module.AdminNegociosComponent) },
      { path: 'categorias', loadComponent: () => import('./admin/admin-categorias.component').then((module) => module.AdminCategoriasComponent) },
      { path: 'reportes', loadComponent: () => import('./admin/admin-reportes.component').then((module) => module.AdminReportesComponent) },
      { path: 'usuarios', loadComponent: () => import('./admin/admin-usuarios.component').then((module) => module.AdminUsuariosComponent) },
      { path: 'perfil', loadComponent: () => import('./perfil/perfil.component').then((module) => module.PerfilComponent) },
      { path: 'auditoria', loadComponent: () => import('./admin/admin-auditoria.component').then((module) => module.AdminAuditoriaComponent) },
      { path: '**', redirectTo: 'negocios' },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./user/user-shell.component').then((module) => module.UserShellComponent),
    canActivate: [authGuard],
    children: [
      { path: 'explorar', loadComponent: () => import('./explorar/explorar.component').then((module) => module.ExplorarComponent) },
      { path: 'directorio', loadComponent: () => import('./directorio/directorio.component').then((module) => module.DirectorioComponent) },
      { path: 'historial', loadComponent: () => import('./historial/historial.component').then((module) => module.HistorialComponent) },
      { path: 'comparar', loadComponent: () => import('./comparar/comparar.component').then((module) => module.CompararComponent) },
      { path: 'perfil', loadComponent: () => import('./perfil/perfil.component').then((module) => module.PerfilComponent) },
    ],
  },
  { path: '403', loadComponent: () => import('./shared/forbidden.component').then((module) => module.ForbiddenComponent), data: { status: 403 } },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: RegistroComponent },
  { path: 'recuperar-clave', component: SolicitarRecuperacionComponent },
  { path: 'restablecer-clave', component: RestablecerContrasenaComponent },
  { path: 'contacto', component: ContactoComponent },
  { path: 'terminos', component: TerminosComponent },
  { path: 'alcance', component: AlcanceComponent },
  { path: '**', loadComponent: () => import('./shared/forbidden.component').then((module) => module.ForbiddenComponent), data: { status: 404 } },
];
