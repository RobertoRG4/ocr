/*import { Injectable, BadRequestException } from '@nestjs/common';
import { fromPath } from 'pdf2pic';
import Tesseract from 'tesseract.js';
import { Jimp } from 'jimp';
import jsQR from 'jsqr';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

interface BarcodeResult {
  data: string;
  type: string;
  location: {
    topLeft: { x: number; y: number };
    topRight: { x: number; y: number };
    bottomLeft: { x: number; y: number };
    bottomRight: { x: number; y: number };
  };
}

interface ScanResult {
  success: boolean;
  filename: string;
  ocrText: string;
  barcodes: BarcodeResult[];
  barcodesCount: number;
}

@Injectable()
export class PdfScannerService {
  private readonly tempDir = path.join(process.cwd(), 'temp');

  constructor() {
    // Crear directorio temporal si no existe
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async scanPdf(file: Express.Multer.File): Promise<ScanResult> {
    const tempPdfPath = path.join(this.tempDir, `${uuidv4()}.pdf`);
    const tempImagePath = path.join(this.tempDir, `${uuidv4()}.png`);

    try {
      // Guardar PDF temporalmente
      fs.writeFileSync(tempPdfPath, file.buffer);

      // Convertir primera página a imagen
      const imagePath = await this.convertPdfToImage(
        tempPdfPath,
        tempImagePath,
      );

      // Extraer texto con OCR
      const ocrText = await this.extractTextFromImage(imagePath);

      // Detectar códigos de barras y QR
      const barcodes = await this.detectBarcodes(imagePath);

      return {
        success: true,
        filename: file.originalname,
        ocrText,
        barcodes,
        barcodesCount: barcodes.length,
      };
    } catch (error) {
      throw new BadRequestException(`Error procesando PDF: ${error.message}`);
    } finally {
      // Limpiar archivos temporales
      this.cleanupTempFiles([tempPdfPath, tempImagePath]);
    }
  }

  private async convertPdfToImage(
    pdfPath: string,
    outputPath: string,
  ): Promise<string> {
    const options = {
      density: 300,
      saveFilename: path.basename(outputPath, '.png'),
      savePath: path.dirname(outputPath),
      format: 'png',
      width: 2480,
      height: 3508,
    };

    const convert = fromPath(pdfPath, options);
    const pageToConvert = 1;

    const result = await convert(pageToConvert, { responseType: 'image' });

    return result.path ?? '';
  }

  private async extractTextFromImage(imagePath: string): Promise<string> {
    const {
      data: { text },
    } = await Tesseract.recognize(imagePath, 'spa', {
      logger: (m) => console.log(m),
    });

    return text.trim();
  }

  private async detectBarcodes(imagePath: string): Promise<BarcodeResult[]> {
    const image = await Jimp.read(imagePath);
    const { width, height, data } = image.bitmap;

    const imageData = {
      data: new Uint8ClampedArray(data),
      width,
      height,
    };

    const barcodes: BarcodeResult[] = [];

    // Detectar códigos QR
    const qrCode = jsQR(imageData.data, imageData.width, imageData.height);

    if (qrCode) {
      barcodes.push({
        data: qrCode.data,
        type: 'QR_CODE',
        location: {
          topLeft: qrCode.location.topLeftCorner,
          topRight: qrCode.location.topRightCorner,
          bottomLeft: qrCode.location.bottomLeftCorner,
          bottomRight: qrCode.location.bottomRightCorner,
        },
      });
    }

    return barcodes;
  }

  private cleanupTempFiles(filePaths: string[]): void {
    filePaths.forEach((filePath) => {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
  }
}
*/

import { Injectable, BadRequestException } from '@nestjs/common';
import Tesseract from 'tesseract.js';
import { Jimp } from 'jimp';
import jsQR from 'jsqr';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';

interface BarcodeResult {
  data: string;
  type: string;
  location: {
    topLeft: { x: number; y: number };
    topRight: { x: number; y: number };
    bottomLeft: { x: number; y: number };
    bottomRight: { x: number; y: number };
  };
}

interface ScanResult {
  success: boolean;
  filename: string;
  ocrText: string;
  barcodes: BarcodeResult[];
  barcodesCount: number;
}

@Injectable()
export class PdfScannerService {
  private readonly tempDir = path.join(process.cwd(), 'temp');

