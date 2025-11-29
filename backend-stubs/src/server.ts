import express, { Request, Response, NextFunction } from 'express';
import fetch, { RequestInit } from 'node-fetch';
import dotenv from 'dotenv';
import morgan from 'morgan';
import OAuth from 'oauth-1.0a';
import crypto from 'crypto';
import cors from 'cors';

dotenv.config();

const app = express();
app.set('etag', false);
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use((req: Request, _res: Response, next: NextFunction) => {
  const requestIdHeader = req.headers['x-request-id'];
  const requestId = Array.isArray(requestIdHeader)
    ? requestIdHeader[0]
    : requestIdHeader ?? Math.random().toString(36).slice(2);

  req.logFields = {
    requestId,
    userAgent: req.headers['user-agent'] ?? 'unknown',
    ip: req.ip,
    path: req.originalUrl,
  };
  next();
});

const PORT = Number(process.env.PORT) || 8787;


type CategoryNode = {
  id: string;
  name: string;
  description?: string;
  heroImage?: string;
  level?: number;
  children?: CategoryNode[];
};

type DemoOrderLine = {
  productId: string;
  sku?: string;
  name: string;
  quantity: number;
  price: number;
  currency: string;
  image?: string;
  parentSku?: string;
  configurableSelections?: Array<{ optionId: string; optionValue: number }>;
};

type DemoCustomer = {
  id?: number;
  email?: string;
  name?: string;
};

type DemoOrder = {
  id: string;
  status: 'processing' | 'fulfilled';
  created_at: string;
  total: number;
  currency: string;
  lines: DemoOrderLine[];
  customer?: DemoCustomer;
  tracking_number: string;
  tracking_status: string;
};

const demoOrders: DemoOrder[] = [];

type MagentoCustomer = {
  id?: number;
  email?: string;
  firstname?: string;
  lastname?: string;
  addresses?: any[];
};

const magentoBaseUrl = process.env.MAGENTO_BASE_URL;
const magentoConsumerKey = process.env.MAGENTO_CONSUMER_KEY;
const magentoConsumerSecret = process.env.MAGENTO_CONSUMER_SECRET;
const magentoAccessToken = process.env.MAGENTO_ACCESS_TOKEN;
const magentoAccessTokenSecret = process.env.MAGENTO_ACCESS_TOKEN_SECRET;

const defaultCarrierCode = process.env.MAGENTO_DEFAULT_CARRIER_CODE ?? 'flatrate';
const defaultMethodCode = process.env.MAGENTO_DEFAULT_METHOD_CODE ?? 'flatrate';
const defaultPaymentMethod = process.env.MAGENTO_PAYMENT_METHOD ?? 'checkmo';
const useDemoOrders = process.env.MAGENTO_USE_DEMO_ORDERS === 'true' || !magentoBaseUrl;

const mockTrackingResponse = {
  tracking_number: 'MOCK123456789',
  status_code: 'IN_TRANSIT',
  status_description: 'Package departed facility',
  carrier_code: 'UPS',
  estimated_delivery: new Date(Date.now() + 3 * 86400000).toISOString(),
  events: [
    {
      status_code: 'IN_TRANSIT',
      status_description: 'Departed origin facility',
      event_date: new Date().toISOString(),
      city: 'Los Angeles',
      state: 'CA',
      postal_code: '90001',
      country: 'US',
    },
  ],
};

const generateOrderId = () => `NT-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 999)
  .toString()
  .padStart(3, '0')}`;

const generateTrackingNumber = () => `TRK${Math.floor(Math.random() * 10_000_000_000)
  .toString()
  .padStart(10, '0')}`;

const getBearerToken = (req: Request) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  return token;
};

const attributeOptionCache = new Map<string, { map: Map<number, string>; code?: string }>();

const getAttributeMeta = async (
  attributeId?: string,
): Promise<{ map: Map<number, string>; code?: string }> => {
  if (!attributeId) {
    return { map: new Map() };
  }
  const existing = attributeOptionCache.get(attributeId);
  if (existing) return existing;
  try {
    const payload = await callMagento(`/products/attributes/${encodeURIComponent(attributeId)}`);
    const map = new Map<number, string>();
    if (Array.isArray(payload?.options)) {
      payload.options.forEach((opt: any) => {
        const value = Number(opt.value);
        if (Number.isFinite(value) && opt.label) {
          map.set(value, opt.label as string);
        }
      });
    }
    const entry = { map, code: payload?.attribute_code as string | undefined };
    attributeOptionCache.set(attributeId, entry);
    return entry;
  } catch (error) {
    console.warn('[magento] attribute meta failed', attributeId, error);
    const entry = { map: new Map<number, string>() };
    attributeOptionCache.set(attributeId, entry);
    return entry;
  }
};

