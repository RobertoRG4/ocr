import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Get,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PdfScannerService } from './pdf-scanner.service';

@Controller('pdf-scanner')
export class PdfScannerController {
  constructor(private readonly pdfScannerService: PdfScannerService) {}

  @Post('scan')
  @UseInterceptors(FileInterceptor('file'))
  async scanPdf(@UploadedFile() file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new BadRequestException('No se encontró el archivo PDF');
    }

    if (!file.originalname.toLowerCase().endsWith('.pdf')) {
      throw new BadRequestException('El archivo debe ser un PDF');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('El tipo de archivo debe ser PDF');
    }

    return await this.pdfScannerService.scanPdf(file);
  }

  @Get('health')
  healthCheck() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
