

import { logger } from "../utils/logger";
import { DateService } from "./dateService";
import { firebaseService } from "./firebaseService";
import { PREDEFINED_PRODUCTS } from "../utils/productsData";
import { extractKeywords, calculateMatchScore } from "../utils/stringMatching";
import productHistoryService from "./productHistoryService";

const categorizationCache = new Map<string, {category: string; iconFamily?: string; icon?: string}>();

const keywordIndex = new Map<string, typeof PREDEFINED_PRODUCTS[number][]>();

function buildKeywordIndex() {
  if (keywordIndex.size > 0) return;

  logger.info("🔨 Building keyword index (one-time setup)...");
  const startTime = performance.now();

  for (const product of PREDEFINED_PRODUCTS) {
    const keywords = extractKeywords(product.name);

    for (const keyword of keywords) {
      if (!keywordIndex.has(keyword)) {
        keywordIndex.set(keyword, []);
      }
      keywordIndex.get(keyword)!.push(product);
    }
  }

  const endTime = performance.now();
  logger.info(`✅ Keyword index built in ${(endTime - startTime).toFixed(2)}ms (${keywordIndex.size} keywords)`);
}

function findBestMatchFast(productName: string): typeof PREDEFINED_PRODUCTS[number] | null {

  const keywords = extractKeywords(productName);
  if (keywords.length === 0) return null;

  const candidatesSet = new Set<typeof PREDEFINED_PRODUCTS[number]>();

  for (const keyword of keywords) {
    const matches = keywordIndex.get(keyword);
    if (matches) {
      for (const match of matches) {
        candidatesSet.add(match);
      }
    }
  }

  if (candidatesSet.size === 0) return null;

  let bestMatch: typeof PREDEFINED_PRODUCTS[number] | null = null;
  let bestScore = 40;

  for (const candidate of candidatesSet) {
    const score = calculateMatchScore(productName, candidate.name, keywords);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = candidate;
    }
  }

  return bestMatch;
}

export interface InvoiceItem {
  codigo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor_unitario: number;
  valor_total: number;
}

export interface InvoiceEmitente {
  razao_social: string;
  cnpj: string;
  endereco: string;
}

export interface InvoiceConsumidor {
  cpf: string | null;
  nome: string | null;
}

export interface InvoiceInfosGerais {
  numero: string;
  serie: string;
  data_emissao: string;
  protocolo_autorizacao: string;
  chave_acesso: string;
  ambiente: string;
}

export interface InvoiceTotais {
  quantidade_itens: number;
  valor_total: number;
  descontos: number;
  valor_a_pagar: number;
  tributos_totais: number;
}

export interface InvoiceData {
  emitente: InvoiceEmitente;
  consumidor: InvoiceConsumidor;
  infos_gerais: InvoiceInfosGerais;
  itens: InvoiceItem[];
  totais: InvoiceTotais;
  formas_pagamento: any[];
}

export interface APIResponse {
  status: string;
  message: string;
  data: InvoiceData;
  url?: string;
}

export interface InvoiceResponse {
  success: boolean;
  data?: InvoiceData;
  error?: string;
}

export interface ScanResult {
  success: boolean;
  data?: InvoiceData;
  error?: string;
  firebaseId?: string;
  shoppingListId?: string;
}

