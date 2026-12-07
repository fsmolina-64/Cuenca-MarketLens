import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'negocio-fotos';

@Injectable()
export class SupabaseStorageService implements OnModuleInit {
  private readonly logger = new Logger(SupabaseStorageService.name);
  private supabase: SupabaseClient;

  onModuleInit(): void {
    const url = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url) {
      throw new Error(
        'Falta la variable de entorno SUPABASE_URL. Configúrala antes de arrancar el backend.',
      );
    }
    if (!serviceRoleKey) {
      throw new Error(
        'Falta la variable de entorno SUPABASE_SERVICE_ROLE_KEY. Configúrala antes de arrancar el backend.',
      );
    }

    this.supabase = createClient(url, serviceRoleKey);
  }

  async subir(path: string, buffer: Buffer, mimeType: string): Promise<string> {
    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .upload(path, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      this.logger.error(`Error subiendo a Storage: ${error.message}`);
      throw new Error('No se pudo subir la foto. Intenta nuevamente.');
    }

    const { data: urlData } = this.supabase.storage.from(BUCKET).getPublicUrl(path);
    return urlData.publicUrl;
  }

  async eliminar(path: string): Promise<void> {
    const { error } = await this.supabase.storage.from(BUCKET).remove([path]);
    // Si el objeto ya no existe, no lanzamos excepción: el objetivo se cumplió.
    if (error) {
      this.logger.warn(`Error eliminando de Storage (ignorado): ${error.message}`);
    }
  }
}