const mapMagentoProduct = (item: any, options?: { includeAttributes?: boolean }) => {
  const galleryEntries = Array.isArray(item?.media_gallery_entries) ? item.media_gallery_entries : [];
  const gallery = galleryEntries
    .map((entry: any) => entry?.file)
    .filter((file: unknown): file is string => typeof file === 'string')
    .map((file: string) => `${magentoBaseUrl}/media/catalog/product${file}`);
  const image = gallery[0];
  const shortDescription =
    item?.custom_attributes?.find((attr: any) => attr.attribute_code === 'short_description')?.value ?? '';
  const base: Record<string, any> = {
    id: item?.sku ?? item?.id?.toString(),
    sku: item?.sku,
    name: item?.name,
    price: item?.price ?? 0,
    currency: 'CAD',
    image,
    short_description: shortDescription,
    in_stock: item?.extension_attributes?.stock_item?.is_in_stock ?? true,
    type: item?.type_id,
    gallery,
  };
  if (options?.includeAttributes) {
    const attrMap: Record<string, string> = {};
    (item?.custom_attributes ?? []).forEach((attr: any) => {
      if (attr?.attribute_code && attr?.value !== undefined) {
        attrMap[attr.attribute_code] = String(attr.value);
      }
    });
    base.attributes = attrMap;
  }
  return base;
};

const fetchProductsByIds = async (entityIds: Array<string | number>): Promise<any[]> => {
  if (!entityIds.length) return [];
  const params = new URLSearchParams();
  params.append('searchCriteria[filterGroups][0][filters][0][field]', 'entity_id');
  params.append('searchCriteria[filterGroups][0][filters][0][value]', entityIds.join(','));
  params.append('searchCriteria[filterGroups][0][filters][0][conditionType]', 'in');
  params.append('searchCriteria[pageSize]', String(Math.min(entityIds.length, 50)));
  const payload = await callMagento('/products', params);
  return Array.isArray(payload.items) ? payload.items : [];
};

const mapCategoryNode = (node: any): CategoryNode | null => {
  if (!node || !node.id) return null;
  const description = node.custom_attributes?.find(
    (attr: any) => attr.attribute_code === 'description',
  )?.value;
  const imageName = node.image;
  const levelNumber = Number(node.level ?? 0);
  const children = Array.isArray(node.children_data)
    ? node.children_data
        .map(mapCategoryNode)
        .filter((child: CategoryNode | null): child is CategoryNode => Boolean(child))
    : [];
  return {
    id: node.id.toString(),
    name: node.name,
    description,
    heroImage: imageName ? `${magentoBaseUrl}/media/catalog/category/${imageName}` : undefined,
    level: levelNumber,
    children,
  };
};

const toRecord = (payload: unknown): Record<string, unknown> | undefined =>
  typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : undefined;

const respondError = (res: Response, status: number, message: string, meta?: unknown) => {
  const extra = toRecord(meta) ?? {};
  return res.status(status).json({ error: message, ...extra });
};

const normalizeOrderPayload = (payload: any): DemoOrderLine[] => {
  if (!payload || !Array.isArray(payload.items)) return [];
  return payload.items
    .map((item: any) => {
      const productId = typeof item.productId === 'string' ? item.productId : item.id ?? item.sku;
      if (!productId) return null;
      const quantity = Number(item.quantity ?? 0);
      const price = Number(item.price ?? 0);
      if (!Number.isFinite(quantity) || quantity <= 0) return null;
      if (!Number.isFinite(price) || price < 0) return null;
      return {
        productId,
        sku: typeof item.sku === 'string' ? item.sku : undefined,
        name: String(item.name ?? 'Untitled Product'),
        quantity,
        price,
        currency: typeof item.currency === 'string' ? item.currency : 'CAD',
        image: typeof item.image === 'string' ? item.image : undefined,
        parentSku: typeof item.parentSku === 'string' ? item.parentSku : undefined,
        configurableSelections: Array.isArray(item.configurableSelections)
          ? item.configurableSelections
              .map((selection: any) => {
                if (!selection || typeof selection.optionId !== 'string') {
                  return null;
                }
                const valueNumber = Number(selection.optionValue);
                if (!Number.isFinite(valueNumber)) {
                  return null;
                }
                return { optionId: selection.optionId, optionValue: valueNumber };
              })
              .filter(
                (
                  entry: { optionId: string; optionValue: number } | null,
                ): entry is { optionId: string; optionValue: number } => Boolean(entry),
              )
          : undefined,
      } satisfies DemoOrderLine;
    })
    .filter((line: DemoOrderLine | null): line is DemoOrderLine => Boolean(line));
};

const serializeOrder = (order: DemoOrder) => ({
  ...order,
  items: order.lines.map((line, index) => ({
    id: `${order.id}-${line.productId}-${index}`,
    sku: line.sku,
    name: line.name,
    quantity: line.quantity,
    price: line.price,
    currency: line.currency,
    image: line.image,
  })),
  tracking_number: order.tracking_number,
  tracking_status: order.tracking_status,
});

const ensureStreetArray = (street?: string[] | string) => {
  if (Array.isArray(street) && street.length) {
    return street;
  }
  if (typeof street === 'string' && street.trim().length) {
    return [street];
  }
  return ['Address line 1'];
};

