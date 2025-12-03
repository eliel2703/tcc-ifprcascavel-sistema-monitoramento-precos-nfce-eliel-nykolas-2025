

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  writeBatch,
  Timestamp,
  QueryDocumentSnapshot,
  DocumentData,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface ProductHistoryItem {
  id?: string;
  product_name: string;
  product_code: string;
  category: string;
  price: number;
  unit_price: number;
  quantity: number;
  unit: string;
  store_name: string;
  store_city?: string;
  purchase_date: Date;
  purchase_time?: string;
  created_at: Date;
  month_key: string;
  year: number;
}

export interface ProductAggregate {
  product_code: string;
  product_name: string;
  category: string;
  total_purchases: number;
  avg_price: number;
  min_price: number;
  max_price: number;
  last_purchase_date: Date;
  updated_at: Date;
}

export interface ProductHistoryFilters {
  searchQuery?: string;
  category?: string;
  store?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

class ProductHistoryService {
  private readonly COLLECTION_NAME = "product_history";
  private readonly AGGREGATES_COLLECTION = "product_aggregates";
  private readonly PAGE_SIZE = 20;
  private readonly CACHE_KEY = "product_history_cache";
  private readonly CACHE_EXPIRY = 1000 * 60 * 30;

  async addProductsFromInvoice(
    invoiceItems: any[],
    storeName: string,
    purchaseDate: Date,
    storeCity?: string,
    purchaseTime?: string
  ): Promise<void> {
    try {
      const monthKey = this.getMonthKey(purchaseDate);
      const year = purchaseDate.getFullYear();

      const BATCH_SIZE = 100;
      const batches: Promise<void>[] = [];

      for (let i = 0; i < invoiceItems.length; i += BATCH_SIZE) {
        const chunk = invoiceItems.slice(i, i + BATCH_SIZE);
        const batch = writeBatch(db);

        for (const item of chunk) {

          const historyRef = doc(collection(db, this.COLLECTION_NAME));
          const historyData: any = {
            product_name: item.name,
            product_code: item.code || `${item.name.toLowerCase().replace(/\s+/g, "-")}`,
            category: item.category || "Outros",
            price: item.total_price,
            unit_price: item.unit_price,
            quantity: item.quantity,
            unit: item.unit || "UN",
            store_name: storeName,
            purchase_date: Timestamp.fromDate(purchaseDate),
            created_at: Timestamp.now(),
            month_key: monthKey,
            year: year,
          };

          if (storeCity) {
            historyData.store_city = storeCity;
          }

          if (purchaseTime) {
            historyData.purchase_time = purchaseTime;
          }

          batch.set(historyRef, historyData);
        }

        batches.push(batch.commit());
      }

      await Promise.all(batches);

      this.updateAggregates(invoiceItems, purchaseDate).catch((error) => {
        console.error("⚠️ Erro ao atualizar agregados:", error);
      });

      this.clearCache().catch((error) => {
        console.error("⚠️ Erro ao limpar cache:", error);
      });
    } catch (error) {
      console.error("❌ Erro ao adicionar produtos ao histórico:", error);
      throw error;
    }
  }

  async getProductHistory(
    filters: ProductHistoryFilters = {},
    lastDoc?: QueryDocumentSnapshot<DocumentData>
  ): Promise<{
    items: ProductHistoryItem[];
    lastDoc: QueryDocumentSnapshot<DocumentData> | null;
    hasMore: boolean;
  }> {
    try {

      if (!lastDoc && Object.keys(filters).length === 0) {
        const cached = await this.getFromCache();
        if (cached) {
          return cached;
        }
      }

      let q = query(
        collection(db, this.COLLECTION_NAME),
        orderBy("purchase_date", "desc")
      );

      if (filters.category) {
        q = query(q, where("category", "==", filters.category));
      }

      if (filters.store) {
        q = query(q, where("store_name", "==", filters.store));
      }

      if (filters.startDate) {
        q = query(
          q,
          where("purchase_date", ">=", Timestamp.fromDate(filters.startDate))
        );
      }

      if (filters.endDate) {
        q = query(
          q,
          where("purchase_date", "<=", Timestamp.fromDate(filters.endDate))
        );
      }

      if (lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      q = query(q, limit(this.PAGE_SIZE + 1));

      const snapshot = await getDocs(q);
      const docs = snapshot.docs;

      const hasMore = docs.length > this.PAGE_SIZE;
      const items = docs.slice(0, this.PAGE_SIZE).map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          purchase_date: data.purchase_date.toDate(),
          created_at: data.created_at.toDate(),
        } as ProductHistoryItem;
      });

