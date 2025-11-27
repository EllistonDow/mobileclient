import axios, { AxiosInstance, AxiosRequestConfig, AxiosRequestHeaders } from 'axios';
import { env } from '@/src/config/env';
import { accessTokenOrNull, isTokenExpired, useAuthStore } from '@/src/state/useAuthStore';
import { zoeyAuthService } from '@/src/services/zoeyAuthService';

export type ConfigurableOption = {
  attributeId?: string;
  attributeCode?: string;
  label?: string;
  values?: Array<{
    label?: string;
    valueIndex: number;
  }>;
};

export type Product = {
  id: string;
  sku?: string;
  name: string;
  price?: number;
  currency?: string;
  image?: string;
  short_description?: string;
  in_stock?: boolean;
  type?: string;
  attributes?: Record<string, string>;
  configurableOptions?: ConfigurableOption[];
  variants?: Product[];
  gallery?: string[];
};

export type Category = {
  id: string;
  name: string;
  description?: string | null;
  heroImage?: string | null;
  level?: number;
  children?: Category[];
};

export type OrderItem = {
  id: string;
  name: string;
  quantity?: number;
};

export type Order = {
  id: string;
  status: string;
  created_at: string;
  total?: number;
  currency?: string;
  items?: OrderItem[];
  metadata?: Record<string, unknown>;
};

export type Pagination = {
  current_page: number;
  total_pages: number;
  per_page: number;
  total: number;
};

type ProductsResponse = {
  data: Product[];
  pagination?: Pagination;
};

type ProductResponse = {
  data: Product;
};

type CategoriesResponse = {
  data: Category[];
};

type OrdersResponse = {
  data: Order[];
};

const API_PREFIX = '/api';

export class ZoeyClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${env.zoeyBaseUrl}${API_PREFIX}`,
    });

    this.client.interceptors.request.use(async (config) => {
      let token = accessTokenOrNull();
      const { tokens, setTokens } = useAuthStore.getState();
      if (isTokenExpired(tokens) && tokens?.refreshToken) {
        const refreshed = await zoeyAuthService.refreshToken(tokens.refreshToken);
        const hydratedTokens = {
          accessToken: refreshed.access_token,
          refreshToken: refreshed.refresh_token ?? tokens.refreshToken,
          expiresAt: refreshed.expires_in,
          tokenType: refreshed.token_type,
          scope: refreshed.scope,
        };
        await setTokens(hydratedTokens);
        token = hydratedTokens.accessToken;
      }
      if (token) {
        const headers = (config.headers ?? {}) as AxiosRequestHeaders & Record<string, string>;
        headers.Authorization = `Bearer ${token}`;
        config.headers = headers;
      }
      return config;
    });
  }

  private async request<T>(config: AxiosRequestConfig): Promise<T> {
    const response = await this.client.request<T>(config);
    return response.data;
  }

  async listProducts(params?: {
    page?: number;
    search?: string;
    categoryId?: string;
    sortField?: string;
    sortDirection?: 'ASC' | 'DESC';
    pageSize?: number;
  }): Promise<ProductsResponse> {
    const query: Record<string, string> = {};
    if (params?.page) query.page = String(params.page);
    if (params?.search) query.search = params.search;
    if (params?.categoryId) query.categoryId = params.categoryId;
    if (params?.sortField) query.sortField = params.sortField;
    if (params?.sortDirection) query.sortDirection = params.sortDirection;
    if (params?.pageSize) query.pageSize = String(params.pageSize);
    return this.request<ProductsResponse>({
      method: 'GET',
      url: '/products',
      params: query,
    });
  }

  async getProduct(productId: string): Promise<Product> {
    const payload = await this.request<ProductResponse>({
      method: 'GET',
      url: `/products/${productId}`,
    });
    return payload.data;
  }

  async listCategories(): Promise<Category[]> {
    const payload = await this.request<CategoriesResponse>({
      method: 'GET',
      url: '/categories',
    });
    return payload.data;
  }

  async listOrders(params?: { status?: string }): Promise<Order[]> {
    const payload = await this.request<OrdersResponse>({
      method: 'GET',
      url: '/orders',
      params,
    });
    return payload.data;
  }

  async createOrder(payload: unknown) {
    return this.request({
      method: 'POST',
      url: '/orders',
      data: payload,
    });
  }
}

export const zoeyClient = new ZoeyClient();
