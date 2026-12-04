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

export const routes: Routes = [
  { path: 'admin/login', component: AdminLoginComponent },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: RegistroComponent },
  { path: 'recuperar-clave', component: SolicitarRecuperacionComponent },
  { path: 'restablecer-clave', component: RestablecerContrasenaComponent },
  { path: 'contacto', component: ContactoComponent },
  { path: 'terminos', component: TerminosComponent },
  { path: 'alcance', component: AlcanceComponent },
  { path: '', component: Landing, pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