const formatAddressForMagento = (address: any, customer: any) => {
  const regionObject = typeof address?.region === 'object' ? address.region : undefined;
  return {
    region: typeof address?.region === 'string' ? address.region : regionObject?.region,
    region_id: regionObject?.region_id,
    region_code: regionObject?.region_code,
    country_id: address?.country_id ?? 'CA',
    street: ensureStreetArray(address?.street),
    postcode: address?.postcode ?? '000000',
    city: address?.city ?? 'Calgary',
    firstname: address?.firstname ?? customer?.firstname ?? 'Studio',
    lastname: address?.lastname ?? customer?.lastname ?? 'Team',
    telephone: address?.telephone ?? '0000000000',
    email: customer?.email,
    same_as_billing: 0,
  };
};

const listCartItems = async (token: string) => {
  const items = await magentoCustomerRequest('/carts/mine/items', token);
  return Array.isArray(items) ? items : [];
};

const deleteCartItem = async (token: string, itemId: number | string) =>
  magentoCustomerRequest(`/carts/mine/items/${encodeURIComponent(String(itemId))}`, token, {
    method: 'DELETE',
  });

const syncCartItems = async (token: string, lines: DemoOrderLine[]) => {
  const quoteId = await createCustomerCart(token);
  const existing = await listCartItems(token);
  await Promise.all(
    existing.map((item: any) => deleteCartItem(token, item?.item_id ?? item?.itemId ?? item?.id ?? '')),
  );
  for (const line of lines) {
    await addItemToCart(token, quoteId, line);
  }
  return quoteId;
};

const clearCouponFromCart = async (token: string) =>
  magentoCustomerRequest('/carts/mine/coupons', token, { method: 'DELETE' }).catch(() => undefined);

const applyCouponToCart = async (token: string, code?: string) => {
  if (!code) return;
  await magentoCustomerRequest(`/carts/mine/coupons/${encodeURIComponent(code)}`, token, {
    method: 'PUT',
  });
};

const resolveCustomerAddress = (
  customer: MagentoCustomer,
  options: { addressId?: number; address?: Record<string, unknown> },
) => {
  const addresses = Array.isArray(customer?.addresses) ? customer.addresses : [];
  if (options.addressId) {
    const match = addresses.find((addr: any) => Number(addr?.id) === Number(options.addressId));
    if (match) return match;
  }
  if (options.address) {
    return options.address;
  }
  const defaults = addresses.find((addr: any) => addr?.default_shipping) ?? addresses[0];
  return defaults;
};

