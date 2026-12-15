import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AlertController,
  IonContent,
  IonInput,
  IonButton,
  IonItem,
  IonLabel
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
  FormsModule,
  IonContent,
  IonInput,
  IonButton,
  IonItem,
  IonLabel,
  ],
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  email = '';
  password = '';
  isLoading = false;

  ionViewWillEnter(): void {
    this.email = '';
    this.password = '';
    this.isLoading = false;
  }

  async login(): Promise<void> {
    if (this.isLoading) return;

    const email = this.email.trim();
    const password = this.password;

    if (!email || !password) {
      await this.showAlert(
        'Campos incompletos',
        'Por favor, ingresa tu correo electrónico y contraseña.'
      );
      return;
    }

    this.isLoading = true;

    try {
      await this.authService.login(email, password);
      await this.router.navigate(['/home']);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No fue posible iniciar sesión. Inténtalo nuevamente.';

      await this.showAlert('No se pudo iniciar sesión', message);
    } finally {
        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
    }
  }

  goToRegister(): void {
    if (!this.isLoading) {
      void this.router.navigate(['/register']);
    }
  }

private async showAlert(
  header: string,
  message: string
): Promise<void> {
  const alert = await this.alertController.create({
    header,
    message,
    buttons: ['Aceptar'],
    cssClass: 'app-alert',
  });

  await alert.present();

  // Espera hasta que el usuario cierre la alerta.
  await alert.onDidDismiss();
}
}