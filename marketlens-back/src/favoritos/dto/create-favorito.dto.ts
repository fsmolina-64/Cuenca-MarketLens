import { IsString, IsNotEmpty } from 'class-validator';

export class CreateFavoritoDto {
  @IsString()
  @IsNotEmpty()
  negocioId: string;
}