const magentoCustomerRequest = async (path: string, token: string, init?: RequestInit) => {
  if (!magentoBaseUrl) {
    throw new Error('Magento base URL missing');
  }
  const response = await fetch(`${magentoBaseUrl}/rest/V1${path}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const text = await response.text();
  let data: any = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    throw new Error(typeof data === 'string' ? data : JSON.stringify(data));
  }
  return data as MagentoCustomer;
};

const createCustomerCart = async (token: string): Promise<number | string> =>
  magentoCustomerRequest('/carts/mine', token, { method: 'POST' }) as Promise<number | string>;

const addItemToCart = async (token: string, quoteId: number | string, line: DemoOrderLine) => {
  const sku = line.parentSku ?? line.sku ?? line.productId;
  if (!sku) {
    throw new Error('Item SKU missing');
  }
  const payload: Record<string, any> = {
    cartItem: {
      quote_id: quoteId,
      sku,
      qty: line.quantity,
    },
  };
  if (Array.isArray(line.configurableSelections) && line.configurableSelections.length) {
    payload.cartItem.product_option = {
      extension_attributes: {
        configurable_item_options: line.configurableSelections.map((selection) => ({
          option_id: selection.optionId,
          option_value: String(selection.optionValue),
        })),
      },
    };
  }
  await magentoCustomerRequest('/carts/mine/items', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

const setShippingInformation = async (
  token: string,
  shippingAddress: Record<string, unknown>,
  billingAddress: Record<string, unknown>,
  method?: { carrierCode?: string; methodCode?: string },
) => {
  const carrier = method?.carrierCode ?? defaultCarrierCode;
  const methodCode = method?.methodCode ?? defaultMethodCode;
  await magentoCustomerRequest('/carts/mine/shipping-information', token, {
    method: 'POST',
    body: JSON.stringify({
      addressInformation: {
        shipping_address: shippingAddress,
        billing_address: billingAddress,
        shipping_carrier_code: carrier,
        shipping_method_code: methodCode,
      },
    }),
  });
};

const placeMagentoOrder = async (
  token: string,
  billingAddress: Record<string, unknown>,
  payment?: Record<string, unknown>,
): Promise<number | string> =>
  magentoCustomerRequest('/carts/mine/payment-information', token, {
    method: 'POST',
    body: JSON.stringify({
      paymentMethod:
        payment && Object.keys(payment).length
          ? payment
          : { method: defaultPaymentMethod },
      billing_address: billingAddress,
    }),
  }) as Promise<number | string>;

const fetchOrderTracking = async (order: any) => {
  const entityId = order?.entity_id;
  if (!entityId) return undefined;
  try {
    const params = new URLSearchParams();
    params.append('searchCriteria[filterGroups][0][filters][0][field]', 'order_id');
    params.append('searchCriteria[filterGroups][0][filters][0][value]', String(entityId));
    params.append('searchCriteria[filterGroups][0][filters][0][conditionType]', 'eq');
    const payload = await callMagento('/shipments', params);
    const shipments: any[] = Array.isArray(payload?.items) ? payload.items : [];
    for (const shipment of shipments) {
      const tracks: any[] = Array.isArray(shipment?.tracks) ? shipment.tracks : [];
      if (tracks.length) {
        return tracks[0];
      }
    }
  } catch (error) {
    console.warn('[magento] shipment fetch failed', error);
  }
  return undefined;
};

const mapMagentoOrder = async (order: any): Promise<DemoOrder> => {
  const track = await fetchOrderTracking(order);
  return {
    id: order?.increment_id ?? order?.entity_id?.toString() ?? generateOrderId(),
    status: order?.status ?? 'processing',
    created_at: order?.created_at ?? new Date().toISOString(),
    total: Number(order?.base_grand_total ?? order?.grand_total ?? 0),
    currency: order?.order_currency_code ?? order?.base_currency_code ?? 'CAD',
    lines: Array.isArray(order?.items)
      ? order.items.map((item: any) => ({
          productId: item?.item_id?.toString() ?? item?.sku ?? Math.random().toString(36).slice(2),
          sku: item?.sku,
          name: item?.name ?? 'SKU',
          quantity: Number(item?.qty_ordered ?? item?.qty ?? 0),
          price: Number(item?.base_price ?? item?.price ?? 0),
          currency: order?.order_currency_code ?? 'CAD',
          image: item?.extension_attributes?.product_image,
        }))
      : [],
    customer: {
      email: order?.customer_email,
      name: order?.billing_address?.firstname
        ? `${order.billing_address.firstname} ${order.billing_address.lastname ?? ''}`.trim()
        : undefined,
    },
    tracking_number:
      track?.track_number ?? order?.extension_attributes?.shipping_assignments?.[0]?.shipping?.tracks?.[0]?.track_number,
    tracking_status: track?.title ?? track?.carrier_code ?? order?.status ?? 'processing',
  };
};

const fetchMagentoOrderDetail = async (identifier: string | number) => {
  try {
    return await callMagento(`/orders/${encodeURIComponent(String(identifier))}`);
  } catch (error) {
    const params = new URLSearchParams();
    params.append('searchCriteria[filterGroups][0][filters][0][field]', 'increment_id');
    params.append('searchCriteria[filterGroups][0][filters][0][value]', String(identifier));
    params.append('searchCriteria[filterGroups][0][filters][0][conditionType]', 'eq');
    const payload = await callMagento('/orders', params);
    const items = Array.isArray(payload?.items) ? payload.items : [];
    if (!items.length) {
      throw error;
    }
    return items[0];
  }
};

const fetchCustomerOrders = async (customerId: number) => {
  const params = new URLSearchParams();
  params.append('searchCriteria[filterGroups][0][filters][0][field]', 'customer_id');
  params.append('searchCriteria[filterGroups][0][filters][0][value]', String(customerId));
  params.append('searchCriteria[filterGroups][0][filters][0][conditionType]', 'eq');
  params.append('searchCriteria[sortOrders][0][field]', 'created_at');
  params.append('searchCriteria[sortOrders][0][direction]', 'DESC');
  params.append('searchCriteria[pageSize]', '10');
  const payload = await callMagento('/orders', params);
  const items: any[] = Array.isArray(payload?.items) ? payload.items : [];
  const normalized = await Promise.all(items.map((order) => mapMagentoOrder(order)));
  return normalized;
};

const getCustomerFromToken = async (token: string): Promise<MagentoCustomer> => {
  if (!magentoBaseUrl) {
    throw new Error('Magento base URL missing');
  }
  const response = await fetch(`${magentoBaseUrl}/rest/V1/customers/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  const raw = await response.json();
  if (!response.ok) {
    throw new Error(typeof raw === 'string' ? raw : JSON.stringify(raw));
  }
  return raw as MagentoCustomer;
};

const magentoOAuth =
  magentoConsumerKey && magentoConsumerSecret && magentoAccessToken && magentoAccessTokenSecret
    ? new OAuth({
        consumer: {
          key: magentoConsumerKey,
          secret: magentoConsumerSecret,
        },
        signature_method: 'HMAC-SHA256',
        hash_function(baseString, key) {
          return crypto.createHmac('sha256', key).update(baseString).digest('base64');
        },
      })
    : null;

const magentoToken =
  magentoAccessToken && magentoAccessTokenSecret
    ? {
        key: magentoAccessToken,
        secret: magentoAccessTokenSecret,
      }
    : null;

type QueryParams = URLSearchParams | Record<string, string | string[]>;

const normalizeQueryEntries = (query?: QueryParams) => {
  const entries: Array<[string, string]> = [];
  if (!query) return entries;
  if (query instanceof URLSearchParams) {
    query.forEach((value, key) => {
      entries.push([key, value]);
    });
  } else {
    Object.entries(query).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((nested) => entries.push([key, nested]));
      } else {
        entries.push([key, value]);
      }
    });
  }
  return entries;
};

