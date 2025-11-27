import express, { Request, Response, NextFunction } from 'express';
import fetch from 'node-fetch';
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

const mockTokenResponse = () => ({
  access_token: 'mock-access-token',
  refresh_token: 'mock-refresh-token',
  token_type: 'Bearer',
  expires_in: 3600,
  scope: 'read_products read_orders',
  mock: true,
});

type CategoryNode = {
  id: string;
  name: string;
  description?: string;
  heroImage?: string;
  level?: number;
  children?: CategoryNode[];
};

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

const mapMagentoProduct = (item: any, options?: { includeAttributes?: boolean }) => {
  const image = item?.media_gallery_entries?.[0]?.file
    ? `${magentoBaseUrl}/media/catalog/product${item.media_gallery_entries[0].file}`
    : undefined;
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

const fetchProductsByIds = async (entityIds: Array<string | number>) => {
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
        .filter((child): child is CategoryNode => Boolean(child))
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

const magentoBaseUrl = process.env.MAGENTO_BASE_URL;
const magentoConsumerKey = process.env.MAGENTO_CONSUMER_KEY;
const magentoConsumerSecret = process.env.MAGENTO_CONSUMER_SECRET;
const magentoAccessToken = process.env.MAGENTO_ACCESS_TOKEN;
const magentoAccessTokenSecret = process.env.MAGENTO_ACCESS_TOKEN_SECRET;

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

const callMagento = async (endpoint: string, query?: QueryParams) => {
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
  const headers = magentoOAuth.toHeader(magentoOAuth.authorize(requestData, magentoToken));
  headers.Accept = 'application/json';
  const url = new URL(baseUrl);
  queryEntries.forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });
  const response = await fetch(url.toString(), {
    method: 'GET',
    headers,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`Magento error: ${JSON.stringify(payload)}`);
  }
  return payload;
};

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post('/zoey/token', async (req: Request, res: Response) => {
  const grantType = req.body.grant_type;
  const tokenUrl = process.env.ZOEY_TOKEN_URL ?? `${process.env.ZOEY_BASE_URL}/oauth/token`;
  const clientId = process.env.ZOEY_CLIENT_ID;
  const clientSecret = process.env.ZOEY_CLIENT_SECRET;
  const redirectUri = req.body.redirect_uri ?? process.env.ZOEY_REDIRECT_URI;

  if (!clientId || !clientSecret || !tokenUrl) {
    console.warn('[broker] Missing secrets, returning mock token');
    return res.status(200).json(mockTokenResponse());
  }

  const params = new URLSearchParams({
    grant_type: grantType,
    client_id: clientId,
    client_secret: clientSecret,
  });

  if (grantType === 'authorization_code') {
    params.append('code', req.body.code ?? '');
    params.append('code_verifier', req.body.code_verifier ?? '');
    params.append('redirect_uri', redirectUri ?? '');
  } else if (grantType === 'refresh_token') {
    params.append('refresh_token', req.body.refresh_token ?? '');
  } else if (grantType === 'client_credentials') {
    params.append('scope', req.body.scope ?? 'read_products read_orders');
  } else {
    return respondError(res, 400, 'Unsupported grant_type');
  }

  try {
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const data = await response.json();
    if (!response.ok) {
      return respondError(res, response.status, 'Zoey token exchange failed', data);
    }
    return res.json(data);
  } catch (error) {
    console.error('[broker] token exchange failed', error);
    return respondError(res, 502, 'Token exchange failed');
  }
});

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
      const categoryProducts = await callMagento(`/categories/${categoryId}/products`);
      const skus = Array.isArray(categoryProducts)
        ? (categoryProducts as Array<{ sku?: string }>)
            .map((item) => item?.sku)
            .filter((sku): sku is string => Boolean(sku))
        : [];
      if (!skus.length) {
        return res.json({
          data: [],
          pagination: {
            current_page: page,
            total_pages: 0,
            per_page: pageSize,
            total: 0,
          },
        });
      }
      const skuChunk = skus.join(',');
      appendFilter(filterGroup, 0, 'sku', skuChunk, 'in');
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
    const configurableOptions = (product.extension_attributes?.configurable_product_options ?? []).map(
      (option: any) => ({
        attributeId: option.attribute_id?.toString() ?? option.id?.toString() ?? '',
        attributeCode: option.attribute_code ?? option.label?.toLowerCase() ?? '',
        label: option.label,
        values: (option.values ?? []).map((value: any) => ({
          label: value.label,
          valueIndex: Number(value.value_index ?? value.value),
        })),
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

app.get('/api/orders', (_req: Request, res: Response) => {
  res.json({ data: [] });
});

app.listen(PORT, () => {
  console.log(`Proxy server listening on http://localhost:${PORT}`);
});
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