  constructor() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async scanPdf(file: Express.Multer.File): Promise<ScanResult> {
    const tempImagePath = path.join(this.tempDir, `${uuidv4()}.png`);

    try {
      console.log('📄 Procesando PDF:', file.originalname);

      // PASO 1: Extraer texto directo del PDF
      console.log('📖 Extrayendo texto directo del PDF...');
      let ocrText = await this.extractTextFromPdf(file.buffer);
      console.log('📄 Texto directo encontrado:', ocrText.length, 'caracteres');

      // PASO 2: Convertir a imagen para códigos de barras
      console.log('🖼️  Convirtiendo PDF a imagen...');
      await this.convertPdfToImage(file.buffer, tempImagePath);

      // PASO 3: Si no hay texto directo, usar OCR
      if (!ocrText || ocrText.trim().length === 0) {
        console.log('⚠️  Sin texto directo, ejecutando OCR...');
        ocrText = await this.extractTextFromImage(tempImagePath);
      }

      console.log('📝 Texto final:', ocrText.substring(0, 200));

      // PASO 4: Detectar códigos de barras (no debe fallar todo el proceso)
      let barcodes: BarcodeResult[] = [];
      try {
        console.log('📷 Detectando códigos de barras...');
        barcodes = await this.detectBarcodes(tempImagePath);
        console.log(
          '✅ Procesamiento completo. Códigos encontrados:',
          barcodes.length,
        );
      } catch (barcodeError) {
        console.error(
          '⚠️  Error detectando códigos de barras:',
          barcodeError.message,
        );
        // Continuar sin códigos de barras
      }

      return {
        success: true,
        filename: file.originalname,
        ocrText,
        barcodes,
        barcodesCount: barcodes.length,
      };
    } catch (error) {
      console.error('❌ Error:', error);
      throw new BadRequestException(`Error procesando PDF: ${error.message}`);
    } finally {
      this.cleanupTempFiles([tempImagePath]);
    }
  }

  private async extractTextFromPdf(pdfBuffer: Buffer): Promise<string> {
    try {
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        useWorkerFetch: false,
        isEvalSupported: false,
        useSystemFonts: true,
      });

      const pdfDocument = await loadingTask.promise;
      const page = await pdfDocument.getPage(1);
      const textContent = await page.getTextContent();

      const text = textContent.items
        .map((item: any) => item.str)
        .join(' ')
        .trim();

      return text;
    } catch (error) {
      console.error('❌ Error extrayendo texto directo:', error.message);
      return '';
    }
  }

  private async convertPdfToImage(
    pdfBuffer: Buffer,
    outputPath: string,
  ): Promise<void> {
    try {
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        useWorkerFetch: false,
        isEvalSupported: false,
        useSystemFonts: true,
      });

      const pdfDocument = await loadingTask.promise;
      const page = await pdfDocument.getPage(1);
      const scale = 3.0;
      const viewport = page.getViewport({ scale });

      const canvas = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');

      // Fondo blanco
      context.fillStyle = 'white';
      context.fillRect(0, 0, viewport.width, viewport.height);

      await page.render({
        canvasContext: context as any,
        viewport: viewport,
        canvas: canvas as any,
      }).promise;

      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(outputPath, buffer);

      console.log('✅ Imagen guardada:', outputPath);
    } catch (error) {
      throw new Error(`Error convirtiendo PDF a imagen: ${error.message}`);
    }
  }

  private async extractTextFromImage(imagePath: string): Promise<string> {
    try {
      const {
        data: { text },
      } = await Tesseract.recognize(imagePath, 'spa+eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`   OCR: ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      return text.trim();
    } catch (error) {
      console.error('❌ Error en OCR:', error.message);
      return '';
    }
  }

  private async detectBarcodes(imagePath: string): Promise<BarcodeResult[]> {
    try {
      const image = await Jimp.read(imagePath);
      const { width, height, data } = image.bitmap;

      // jsQR espera datos en formato RGBA
      const imageData = new Uint8ClampedArray(data);

      const barcodes: BarcodeResult[] = [];

      // Intentar detectar códigos QR con diferentes configuraciones
      const qrCode = jsQR(imageData, width, height, {
        inversionAttempts: 'attemptBoth',
      });

      if (qrCode) {
        console.log('✅ Código QR detectado:', qrCode.data);
        barcodes.push({
          data: qrCode.data,
          type: 'QR_CODE',
          location: {
            topLeft: qrCode.location.topLeftCorner,
            topRight: qrCode.location.topRightCorner,
            bottomLeft: qrCode.location.bottomLeftCorner,
            bottomRight: qrCode.location.bottomRightCorner,
          },
        });
      } else {
        console.log('ℹ️  No se detectaron códigos QR');
      }

      return barcodes;
    } catch (error) {
      console.error('❌ Error detectando códigos:', error.message);
      console.error('Stack:', error.stack);
      return [];
    }
  }

  private cleanupTempFiles(filePaths: string[]): void {
    filePaths.forEach((filePath) => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (error) {
        console.error(`Error limpiando archivo: ${error.message}`);
      }
    });
  }
}
