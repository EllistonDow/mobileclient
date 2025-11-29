import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { activeSite } from '@/src/sites/config';
import { useAuthStore } from '@/src/state/useAuthStore';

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
  price?: number;
  currency?: string;
  image?: string;
};

export type Order = {
  id: string;
  status: string;
  created_at: string;
  total?: number;
  currency?: string;
  items?: OrderItem[];
  metadata?: Record<string, unknown>;
  tracking_number?: string;
  tracking_status?: string;
};

export type CreateOrderPayload = {
  items: Array<{
    productId: string;
    sku?: string;
    name: string;
    quantity: number;
    price: number;
    currency?: string;
    image?: string;
    parentSku?: string;
    configurableSelections?: Array<{ optionId: string; optionValue: number }>;
  }>;
  customer?: {
    id?: number;
    email?: string;
    name?: string;
  };
  shipping?: CheckoutAddressInput;
  billing?: CheckoutAddressInput;
  shippingMethod?: CheckoutShippingMethodInput;
  paymentMethod?: {
    method: string;
    additional_data?: Record<string, unknown>;
  };
  couponCode?: string;
  notes?: string;
};

export type CheckoutAddressInput = {
  addressId?: number;
  address?: AccountAddress;
};

export type CheckoutShippingMethodInput = {
  carrierCode?: string;
  methodCode?: string;
  label?: string;
};

export type ShippingMethodQuote = {
  id: string;
  carrierCode: string;
  methodCode: string;
  carrierTitle?: string;
  methodTitle?: string;
  label: string;
  amount: number;
  detail?: string;
  estimatedTransitDays?: number;
};

export type CheckoutShippingEstimatePayload = {
  items: CreateOrderPayload['items'];
  shippingAddressId?: number;
  shippingAddress?: AccountAddress;
};

export type PaymentMethodQuote = {
  code: string;
  title?: string;
  description?: string;
};

export type CheckoutPaymentMethodPayload = {
  items: CreateOrderPayload['items'];
};

export type ShipmentTracking = {
  tracking_number?: string;
  status_code?: string;
  status_description?: string;
  estimated_delivery?: string;
  carrier_code?: string;
  events?: Array<{
    status_code?: string;
    status_description?: string;
    event_date?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  }>;
};

export type Pagination = {
  current_page: number;
  total_pages: number;
  per_page: number;
  total: number;
};

export type AccountAddress = {
  id?: number;
  firstname?: string;
  lastname?: string;
  street?: string[];
  city?: string;
  region?: string | { region?: string };
  postcode?: string;
  country_id?: string;
  telephone?: string;
  default_billing?: boolean;
  default_shipping?: boolean;
};

export type AccountOrder = {
  id: string;
  status?: string;
  created_at?: string;
  total?: number;
  currency?: string;
  shipping_name?: string;
};

export type AccountOrderDetail = AccountOrder & {
  items?: Array<{ name?: string; sku?: string; qty_ordered?: number }>;
  billing_address?: Record<string, unknown>;
  shipping_address?: Record<string, unknown>;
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

type CreateOrderResponse = {
  order: Order;
};

type OrderDetailResponse = {
  order: Order;
};

type TrackingResponse = ShipmentTracking;

type AccountAddressesResponse = {
  addresses: AccountAddress[];
};

type AccountOrdersResponse = {
  orders: AccountOrder[];
};

type AccountOrderDetailResponse = {
  order: AccountOrderDetail;
};

const API_PREFIX = '/api';
const baseUrl = activeSite.proxyUrl.replace(/\/$/, '');

export class MagentoClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: baseUrl,
    });
    this.client.interceptors.request.use((config) => {
      const token = useAuthStore.getState().token;
      if (token) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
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
      url: `${API_PREFIX}/products`,
      params: query,
    });
  }

  async getProduct(productId: string): Promise<Product> {
    const payload = await this.request<ProductResponse>({
      method: 'GET',
      url: `${API_PREFIX}/products/${encodeURIComponent(productId)}`,
    });
    return payload.data;
  }

  async listCategories(): Promise<Category[]> {
    const payload = await this.request<CategoriesResponse>({
      method: 'GET',
      url: `${API_PREFIX}/categories`,
    });
    return payload.data;
  }

  async listOrders(params?: { status?: string }): Promise<Order[]> {
    const payload = await this.request<OrdersResponse>({
      method: 'GET',
      url: `${API_PREFIX}/orders`,
      params,
    });
    return payload.data;
  }

  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    const response = await this.request<CreateOrderResponse>({
      method: 'POST',
      url: `${API_PREFIX}/orders`,
      data: payload,
    });
    return response.order;
  }

  async estimateShippingMethods(payload: CheckoutShippingEstimatePayload): Promise<ShippingMethodQuote[]> {
    const response = await this.request<{ methods: ShippingMethodQuote[] }>({
      method: 'POST',
      url: '/checkout/shipping-methods',
      data: payload,
    });
    return response.methods ?? [];
  }

  async getPaymentMethods(payload: CheckoutPaymentMethodPayload): Promise<PaymentMethodQuote[]> {
    const response = await this.request<{ methods: PaymentMethodQuote[] }>({
      method: 'POST',
      url: '/checkout/payment-methods',
      data: payload,
    });
    return response.methods ?? [];
  }

  async getOrder(orderId: string): Promise<Order> {
    const payload = await this.request<OrderDetailResponse>({
      method: 'GET',
      url: `${API_PREFIX}/orders/${encodeURIComponent(orderId)}`,
    });
    return payload.order;
  }

  async trackShipment(trackingNumber: string): Promise<ShipmentTracking> {
    return this.request<TrackingResponse>({
      method: 'GET',
      url: '/shipstation/track',
      params: { trackingNumber },
    });
  }

  async getAccountAddresses(): Promise<AccountAddress[]> {
    const payload = await this.request<AccountAddressesResponse>({
      method: 'GET',
      url: '/account/addresses',
    });
    return payload.addresses;
  }

  async getAccountOrders(): Promise<AccountOrder[]> {
    const payload = await this.request<AccountOrdersResponse>({
      method: 'GET',
      url: '/account/orders',
    });
    return payload.orders;
  }

  async getAccountOrderDetail(orderId: string): Promise<AccountOrderDetail> {
    const payload = await this.request<AccountOrderDetailResponse>({
      method: 'GET',
      url: `/account/orders/${encodeURIComponent(orderId)}`,
    });
    return payload.order;
  }

  async updateAccountAddress(addressId: number | string, address: AccountAddress) {
    const payload = await this.request<{ address: AccountAddress }>({
      method: 'PUT',
      url: `/account/addresses/${addressId}`,
      data: address,
    });
    return payload.address;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    await this.request<{ success: boolean }>({
      method: 'POST',
      url: '/account/password',
      data: { currentPassword, newPassword },
    });
  }
}

export const magentoClient = new MagentoClient();
