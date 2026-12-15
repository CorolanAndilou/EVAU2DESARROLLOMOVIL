
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AlertController,
  IonContent,
  IonInput,
  IonButton,
  IonItem,
  IonLabel,
  IonIcon,
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonInput,
    IonButton,
    IonItem,
    IonLabel,
    IonIcon,
  ],
})
export class RegisterPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);

  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  isLoading = false;

  async register(): Promise<void> {
    if (this.isLoading) return;

    if (
      !this.name.trim() ||
      !this.email.trim() ||
      !this.password ||
      !this.confirmPassword
    ) {
      await this.showAlert(
        'Campos incompletos',
        'Por favor, completa todos los campos.'
      );
      return;
    }

    if (this.password !== this.confirmPassword) {
      await this.showAlert(
        'Contraseñas diferentes',
        'Las contraseñas no coinciden.'
      );
      return;
    }

    this.isLoading = true;

    try {
      await this.authService.register(
        this.name.trim(),
        this.email.trim(),
        this.password
      );

      await this.showAlert(
        'Registro exitoso',
        'Tu cuenta se ha creado correctamente. Ya puedes iniciar sesión.'
      );

      await this.router.navigate(['/login']);
    } catch (error) {
      await this.showAlert(
        'No se pudo crear la cuenta',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error inesperado.'
      );
    } finally {
      this.isLoading = false;
    }
  }

  async showAlert(header: string, message: string): Promise<void> {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: ['Aceptar'],
      cssClass: 'app-alert',
    });

    await alert.present();
  }

  goToLogin(): void {
    if (!this.isLoading) {
      void this.router.navigate(['/login']);
    }
  }
}
