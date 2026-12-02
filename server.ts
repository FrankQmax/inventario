import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/heic',
  'image/heif',
]);

type TargetDestination =
  | 'auto'
  | 'branch1'
  | 'branch2'
  | 'deposito'
  | 'entrada';

interface ParsedPhotoRequest {
  images: Array<{
    mimeType: string;
    data: string;
  }>;
  targetDestination?: TargetDestination;
  branch1Name?: string;
  branch2Name?: string;
  existingBrands?: string[];
  existingItems?: string[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.post(
    '/api/inventory/parse-photo',
    async (req: Request, res: Response) => {
      try {
        const body = req.body as ParsedPhotoRequest;

        if (!body || !Array.isArray(body.images) || body.images.length === 0) {
          res.status(400).json({
            error: 'Debes adjuntar al menos una foto o captura de pantalla.',
          });
          return;
        }

        if (body.images.length > 5) {
          res.status(400).json({
            error: 'Puedes analizar un máximo de 5 fotos a la vez.',
          });
          return;
        }

        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error:
              'La clave de Gemini (GEMINI_API_KEY) no está configurada en Settings > Secrets.',
          });
          return;
        }

        const imageParts = [];
        for (const img of body.images) {
          if (
            !img ||
            typeof img.mimeType !== 'string' ||
            typeof img.data !== 'string'
          ) {
            res.status(400).json({ error: 'Formato de imagen inválido.' });
            return;
          }
          const normalizedMime = img.mimeType.toLowerCase();
          if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
            res.status(400).json({
              error: `Tipo de archivo no compatible (${img.mimeType}). Usa PNG, JPG o WEBP.`,
            });
            return;
          }
          const cleanBase64 = img.data.replace(/^data:[^;]+;base64,/, '');
          if (!cleanBase64 || cleanBase64.length > 15_000_000) {
            res.status(400).json({
              error: 'Una de las imágenes supera el tamaño máximo permitido.',
            });
            return;
          }
          imageParts.push({
            inlineData: {
              mimeType:
                normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
              data: cleanBase64,
            },
          });
        }

        const branch1Name =
          typeof body.branch1Name === 'string' && body.branch1Name.trim()
            ? body.branch1Name.trim()
            : 'Sucursal Centro';
        const branch2Name =
          typeof body.branch2Name === 'string' && body.branch2Name.trim()
            ? body.branch2Name.trim()
            : 'Sucursal Plata';

        const targetDestination: TargetDestination =
          body.targetDestination === 'branch1' ||
          body.targetDestination === 'branch2' ||
          body.targetDestination === 'deposito' ||
          body.targetDestination === 'entrada'
            ? body.targetDestination
            : 'auto';

        const knownBrands = Array.isArray(body.existingBrands)
          ? body.existingBrands.slice(0, 30).join(', ')
          : '';
        const knownItems = Array.isArray(body.existingItems)
          ? body.existingItems.slice(0, 120).join(' | ')
          : '';

        let destinationInstruction = '';
        if (targetDestination === 'branch1') {
          destinationInstruction = `DESTINO SELECCIONADO POR EL USUARIO: "${branch1Name}".
La foto corresponde específicamente a la sucursal "${branch1Name}" (puede ser una lista, nota de entrega, factura, captura o lista escrita a mano con productos y cantidades).
- Pon la cantidad principal detectada para cada artículo en "branch1".
- Pon "deposito": null, "entrada": 0, y "branch2": 0 (a menos que la imagen sea explícitamente una tabla multi-columna que también muestre otra columna con nombre distinto).`;
        } else if (targetDestination === 'branch2') {
          destinationInstruction = `DESTINO SELECCIONADO POR EL USUARIO: "${branch2Name}".
La foto corresponde específicamente a la sucursal "${branch2Name}" (puede ser una lista, nota de entrega, factura, captura o lista escrita a mano con productos y cantidades).
- Pon la cantidad principal detectada para cada artículo en "branch2".
- Pon "deposito": null, "entrada": 0, y "branch1": 0 (a menos que la imagen sea explícitamente una tabla multi-columna que también muestre otra columna con nombre distinto).`;
        } else if (targetDestination === 'deposito') {
          destinationInstruction = `DESTINO SELECCIONADO POR EL USUARIO: "Depósito (Stock Base)".
La foto muestra existencias iniciales o conteo físico de depósito.
- Pon la cantidad principal detectada de cada artículo en "deposito".
- Pon "entrada": 0, "branch1": 0, "branch2": 0.`;
        } else if (targetDestination === 'entrada') {
          destinationInstruction = `DESTINO SELECCIONADO POR EL USUARIO: "Entrada (+)".
La foto es una factura, guía de despacho o lista de mercancía que entra al depósito.
- Pon la cantidad principal detectada de cada artículo en "entrada".
- Pon "deposito": null, "branch1": 0, "branch2": 0.`;
        } else {
          destinationInstruction = `DESTINO: Detectar todas las columnas visibles en la tabla.
- "deposito": Columna DEPOSITO / Stock inicial / Existencia. Si no aparece en la imagen, usa null.
- "entrada": Columna ENTRADA / Ingreso (+) si aparece. Si no aparece, usa 0.
- "branch1": Columna de "${branch1Name}" (o "FRANK" en hojas anteriores). Si está vacía, usa 0.
- "branch2": Columna de "${branch2Name}" (o "KILEO" en hojas anteriores). Si está vacía, usa 0.
- Lee siempre el encabezado de cada tabla porque el orden de columnas puede variar.`;
        }