const toSignatureData = (entries: Array<[string, string]>) => {
  const data: Record<string, string | string[]> = {};
  entries.forEach(([key, value]) => {
    if (data[key] === undefined) {
      data[key] = value;
    } else if (Array.isArray(data[key])) {
      (data[key] as string[]).push(value);
    } else {
      data[key] = [data[key] as string, value];
    }
  });
  return data;
};

const callMagento = async (endpoint: string, query?: QueryParams): Promise<any> => {
  if (!magentoOAuth || !magentoToken || !magentoBaseUrl) {
    throw new Error('Magento credentials missing');
  }
  const baseUrl = `${magentoBaseUrl}/rest/V1${endpoint}`;
  const queryEntries = normalizeQueryEntries(query);
  const requestData = {
    url: baseUrl,
    method: 'GET',
    data: toSignatureData(queryEntries),
  };
  const signedHeaders = magentoOAuth.toHeader(magentoOAuth.authorize(requestData, magentoToken));
  const headers: Record<string, string> = {
    ...signedHeaders,
    Accept: 'application/json',
  };
  const url = new URL(baseUrl);
  queryEntries.forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });
  const response = await fetch(url.toString(), {
    method: 'GET',
    headers,
  });
  const payload: any = await response.json();
  if (!response.ok) {
    throw new Error(`Magento error: ${JSON.stringify(payload)}`);
  }
  return payload;
};

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post('/auth/login', async (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    return respondError(res, 400, 'username and password are required');
  }
  if (!magentoBaseUrl) {
    return respondError(res, 500, 'Magento base URL missing');
  }
  try {
    const response = await fetch(`${magentoBaseUrl}/rest/V1/integration/customer/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (!response.ok || typeof data !== 'string') {
      return respondError(res, response.status, 'Magento login failed', data);
    }
    return res.json({ token: data });
  } catch (error) {
    console.error('[auth] login failed', error);
    return respondError(res, 502, 'Login failed', error);
  }
});

app.get('/auth/profile', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer: any = await getCustomerFromToken(token);
    return res.json({ customer });
  } catch (error) {
    console.error('[auth] profile failed', error);
    return respondError(res, 502, 'Profile failed', error);
  }
});

app.get('/account/addresses', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer: any = await getCustomerFromToken(token);
    return res.json({ addresses: customer.addresses ?? [] });
  } catch (error) {
    console.error('[account] addresses failed', error);
    return respondError(res, 502, 'Addresses fetch failed', error);
  }
});

app.get('/account/orders', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer: any = await getCustomerFromToken(token);
    const params = new URLSearchParams();
    params.append('searchCriteria[filterGroups][0][filters][0][field]', 'customer_id');
    params.append('searchCriteria[filterGroups][0][filters][0][value]', String(customer.id));
    params.append('searchCriteria[filterGroups][0][filters][0][conditionType]', 'eq');
    params.append('searchCriteria[sortOrders][0][field]', 'created_at');
    params.append('searchCriteria[sortOrders][0][direction]', 'DESC');
    params.append('searchCriteria[pageSize]', '5');
    const payload = await callMagento('/orders', params);
    const items = Array.isArray(payload.items) ? payload.items : [];
    const orders = items.map((order: any) => ({
      id: order.increment_id ?? order.entity_id?.toString() ?? '',
      status: order.status,
      created_at: order.created_at,
      total: order.base_grand_total ?? order.grand_total,
      currency: order.order_currency_code ?? order.base_currency_code,
      shipping_name: order.billing_address?.firstname
        ? `${order.billing_address.firstname} ${order.billing_address.lastname ?? ''}`.trim()
        : customer.firstname,
    }));
    return res.json({ orders });
  } catch (error) {
    console.error('[account] orders failed', error);
    return respondError(res, 502, 'Orders fetch failed', error);
  }
});

app.get('/account/orders/:id', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  if (!magentoBaseUrl) {
    return respondError(res, 500, 'Magento base URL missing');
  }
  try {
    const customer: any = await getCustomerFromToken(token);
    const orderId = req.params.id;
    const response = await fetch(`${magentoBaseUrl}/rest/V1/orders/${encodeURIComponent(orderId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    const data: any = await response.json();
    if (!response.ok) {
      return respondError(res, response.status, 'Order detail failed', data);
    }
    if (data?.customer_id && Number(data.customer_id) !== Number(customer.id)) {
      return respondError(res, 403, 'Order does not belong to customer');
    }
    return res.json({ order: data });
  } catch (error) {
    console.error('[account] order detail failed', error);
    return respondError(res, 502, 'Order detail failed', error);
  }
});

app.put('/account/addresses/:id', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  if (!magentoBaseUrl) {
    return respondError(res, 500, 'Magento base URL missing');
  }
  const addressId = req.params.id;
  try {
    const response = await fetch(`${magentoBaseUrl}/rest/V1/customers/addresses/${encodeURIComponent(addressId)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req.body ?? {}),
    });
    const data = await response.json();
    if (!response.ok) {
      return respondError(res, response.status, 'Update address failed', data);
    }
    return res.json({ address: data });
  } catch (error) {
    console.error('[account] update address failed', error);
    return respondError(res, 502, 'Update address failed', error);
  }
});

app.post('/account/password', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization ?? '';
  const [, token] = authHeader.split(' ');
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  if (!magentoBaseUrl) {
    return respondError(res, 500, 'Magento base URL missing');
  }
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) {
    return respondError(res, 400, 'currentPassword and newPassword are required');
  }
  try {
    const customer: any = await getCustomerFromToken(token);
    const response = await fetch(`${magentoBaseUrl}/rest/V1/customers/password`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customerId: customer.id,
        currentPassword,
        newPassword,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      return respondError(res, response.status, 'Change password failed', data);
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('[account] change password failed', error);
    return respondError(res, 502, 'Change password failed', error);
  }
});

if (process.env.NODE_ENV !== 'production') {
  app.get('/debug/attribute/:code', async (req: Request, res: Response) => {
    try {
      const payload = await callMagento(`/products/attributes/${encodeURIComponent(req.params.code)}`);
      res.json(payload);
    } catch (error) {
      console.error('[debug attribute] failed', error);
      respondError(res, 500, 'attribute fetch failed', error);
    }
  });
}

app.get('/shipstation/track', async (req: Request, res: Response) => {
  const { trackingNumber, labelId } = req.query as { trackingNumber?: string; labelId?: string };
  if (!trackingNumber && !labelId) {
    return respondError(res, 400, 'trackingNumber or labelId is required');
  }

  const apiKey = process.env.SHIPSTATION_API_KEY;
  const apiSecret = process.env.SHIPSTATION_API_SECRET;
  const baseUrl = process.env.SHIPSTATION_BASE_URL ?? 'https://ssapi.shipstation.com';

  if (!apiKey || !apiSecret) {
    console.warn('[shipstation] Missing API keys, returning mock tracking');
    return res.json(mockTrackingResponse);
  }

  const query = new URLSearchParams();
  if (trackingNumber) query.append('trackingNumber', trackingNumber);
  if (labelId) query.append('labelId', labelId);

  try {
    const response = await fetch(`${baseUrl}/shipments/track?${query.toString()}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await response.json();
    if (!response.ok) {
      return respondError(res, response.status, 'ShipStation tracking failed', data);
    }
    return res.json(data);
  } catch (error) {
    console.error('[shipstation] tracking failed', error);
    return respondError(res, 502, 'Tracking lookup failed');
  }
});

app.get('/api/categories', async (_req: Request, res: Response) => {
  try {
    const payload = await callMagento('/categories');
    const normalizedRoot = mapCategoryNode(payload);
    const levelTwo = normalizedRoot?.children?.filter((cat) => (cat.level ?? 0) === 2) ?? [];
    res.json({ data: levelTwo });
  } catch (error) {
    console.error('[magento] categories failed', error);
    respondError(res, 502, 'Magento categories failed');
  }
});

app.get('/api/products', async (req: Request, res: Response) => {
  try {
    const { search, categoryId, sortField, sortDirection, page: pageParam, pageSize: pageSizeParam } = req.query as {
      search?: string;
      categoryId?: string;
      sortField?: string;
      sortDirection?: string;
      page?: string;
      pageSize?: string;
    };
    const rawPage = Number(pageParam);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
    const rawPageSize = Number(pageSizeParam);
    const pageSizeCandidate = Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 24;
    const pageSize = Math.min(Math.max(pageSizeCandidate, 6), 60);
    const params = new URLSearchParams();
    const appendFilter = (group: number, index: number, field: string, value: string, condition: string) => {
      params.append(`searchCriteria[filterGroups][${group}][filters][${index}][field]`, field);
      params.append(`searchCriteria[filterGroups][${group}][filters][${index}][value]`, value);
      params.append(`searchCriteria[filterGroups][${group}][filters][${index}][conditionType]`, condition);
    };
    let filterGroup = 0;
    if (categoryId) {
      appendFilter(filterGroup, 0, 'category_id', categoryId, 'eq');
      filterGroup += 1;
    }
    if (search) {
      appendFilter(filterGroup, 0, 'name', `%${search}%`, 'like');
      appendFilter(filterGroup, 1, 'sku', `%${search}%`, 'like');
      filterGroup += 1;
    }
    params.append('searchCriteria[currentPage]', String(page));
    params.append('searchCriteria[pageSize]', String(pageSize));
    if (sortField) {
      params.append('searchCriteria[sortOrders][0][field]', sortField);
      params.append(
        'searchCriteria[sortOrders][0][direction]',
        sortDirection && String(sortDirection).toUpperCase() === 'DESC' ? 'DESC' : 'ASC',
      );
    }
    const payload = await callMagento('/products', params);
    const items = Array.isArray(payload.items) ? payload.items : [];
    const mapped = items.map(mapMagentoProduct);
    const totalCount = Number(payload.total_count ?? items.length) || 0;
    const totalPages = pageSize ? Math.ceil(totalCount / pageSize) : 0;
    res.json({
      data: mapped,
      pagination: {
        current_page: page,
        total_pages: totalPages,
        per_page: pageSize,
        total: totalCount,
      },
    });
  } catch (error) {
    console.error('[magento] products failed', error);
    respondError(res, 502, 'Magento products failed');
  }
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
  try {
    const productId = req.params.id;
    let product: any;
    if (/^\d+$/.test(productId)) {
      const params = new URLSearchParams();
      const key = (field: string) => `searchCriteria[filterGroups][0][filters][0][${field}]`;
      params.append(key('field'), 'entity_id');
      params.append(key('value'), productId);
      params.append(key('conditionType'), 'eq');
      params.append('searchCriteria[pageSize]', '1');
      const payload = await callMagento('/products', params);
      product = payload?.items?.[0];
    } else {
      product = await callMagento(`/products/${encodeURIComponent(productId)}`);
    }
    if (!product) {
      return respondError(res, 404, 'Product not found');
    }
    const detail = mapMagentoProduct(product, { includeAttributes: true });
    const rawOptions = product.extension_attributes?.configurable_product_options ?? [];
    const configurableOptions = await Promise.all(
      rawOptions.map(async (option: any) => {
        const attributeId = option.attribute_id?.toString();
        const meta = await getAttributeMeta(attributeId);
        const attributeCode = option.attribute_code ?? meta.code;
        const labelMap = meta.map;
        return {
          attributeId: option.attribute_id?.toString() ?? option.id?.toString() ?? '',
          attributeCode,
          label: option.label,
          values: (option.values ?? []).map((value: any) => {
            const index = Number(value.value_index ?? value.value);
            const fallbackLabel =
              value.label ??
              value.extension_attributes?.label ??
              labelMap.get(index) ??
              value.value_index?.toString() ??
              value.value?.toString() ??
              '';
            return {
              label: fallbackLabel,
              valueIndex: index,
            };
          }),
        };
      }),
    );

    let variants: Array<Record<string, unknown>> = [];
    if (product.type_id === 'configurable') {
      const links = product.extension_attributes?.configurable_product_links ?? [];
      if (links.length) {
        const childItems = await fetchProductsByIds(links.slice(0, 24));
        variants = childItems.map((item: any) => mapMagentoProduct(item, { includeAttributes: true }));
      }
    }

    res.json({
      data: {
        ...detail,
        configurableOptions,
        variants,
      },
    });
  } catch (error) {
    console.error('[magento] product detail failed', error);
    respondError(res, 502, 'Magento product detail failed');
  }
});

app.post('/checkout/shipping-methods', async (req: Request, res: Response) => {
  const lines = normalizeOrderPayload(req.body);
  if (!lines.length) {
    return respondError(res, 400, 'At least one line item is required');
  }
  if (useDemoOrders) {
    return res.json({
      methods: [
        {
          id: 'demo_flatrate',
          carrierCode: 'flatrate',
          methodCode: 'flatrate',
          carrierTitle: 'Flat Rate',
          methodTitle: 'Standard',
          label: 'Standard Shipping (5-7 business days)',
          amount: 9.99,
        },
      ],
    });
  }
  const token = getBearerToken(req);
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer = await getCustomerFromToken(token);
    const shippingOptions =
      req.body?.shipping ?? {
        addressId: req.body?.shippingAddressId,
        address: req.body?.shippingAddress,
      };
    const shippingSource = resolveCustomerAddress(customer, shippingOptions);
    if (!shippingSource) {
      return respondError(res, 400, 'Shipping address is required');
    }
    const shippingAddress = formatAddressForMagento(shippingSource, customer);
    await syncCartItems(token, lines);
    const methods = await magentoCustomerRequest('/carts/mine/estimate-shipping-methods', token, {
      method: 'POST',
      body: JSON.stringify({ address: shippingAddress }),
    });
    const normalized = (Array.isArray(methods) ? methods : []).map((method: any) => ({
      id: `${method.carrier_code ?? 'carrier'}_${method.method_code ?? 'method'}`,
      carrierCode: method.carrier_code,
      methodCode: method.method_code,
      carrierTitle: method.carrier_title,
      methodTitle: method.method_title,
      label:
        method.method_title && method.carrier_title
          ? `${method.method_title} • ${method.carrier_title}`
          : method.method_title ?? method.carrier_title ?? method.method_code,
      amount: Number(method.amount ?? method.price ?? 0),
      detail: method.carrier_title,
      estimatedTransitDays: method.extension_attributes?.transit_day,
    }));
    return res.json({ methods: normalized });
  } catch (error) {
    console.error('[checkout] shipping methods failed', error);
    return respondError(res, 502, 'Shipping methods failed', error);
  }
});

app.post('/checkout/payment-methods', async (req: Request, res: Response) => {
  const lines = normalizeOrderPayload(req.body);
  if (!lines.length) {
    return respondError(res, 400, 'At least one line item is required');
  }
  if (useDemoOrders) {
    return res.json({
      methods: [
        { code: 'stripe_payments', title: 'Pay with Card' },
        { code: 'checkmo', title: 'Check / Money Order' },
      ],
    });
  }
  const token = getBearerToken(req);
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    await syncCartItems(token, lines);
    const methods = await magentoCustomerRequest('/carts/mine/payment-methods', token);
    return res.json({ methods: Array.isArray(methods) ? methods : [] });
  } catch (error) {
    console.error('[checkout] payment methods failed', error);
    return respondError(res, 502, 'Payment methods failed', error);
  }
});