      let filteredItems = items;
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        filteredItems = items.filter((item) =>
          item.product_name.toLowerCase().includes(query)
        );
      }

      if (filters.minPrice !== undefined) {
        filteredItems = filteredItems.filter(
          (item) => item.price >= filters.minPrice!
        );
      }

      if (filters.maxPrice !== undefined) {
        filteredItems = filteredItems.filter(
          (item) => item.price <= filters.maxPrice!
        );
      }

      const result = {
        items: filteredItems,
        lastDoc: hasMore ? docs[this.PAGE_SIZE - 1] : null,
        hasMore,
      };

      if (!lastDoc && Object.keys(filters).length === 0) {
        await this.saveToCache(result);
      }

      return result;
    } catch (error) {
      console.error("Erro ao buscar histórico de produtos:", error);
      throw error;
    }
  }

  async getCategories(): Promise<string[]> {
    try {
      const q = query(collection(db, this.AGGREGATES_COLLECTION));
      const snapshot = await getDocs(q);

      const categories = new Set<string>();
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.category) {
          categories.add(data.category);
        }
      });

      return Array.from(categories).sort();
    } catch (error) {
      console.error("Erro ao buscar categorias:", error);
      return [];
    }
  }

  async getStores(): Promise<string[]> {
    try {

      const q = query(
        collection(db, this.COLLECTION_NAME),
        orderBy("purchase_date", "desc"),
        limit(100)
      );
      const snapshot = await getDocs(q);

      const stores = new Set<string>();
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.store_name) {
          stores.add(data.store_name);
        }
      });

      return Array.from(stores).sort();
    } catch (error) {
      console.error("Erro ao buscar lojas:", error);
      return [];
    }
  }

  async getProductStats(productCode: string): Promise<ProductAggregate | null> {
    try {
      const q = query(
        collection(db, this.AGGREGATES_COLLECTION),
        where("product_code", "==", productCode),
        limit(1)
      );
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return null;
      }

      const data = snapshot.docs[0].data();
      return {
        ...data,
        last_purchase_date: data.last_purchase_date.toDate(),
        updated_at: data.updated_at.toDate(),
      } as ProductAggregate;
    } catch (error) {
      console.error("Erro ao buscar estatísticas do produto:", error);
      return null;
    }
  }

  private async updateAggregates(
    items: any[],
    purchaseDate: Date
  ): Promise<void> {
    const batch = writeBatch(db);

    for (const item of items) {
      const productCode =
        item.code || `${item.name.toLowerCase().replace(/\s+/g, "-")}`;

      const q = query(
        collection(db, this.AGGREGATES_COLLECTION),
        where("product_code", "==", productCode),
        limit(1)
      );
      const snapshot = await getDocs(q);

      if (snapshot.empty) {

        const aggregateRef = doc(collection(db, this.AGGREGATES_COLLECTION));
        batch.set(aggregateRef, {
          product_code: productCode,
          product_name: item.name,
          category: item.category || "Outros",
          total_purchases: 1,
          avg_price: item.total_price,
          min_price: item.total_price,
          max_price: item.total_price,
          last_purchase_date: Timestamp.fromDate(purchaseDate),
          updated_at: Timestamp.now(),
        });
      } else {

        const aggregateDoc = snapshot.docs[0];
        const data = aggregateDoc.data();
        const totalPurchases = data.total_purchases + 1;
        const newAvg =
          (data.avg_price * data.total_purchases + item.total_price) /
          totalPurchases;

        batch.update(aggregateDoc.ref, {
          total_purchases: totalPurchases,
          avg_price: newAvg,
          min_price: Math.min(data.min_price, item.total_price),
          max_price: Math.max(data.max_price, item.total_price),
          last_purchase_date: Timestamp.fromDate(purchaseDate),
          updated_at: Timestamp.now(),
        });
      }
    }

    await batch.commit();
  }

  private getMonthKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }

  private async saveToCache(data: any): Promise<void> {
    try {
      const cacheData = {
        data,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(this.CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.error("Erro ao salvar cache:", error);
    }
  }

  private async getFromCache(): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(this.CACHE_KEY);
      if (!cached) {
        return null;
      }

      const { data, timestamp } = JSON.parse(cached);
      const isExpired = Date.now() - timestamp > this.CACHE_EXPIRY;

      if (isExpired) {
        await this.clearCache();
        return null;
      }

      return data;
    } catch (error) {
      console.error("Erro ao buscar cache:", error);
      return null;
    }
  }

  private async clearCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.CACHE_KEY);
    } catch (error) {
      console.error("Erro ao limpar cache:", error);
    }
  }
}

export default new ProductHistoryService();