        const promptText = `Analiza cuidadosamente las imágenes adjuntas (pueden ser fotos tomadas con cámara de teléfono, capturas de Excel, tablas de WhatsApp, facturas o listas escritas a mano de inventario).

Extrae TODOS los artículos visibles y sus cantidades numéricas.

${destinationInstruction}

Reglas generales de extracción:
- "brand": Marca o categoría de la tabla (por ejemplo: CONVACA, PROCRIA, TUNAS, TRINIDAD, PROTINAL, SUPER S). Si el producto ya menciona la marca al inicio y no hay título de tabla, deduce la marca. Marcas conocidas: ${knownBrands || 'CONVACA, PROCRIA, TUNAS, TRINIDAD, PROTINAL, SUPER S'}.
- "name": Nombre o descripción exacta del artículo en MAYÚSCULAS (respeta pesos como 20KG, 35KG, 40KG, 18KG). Si coincide con alguno de estos nombres conocidos, usa exactamente el nombre conocido: ${knownItems || 'sin lista previa'}.
- No incluyas filas de encabezados ni filas de totales/subtotales como si fueran artículos.
- Todos los números deben ser enteros positivos o 0.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [...imageParts, { text: promptText }],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      brand: {
                        type: Type.STRING,
                        description: 'Marca o categoría en mayúsculas.',
                      },
                      name: {
                        type: Type.STRING,
                        description: 'Descripción del artículo en mayúsculas.',
                      },
                      deposito: {
                        type: Type.INTEGER,
                        nullable: true,
                        description:
                          'Cantidad en depósito si está visible en la imagen.',
                      },
                      entrada: {
                        type: Type.INTEGER,
                        description: 'Cantidad de entrada (+) o 0.',
                      },
                      branch1: {
                        type: Type.INTEGER,
                        description: `Cantidad para ${branch1Name} (o FRANK) o 0.`,
                      },
                      branch2: {
                        type: Type.INTEGER,
                        description: `Cantidad para ${branch2Name} (o KILEO) o 0.`,
                      },
                    },
                    required: ['brand', 'name', 'entrada', 'branch1', 'branch2'],
                  },
                },
              },
              required: ['items'],
            },
          },
        });

        const rawText = (response.text ?? '{"items":[]}').trim();
        const parsed = JSON.parse(rawText) as {
          items?: Array<{
            brand?: string;
            name?: string;
            deposito?: number | null;
            entrada?: number;
            branch1?: number;
            branch2?: number;
          }>;
        };

        const cleanedItems = (parsed.items ?? [])
          .filter((it) => it && typeof it.name === 'string' && it.name.trim())
          .map((it) => ({
            brand: (it.brand || 'GENERAL').trim().toUpperCase(),
            name: it.name!.trim().toUpperCase(),
            deposito:
              typeof it.deposito === 'number' && !Number.isNaN(it.deposito)
                ? Math.max(0, Math.round(it.deposito))
                : null,
            entrada: Math.max(0, Math.round(Number(it.entrada) || 0)),
            branch1: Math.max(0, Math.round(Number(it.branch1) || 0)),
            branch2: Math.max(0, Math.round(Number(it.branch2) || 0)),
          }));

        res.json({ items: cleanedItems });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Error procesando la imagen.';
        console.error('Error en /api/inventory/parse-photo:', err);

        if (
          message.includes('API_KEY_INVALID') ||
          message.includes('PERMISSION_DENIED') ||
          message.includes('403')
        ) {
          res.status(403).json({
            error:
              'Verifica tu clave de Gemini en el panel Settings > Secrets.',
          });
          return;
        }

        res.status(500).json({
          error:
            'No se pudo analizar la imagen. Asegúrate de que los números y nombres estén legibles e inténtalo de nuevo.',
        });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer();