app.get('/api/orders', async (req: Request, res: Response) => {
  if (useDemoOrders) {
    const token = getBearerToken(req);
    if (!token) {
      return res.json({ data: demoOrders.map(serializeOrder) });
    }
    try {
      const customer = await getCustomerFromToken(token);
      const email = customer?.email?.toLowerCase();
      const data = demoOrders
        .filter((order) => (email ? order.customer?.email?.toLowerCase() === email : true))
        .map(serializeOrder);
      return res.json({ data });
    } catch (error) {
      console.error('[orders] demo lookup failed', error);
      return respondError(res, 502, 'Demo orders failed', error);
    }
  }
  const token = getBearerToken(req);
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer = await getCustomerFromToken(token);
    if (!customer?.id) {
      return respondError(res, 400, 'Customer profile missing id');
    }
    const orders = await fetchCustomerOrders(customer.id);
    res.json({ data: orders.map(serializeOrder) });
  } catch (error) {
    console.error('[orders] fetch failed', error);
    respondError(res, 502, 'Magento orders failed', error);
  }
});

app.get('/api/orders/:id', async (req: Request, res: Response) => {
  if (useDemoOrders) {
    const order = demoOrders.find((entry) => entry.id === req.params.id);
    if (!order) {
      return respondError(res, 404, 'Order not found');
    }
    return res.json({ order: serializeOrder(order) });
  }
  const token = getBearerToken(req);
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer = await getCustomerFromToken(token);
    const raw = await fetchMagentoOrderDetail(req.params.id);
    if (!raw) {
      return respondError(res, 404, 'Order not found');
    }
    if (customer?.id && raw?.customer_id && Number(raw.customer_id) !== Number(customer.id)) {
      return respondError(res, 403, 'Order does not belong to customer');
    }
    const normalized = await mapMagentoOrder(raw);
    return res.json({ order: serializeOrder(normalized) });
  } catch (error) {
    console.error('[orders] detail failed', error);
    return respondError(res, 502, 'Magento order detail failed', error);
  }
});

