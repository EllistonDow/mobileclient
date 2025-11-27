import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosRequestHeaders,
} from 'axios';
import { z } from 'zod';
import { env } from '@/src/config/env';
import { accessTokenOrNull, isTokenExpired, useAuthStore } from '@/src/state/useAuthStore';
import { zoeyAuthService } from '@/src/services/zoeyAuthService';

const productCoreSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  name: z.string(),
  sku: z.string().optional(),
  price: z.number().optional(),
  currency: z.string().optional(),
  image: z.string().url().optional(),
  short_description: z.string().optional(),
  in_stock: z.boolean().optional(),
  type: z.string().optional(),
  attributes: z.record(z.string()).optional(),
});

const configurableOptionSchema = z.object({
  attributeId: z.string().optional(),
  attributeCode: z.string().optional(),
  label: z.string().optional(),
  values: z.array(
    z.object({
      label: z.string().optional(),
      valueIndex: z.number(),
    }),
  ),
});

const productSchema = productCoreSchema.extend({
  configurableOptions: z.array(configurableOptionSchema).optional(),
  variants: z.array(productCoreSchema).optional(),
});

const productListSchema = z.object({
  data: z.array(productSchema),
  pagination: z
    .object({
      current_page: z.number(),
      total_pages: z.number(),
      per_page: z.number(),
      total: z.number(),
    })
    .optional(),
});

const categorySchema: z.ZodTypeAny = z.lazy(() =>
  z.object({
    id: z.union([z.string(), z.number()]).transform((value) => String(value)),
    name: z.string(),
    description: z.string().nullable().optional(),
    heroImage: z.string().nullable().optional(),
    level: z.number().optional(),
    children: z.array(categorySchema).optional(),
  }),
);

const categoryListSchema = z.object({
  data: z.array(categorySchema),
});

const orderSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  status: z.string(),
  created_at: z.string(),
  total: z.number().optional(),
  currency: z.string().optional(),
  items: z
    .array(
      z.object({
        id: z.union([z.string(), z.number()]).transform((value) => String(value)),
        name: z.string(),
        quantity: z.number().optional(),
      }),
    )
    .optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

const orderListSchema = z.object({
  data: z.array(orderSchema),
});

export type Product = z.infer<typeof productSchema>;
export type Order = z.infer<typeof orderSchema>;
export type Category = z.infer<typeof categorySchema>;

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
        const headers = (config.headers ??
          {}) as AxiosRequestHeaders & Record<string, string>;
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
  }) {
    const query: Record<string, string> = {};
    if (params?.page) {
      query.page = String(params.page);
    }
    if (params?.search) {
      query.search = params.search;
    }
    if (params?.categoryId) {
      query.categoryId = params.categoryId;
    }
    if (params?.sortField) {
      query.sortField = params.sortField;
    }
    if (params?.sortDirection) {
      query.sortDirection = params.sortDirection;
    }
    if (params?.pageSize) {
      query.pageSize = String(params.pageSize);
    }
    const data = await this.request<{ data: Product[]; pagination?: { current_page: number; total_pages: number; per_page: number; total: number } }>({
      method: 'GET',
      url: '/products',
      params: query,
    });
    return productListSchema.parse(data);
  }

  async getProduct(productId: string) {
    const data = await this.request<{ data: Product }>({
      method: 'GET',
      url: `/products/${productId}`,
    });
    return productSchema.parse(data.data);
  }

  async listOrders(params?: { status?: string }) {
    const data = await this.request<{ data: Order[] }>({
      method: 'GET',
      url: '/orders',
      params,
    });
    return orderListSchema.parse({ data: data.data });
  }

  async createOrder(payload: unknown) {
    return this.request({
      method: 'POST',
      url: '/orders',
      data: payload,
    });
  }

  async listCategories() {
    const data = await this.request<{ data: Category[] }>({
      method: 'GET',
      url: '/categories',
    });
    return categoryListSchema.parse({ data: data.data });
  }
}

export const zoeyClient = new ZoeyClient();