class InvoiceService {
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.EXPO_PUBLIC_API_BASE_URL || "";
  }

  validateSEFAZUrl(url: string): boolean {
    const sefazPatterns = [/sefaz/i, /fazenda/i, /nfce/i, /nfe/i, /consulta/i];
    return (
      sefazPatterns.some((pattern) => pattern.test(url)) &&
      (url.includes("http://") || url.includes("https://"))
    );
  }

  extractInvoiceUrl(qrData: string): string | null {
    try {
      if (this.validateSEFAZUrl(qrData)) {
        return qrData;
      }

      const urlMatch = qrData.match(/(https?:\/\/[^\s]+)/i);
      if (urlMatch && this.validateSEFAZUrl(urlMatch[1])) {
        return urlMatch[1];
      }

      return null;
    } catch (error) {
      logger.error("Error extracting URL from QR data:", error);
      return null;
    }
  }

  async processInvoice(url: string, userId?: string): Promise<ScanResult> {
    const startTime = performance.now();

    try {
      logger.info("🔄 Starting invoice processing...");

      const response = await fetch(`${this.baseURL}/scrape/nfce`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: url,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error("❌ API Error Response:", errorText);

        if (response.status === 404) {
          throw new Error("Nota fiscal não encontrada ou URL inválida");
        } else if (response.status === 500) {
          throw new Error("Erro interno do servidor. Tente novamente.");
        } else if (response.status === 422) {
          throw new Error("URL da nota fiscal inválida");
        } else {
          throw new Error(`Erro na API: ${response.status} - ${errorText}`);
        }
      }

      const apiResponse: APIResponse = await response.json();

      const result = apiResponse.data;

      if (
        !result ||
        !result.emitente ||
        !result.itens ||
        !Array.isArray(result.itens)
      ) {
        logger.error("❌ Invalid invoice data structure:", {
          hasResult: !!result,
          hasEmitente: !!result?.emitente,
          hasItens: !!result?.itens,
          itensIsArray: Array.isArray(result?.itens),
          resultKeys: result ? Object.keys(result) : [],
        });
        return {
          success: false,
          error: "Dados da nota fiscal inválidos ou incompletos",
        };
      }

      if (result.itens.length === 0) {
        logger.error("❌ No items found in invoice");
        return {
          success: false,
          error: "Nenhum item encontrado na nota fiscal",
        };
      }

      let firebaseId: string | undefined;
      let shoppingListId: string | undefined;

      if (userId && result) {
        try {
          const firebaseInvoice = await this.convertToFirebaseFormat(
            result,
            userId,
            url
          );

          firebaseId = await firebaseService.saveInvoice(
            firebaseInvoice,
            userId,
            url
          );

          setImmediate(() => {

            const addressParts = result.emitente.endereco?.split(",") || [];
            const storeCity = addressParts.length > 1
              ? addressParts[addressParts.length - 2]?.trim()
              : undefined;

            const purchaseTime = result.infos_gerais.data_emissao?.includes(" ")
              ? result.infos_gerais.data_emissao.split(" ")[1]
              : undefined;

            const dateResult = DateService.validateAndParseDate(
              result.infos_gerais.data_emissao
            );

            productHistoryService
              .addProductsFromInvoice(
                firebaseInvoice.items,
                result.emitente.razao_social,
                dateResult.parsedDate,
                storeCity,
                purchaseTime
              )
              .catch((error) => {
                logger.error("⚠️ Background history error:", error);
              });
          });

        } catch (firebaseError) {
          logger.error("❌ Firebase Error Details:", firebaseError);
          logger.error(
            "❌ Firebase Error Stack:",
            (firebaseError as Error).stack
          );

          const endTime = performance.now();
          logger.error(`⏱️ processInvoice FAILED after ${(endTime - startTime).toFixed(2)}ms`);

          return {
            success: false,
            error: `Erro ao salvar dados: ${(firebaseError as Error).message}`,
          };
        }
      }

      const endTime = performance.now();
      const totalTime = (endTime - startTime).toFixed(2);
      logger.info(`✅ processInvoice completed in ${totalTime}ms (${result.itens.length} items)`);

      return {
        success: true,
        data: result,
        firebaseId,
        shoppingListId,
      };
    } catch (error) {
      const endTime = performance.now();
      logger.error(`⏱️ processInvoice ERROR after ${(endTime - startTime).toFixed(2)}ms`);
      logger.error("❌ Error processing invoice:", error);
      logger.error("❌ Error stack:", (error as Error).stack);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Erro de conexão com o servidor",
      };
    }
  }

  async testAPIHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      return response.ok;
    } catch (error) {
      logger.error("API health check failed:", error);
      return false;
    }
  }

  getDocsURL(): string {
    return `${this.baseURL}/docs`;
  }

  private categorizeProduct(productName: string): {
    category: string;
    iconFamily?: string;
    icon?: string;
  } {
    if (!productName || productName.trim() === "") {
      return { category: "Não Identificado" };
    }

    const normalizedName = productName.trim().toLowerCase();

    if (categorizationCache.has(normalizedName)) {
      return categorizationCache.get(normalizedName)!;
    }

    buildKeywordIndex();

    const bestMatch = findBestMatchFast(productName);

    let result: {
      category: string;
      iconFamily?: string;
      icon?: string;
    };

    if (bestMatch) {
      result = {
        category: bestMatch.category,
        iconFamily: bestMatch.iconFamily,
        icon: bestMatch.icon,
      };
    } else {

      result = { category: "Não Identificado" };
    }

    categorizationCache.set(normalizedName, result);

    return result;
  }

  private async convertToFirebaseFormat(
    apiData: InvoiceData,
    userId: string,
    qrUrl: string
  ): Promise<any> {
    const startTime = performance.now();

    const invoiceDateResult = DateService.validateAndParseDate(
      apiData.infos_gerais.data_emissao
    );
    const scanTimestamp = DateService.generateScanTimestamp();

    const itemsWithCategories = apiData.itens.map((item: any) => {

      const productInfo = this.categorizeProduct(item.descricao);

      const itemData: any = {
        name: item.descricao,
        code: item.codigo,
        quantity: item.quantidade,
        unit_price: item.valor_unitario,
        total_price: item.valor_total,
        unit: item.unidade || "UN",
        category: productInfo.category,
      };

      if (productInfo.iconFamily && productInfo.icon) {
        itemData.iconFamily = productInfo.iconFamily;
        itemData.icon = productInfo.icon;
      }

      return itemData;
    });    const firebaseData = {
      userId,
      store_name: apiData.emitente.razao_social,
      store_cnpj: apiData.emitente.cnpj,
      store_address: this.formatAddress(apiData.emitente.endereco),
      invoice_number: apiData.infos_gerais.numero,
      invoice_date: invoiceDateResult.parsedDate,
      scanned_at: scanTimestamp,
      total_amount: apiData.totais.valor_a_pagar,
      items: itemsWithCategories,
      qr_url: qrUrl,
      protocol: apiData.infos_gerais.protocolo_autorizacao,
      access_key: apiData.infos_gerais.chave_acesso,
      series: apiData.infos_gerais.serie,
      discounts: apiData.totais.descontos,
      taxes: apiData.totais.tributos_totais,
      date_parsing_confidence: invoiceDateResult.confidence,
      date_parsing_warnings: invoiceDateResult.warnings,
    };

    const endTime = performance.now();
    logger.info(`⏱️ convertToFirebaseFormat took ${(endTime - startTime).toFixed(2)}ms for ${itemsWithCategories.length} items`);

    return firebaseData;
  }

  private formatAddress(address: string): string {
    if (!address) return "";

    return address
      .replace(/,\s*,/g, ",")
      .replace(/,\s*0\s*,/g, ",")
      .replace(/,\s*,/g, ",")
      .replace(/,\s*$/g, "")
      .replace(/^\s*,/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  async getUserInvoices(userId: string): Promise<any[]> {
    try {
      const invoices = await firebaseService.getUserInvoices(userId);
      return invoices.map((invoice) => ({
        id: invoice.id,
        store_name: invoice.store_name,
        invoice_number: invoice.invoice_number,
        total_amount: invoice.total_amount,
        date: invoice.invoice_date.toString(),
        created_at: invoice.created_at,
        items_count: invoice.items.length,
      }));
    } catch (error) {
      logger.error("Error fetching user invoices:", error);
      return [];
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(amount);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return DateService.formatForDisplay(date, false);
  }

  formatDateTime(date: Date): string {
    return DateService.formatForDisplay(date, true);
  }
}

export const invoiceService = new InvoiceService();