app.post('/api/orders', async (req: Request, res: Response) => {
  const lines = normalizeOrderPayload(req.body);
  if (!lines.length) {
    return respondError(res, 400, 'At least one line item is required');
  }
  if (useDemoOrders) {
    const currency = lines[0]?.currency ?? 'CAD';
    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const order: DemoOrder = {
      id: generateOrderId(),
      status: 'processing',
      created_at: new Date().toISOString(),
      total,
      currency,
      lines,
      customer: req.body?.customer,
      tracking_number: generateTrackingNumber(),
      tracking_status: mockTrackingResponse.status_description,
    };
    demoOrders.unshift(order);
    return res.status(201).json({ order: serializeOrder(order) });
  }

  const token = getBearerToken(req);
  if (!token) {
    return respondError(res, 401, 'Missing bearer token');
  }
  try {
    const customer = await getCustomerFromToken(token);
    const shippingOptions =
      req.body?.shipping ?? {
        addressId: req.body?.shippingAddressId,
        address: req.body?.shippingAddress,
      };
    const billingOptions =
      req.body?.billing ?? {
        addressId: req.body?.billingAddressId,
        address: req.body?.billingAddress,
      };
    const shippingSource = resolveCustomerAddress(customer, shippingOptions);
    const billingSource = resolveCustomerAddress(customer, billingOptions) ?? shippingSource;
    if (!shippingSource) {
      return respondError(res, 400, 'Shipping address is required');
    }
    const shippingAddress = formatAddressForMagento(shippingSource, customer);
    const billingAddress = formatAddressForMagento(billingSource ?? shippingSource, customer);

    await syncCartItems(token, lines);

    if (req.body?.couponCode) {
      await clearCouponFromCart(token);
      await applyCouponToCart(token, String(req.body.couponCode));
    } else {
      await clearCouponFromCart(token);
    }

    await setShippingInformation(token, shippingAddress, billingAddress, req.body?.shippingMethod);
    const orderIdentifier = await placeMagentoOrder(token, billingAddress, req.body?.paymentMethod);
    const raw = await fetchMagentoOrderDetail(orderIdentifier);
    const normalized = await mapMagentoOrder(raw);
    return res.status(201).json({ order: serializeOrder(normalized) });
  } catch (error) {
    console.error('[orders] checkout failed', error);
    return respondError(res, 502, 'Checkout failed', error);
  }
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Proxy server listening on http://localhost:${PORT}`);
  });
}

export { app };
export default app;
declare global {
  namespace Express {
    interface Request {
      logFields?: {
        requestId: string;
        userAgent: string;
        ip: string | undefined;
        path: string;
      };
    }
  }
}
