import { Module } from '@nestjs/common';
import { PdfScannerController } from './app.controller';
import { PdfScannerService } from './pdf-scanner.service';

@Module({
  imports: [],
  controllers: [PdfScannerController],
  providers: [PdfScannerService],
})
export class AppModule {}
