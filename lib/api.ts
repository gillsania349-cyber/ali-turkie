import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { tokenStorage } from './auth';
import { buildWholesaleProductsQuery } from '@/lib/wholesale/product-query';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) {
    super(message);
    this.name = 'ApiError';
  }
}

// Create axios instance
// Don't set default Content-Type - will be set per request based on data type
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
});

// Request interceptor to add auth headers
axiosInstance.interceptors.request.use(
  (config) => {
    // Add access token to requests if available
    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Don't set Content-Type for FormData - let browser set it with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Track if we're currently refreshing to avoid multiple refresh calls
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// Response interceptor for error handling and token refresh
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // Handle 401 Unauthorized - token expired
    // Skip refresh logic for auth endpoints — a 401 there means bad credentials,
    // not an expired session.
    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint = /^\/auth\/(login|signup|forgot-password|reset-password|verify-email|resend-otp)/.test(requestUrl);

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosInstance(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = tokenStorage.getRefreshToken();

      if (!refreshToken) {
        // No refresh token, logout user
        tokenStorage.clearTokens();
        window.dispatchEvent(new Event('authChange'));
        processQueue(new Error('No refresh token'), null);
        isRefreshing = false;
        throw new ApiError(401, 'Session expired. Please log in again.');
      }

      try {
        // Call refresh endpoint (use axiosInstance to avoid circular dependency)
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        }, {
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const { access_token, refresh_token } = response.data;

        // Update tokens in storage
        tokenStorage.setTokens(access_token, refresh_token);

        // Update authorization header
        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        // Process queued requests
        processQueue(null, access_token);
        isRefreshing = false;

        // Retry original request
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // Refresh failed, logout user
        tokenStorage.clearTokens();
        window.dispatchEvent(new Event('authChange'));
        processQueue(refreshError, null);
        isRefreshing = false;
        throw new ApiError(401, 'Session expired. Please log in again.');
      }
    }

    // Handle other errors
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const responseData = error.response.data as any;

      // Try to extract error message from various formats
      let message =
        responseData?.message ||
        responseData?.error ||
        (typeof responseData === 'string' ? responseData : null) ||
        error.message ||
        `HTTP error! status: ${status}`;

      // Handle validation errors (often in message array format)
      if (Array.isArray(responseData?.message)) {
        message = responseData.message.join(', ');
      }

      throw new ApiError(status, message, responseData);
    } else if (error.request) {
      // Request made but no response received
      throw new ApiError(0, 'Network error. Please check if the backend server is running.');
    } else {
      // Something else happened
      throw new ApiError(0, error.message || 'An unexpected error occurred');
    }
  }
);

export const api = {
  async get<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    const config: AxiosRequestConfig = {};
    if (headers) {
      config.headers = headers;
    }
    const response = await axiosInstance.get<T>(endpoint, config);
    return response.data;
  },

  async post<T>(endpoint: string, data?: any, headers?: Record<string, string>, isFormData = false): Promise<T> {
    const config: AxiosRequestConfig = {};

    // For FormData, don't set Content-Type - let browser set it with boundary
    if (isFormData || data instanceof FormData) {
      // Set headers but explicitly exclude Content-Type
      if (headers) {
        config.headers = {};
        Object.keys(headers).forEach(key => {
          if (key.toLowerCase() !== 'content-type') {
            config.headers![key] = headers[key];
          }
        });
      }
    } else {
      // For non-FormData, set Content-Type to application/json
      if (headers) {
        config.headers = { ...headers };
      }
      if (!config.headers?.['Content-Type']) {
        config.headers = { ...config.headers, 'Content-Type': 'application/json' };
      }
    }

    const response = await axiosInstance.post<T>(endpoint, data, config);
    return response.data;
  },

  async put<T>(endpoint: string, data?: any, headers?: Record<string, string>, isFormData = false): Promise<T> {
    const config: AxiosRequestConfig = {};
    if (headers) {
      config.headers = headers;
    }
    if (isFormData) {
      // Axios automatically sets Content-Type to multipart/form-data with boundary
      // when data is FormData, so we explicitly remove it here if it was set to application/json
      config.headers = {
        ...config.headers,
        'Content-Type': undefined,
      };
    }
    const response = await axiosInstance.put<T>(endpoint, data, config);
    return response.data;
  },

  async delete<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    const config: AxiosRequestConfig = {};
    if (headers) {
      config.headers = headers;
    }
    const response = await axiosInstance.delete<T>(endpoint, config);
    return response.data;
  },

  async patch<T>(endpoint: string, data?: any, headers?: Record<string, string>): Promise<T> {
    const config: AxiosRequestConfig = {};
    if (headers) {
      config.headers = headers;
    }
    const response = await axiosInstance.patch<T>(endpoint, data, config);
    return response.data;
  },
};

// Auth API functions
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),

  signup: (fullName: string, email: string, password: string) =>
    api.post('/auth/signup', { fullName, email, password }),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),

  verifyEmail: (email: string, code: string) =>
    api.post('/auth/verify-email', { email, code }),

  resendOtp: (email: string, purpose: 'signup' | 'reset') =>
    api.post('/auth/resend-otp', { email, purpose }),

  resetPassword: (email: string, code: string, password: string) =>
    api.post('/auth/reset-password', { email, code, password }),

  getGoogleAuthUrl: () =>
    api.get('/auth/oauth/google'),

  getFacebookAuthUrl: () =>
    api.get('/auth/oauth/facebook'),

  getMe: (accessToken: string) =>
    api.get('/auth/me', { Authorization: `Bearer ${accessToken}` }),

  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
};

// Brand API functions
export const brandApi = {
  registerBrand: (data: any, accessToken: string) =>
    api.post('/wholesale-brands/register', data, { Authorization: `Bearer ${accessToken}` }),

  getMyBrand: (accessToken: string) =>
    api.get('/wholesale-brands/my-brand', { Authorization: `Bearer ${accessToken}` }),

  // Public: approved brands (no auth) — used by the homepage featured brands.
  getApprovedBrands: (page = 1, limit = 20, search?: string) => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (search) params.append('search', search);
    return api.get(`/wholesale-brands/approved?${params.toString()}`);
  },

  updateMyBrand: (data: any, accessToken: string) =>
    api.put('/wholesale-brands/my-brand', data, { Authorization: `Bearer ${accessToken}` }),

  getAllBrands: (accessToken: string, status?: 'pending' | 'approved' | 'rejected', page = 1, limit = 12, search?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    return api.get(`/wholesale-brands/admin/all?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  getPendingBrands: (accessToken: string, page = 1, limit = 12, search?: string) => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    return api.get(`/wholesale-brands/admin/pending?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  updateBrandStatus: (brandId: string, status: 'approved' | 'rejected', accessToken: string) =>
    api.patch(`/wholesale-brands/admin/${brandId}/status`, { status }, { Authorization: `Bearer ${accessToken}` }),

  uploadBrandImage: (file: File, imageType: 'logo' | 'cover', accessToken: string) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('imageType', imageType);
    return api.post<{ url?: string }>('/wholesale-brands/my-brand/upload-image', formData, { Authorization: `Bearer ${accessToken}` }, true);
  },

  getCategories: (accessToken: string, includeInactive = false) =>
    api.get(`/wholesale-brands/categories?includeInactive=${includeInactive}`, { Authorization: `Bearer ${accessToken}` }),

  getSubcategoriesByCategory: (categoryId: string, accessToken: string, includeInactive = false) =>
    api.get(
      `/wholesale-brands/categories/${categoryId}/subcategories?includeInactive=${includeInactive}`,
      { Authorization: `Bearer ${accessToken}` },
    ),

  listMessages: (accessToken: string) =>
    api.get('/wholesale-brands/my-brand/messages', { Authorization: `Bearer ${accessToken}` }),

  getMessageThread: (threadId: string, accessToken: string) =>
    api.get(`/wholesale-brands/my-brand/messages/${threadId}`, { Authorization: `Bearer ${accessToken}` }),

  replyMessage: (threadId: string, body: string, accessToken: string) =>
    api.post(`/wholesale-brands/my-brand/messages/${threadId}/reply`, { body }, { Authorization: `Bearer ${accessToken}` }),

  notificationSummary: (accessToken: string) =>
    api.get('/wholesale-brands/my-brand/notifications/summary', { Authorization: `Bearer ${accessToken}` }),

  listNotifications: (accessToken: string) =>
    api.get('/wholesale-brands/my-brand/notifications', { Authorization: `Bearer ${accessToken}` }),

  markNotificationRead: (id: string, accessToken: string) =>
    api.post(`/wholesale-brands/my-brand/notifications/${id}/read`, {}, { Authorization: `Bearer ${accessToken}` }),

  markAllNotificationsRead: (accessToken: string) =>
    api.post('/wholesale-brands/my-brand/notifications/read-all', {}, { Authorization: `Bearer ${accessToken}` }),

  // Public endpoints (no auth required)
  getBrandProfile: (brandId: string) =>
    api.get(`/wholesale-brands/profile/${brandId}`),

  getBrandProducts: (brandId: string, page = 1, limit = 20) =>
    api.get(`/wholesale-brands/profile/${brandId}/products?page=${page}&limit=${limit}`),
};

// Retail Brand API functions
export const retailBrandApi = {
  registerBrand: (data: any, accessToken: string) =>
    api.post('/retail-brands/register', data, { Authorization: `Bearer ${accessToken}` }),

  getMyBrand: (accessToken: string) =>
    api.get('/retail-brands/my-brand', { Authorization: `Bearer ${accessToken}` }),

  updateMyBrand: (data: any, accessToken: string) =>
    api.put('/retail-brands/my-brand', data, { Authorization: `Bearer ${accessToken}` }),

  getAllBrands: (accessToken: string, status?: 'pending' | 'approved' | 'rejected', page = 1, limit = 12, search?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    return api.get(`/retail-brands/admin/all?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  getPendingBrands: (accessToken: string, page = 1, limit = 12, search?: string) => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    return api.get(`/retail-brands/admin/pending?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  updateBrandStatus: (brandId: string, status: 'approved' | 'rejected', accessToken: string, rejectionReason?: string) =>
    api.patch(`/retail-brands/admin/${brandId}/status`, { status, rejectionReason }, { Authorization: `Bearer ${accessToken}` }),

  uploadBrandImage: (file: File, imageType: 'logo' | 'cover', accessToken: string) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('imageType', imageType);
    return api.post<{ url?: string }>('/retail-brands/my-brand/upload-image', formData, { Authorization: `Bearer ${accessToken}` }, true);
  },

  listMessages: (accessToken: string) =>
    api.get('/retail-brands/my-brand/messages', { Authorization: `Bearer ${accessToken}` }),

  getMessageThread: (threadId: string, accessToken: string) =>
    api.get(`/retail-brands/my-brand/messages/${threadId}`, { Authorization: `Bearer ${accessToken}` }),

  replyMessage: (threadId: string, body: string, accessToken: string) =>
    api.post(`/retail-brands/my-brand/messages/${threadId}/reply`, { body }, { Authorization: `Bearer ${accessToken}` }),

  notificationSummary: (accessToken: string) =>
    api.get('/retail-brands/my-brand/notifications/summary', { Authorization: `Bearer ${accessToken}` }),

  listNotifications: (accessToken: string) =>
    api.get('/retail-brands/my-brand/notifications', { Authorization: `Bearer ${accessToken}` }),

  markNotificationRead: (id: string, accessToken: string) =>
    api.post(`/retail-brands/my-brand/notifications/${id}/read`, {}, { Authorization: `Bearer ${accessToken}` }),

  markAllNotificationsRead: (accessToken: string) =>
    api.post('/retail-brands/my-brand/notifications/read-all', {}, { Authorization: `Bearer ${accessToken}` }),

  // Public endpoints (no auth required)
  getBrandProfile: (brandId: string) =>
    api.get(`/retail-brands/profile/${brandId}`),

  getBrandProducts: (brandId: string, page = 1, limit = 20) =>
    api.get(`/retail-brands/profile/${brandId}/products?page=${page}&limit=${limit}`),
};

/** Seller notification badge counts — use this instead of brandApi.notificationSummary when HMR may be stale. */
export function getSellerNotificationSummary(section: 'wholesale' | 'retail', accessToken: string) {
  const base = section === 'retail' ? '/retail-brands' : '/wholesale-brands';
  return api.get(`${base}/my-brand/notifications/summary`, {
    Authorization: `Bearer ${accessToken}`,
  });
}

export function listSellerNotifications(section: 'wholesale' | 'retail', accessToken: string) {
  const base = section === 'retail' ? '/retail-brands' : '/wholesale-brands';
  return api.get(`${base}/my-brand/notifications`, {
    Authorization: `Bearer ${accessToken}`,
  });
}

export function markSellerNotificationRead(section: 'wholesale' | 'retail', id: string, accessToken: string) {
  const base = section === 'retail' ? '/retail-brands' : '/wholesale-brands';
  return api.post(`${base}/my-brand/notifications/${id}/read`, {}, {
    Authorization: `Bearer ${accessToken}`,
  });
}

export function markAllSellerNotificationsRead(section: 'wholesale' | 'retail', accessToken: string) {
  const base = section === 'retail' ? '/retail-brands' : '/wholesale-brands';
  return api.post(`${base}/my-brand/notifications/read-all`, {}, {
    Authorization: `Bearer ${accessToken}`,
  });
}

// Retail Products API functions
export const retailProductsApi = {
  // List the user's own wholesale products that can be imported into retail.
  getImportableWholesale: (accessToken: string) =>
    api.get('/retail-products/importable-wholesale', {
      Authorization: `Bearer ${accessToken}`,
    }),

  // Import one of the user's wholesale products into their retail store.
  importFromWholesale: (data: any, accessToken: string) =>
    api.post('/retail-products/import-wholesale', data, {
      Authorization: `Bearer ${accessToken}`,
    }),

  // Fetch a single owned product (hydrated with images + variations) for editing.
  getMyProduct: (productId: string, accessToken: string) =>
    api.get(`/retail-products/my-products/${productId}`, {
      Authorization: `Bearer ${accessToken}`,
    }),

  // Update an owned product (name, slug, images, variations, category, etc.).
  updateMyProduct: (productId: string, data: any, accessToken: string) =>
    api.put(`/retail-products/my-products/${productId}`, data, {
      Authorization: `Bearer ${accessToken}`,
    }),

  // Upload a product image; returns { url } to attach via updateMyProduct.
  uploadProductImage: (file: File, accessToken: string) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/retail-products/upload-image', formData, {
      Authorization: `Bearer ${accessToken}`,
    }, true);
  },
};

// Categories API functions (Admin only)
export const categoriesApi = {
  getAllCategories: (accessToken: string, includeInactive = false) =>
    api.get(`/admin/categories?includeInactive=${includeInactive}`, { Authorization: `Bearer ${accessToken}` }),

  getCategoryById: (categoryId: string, accessToken: string) =>
    api.get(`/admin/categories/${categoryId}`, { Authorization: `Bearer ${accessToken}` }),

  createCategory: (data: any, accessToken: string) =>
    api.post('/admin/categories', data, { Authorization: `Bearer ${accessToken}` }),

  uploadCategoryImage: (file: File, accessToken: string) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/admin/categories/upload-image', formData, {
      Authorization: `Bearer ${accessToken}`,
    }, true);
  },

  updateCategory: (categoryId: string, data: FormData | any, accessToken: string) => {
    if (data instanceof FormData) {
      return api.put(`/admin/categories/${categoryId}`, data, { Authorization: `Bearer ${accessToken}` }, true);
    }
    return api.put(`/admin/categories/${categoryId}`, data, { Authorization: `Bearer ${accessToken}` });
  },

  deleteCategory: (categoryId: string, accessToken: string) =>
    api.delete(`/admin/categories/${categoryId}`, { Authorization: `Bearer ${accessToken}` }),

  createSubcategory: (data: any, accessToken: string) =>
    api.post('/admin/categories/subcategories', data, { Authorization: `Bearer ${accessToken}` }),

  getSubcategoriesByCategory: (categoryId: string, accessToken: string, includeInactive = false) =>
    api.get(`/admin/categories/subcategories/category/${categoryId}?includeInactive=${includeInactive}`, { Authorization: `Bearer ${accessToken}` }),

  updateSubcategory: (subcategoryId: string, data: any, accessToken: string) =>
    api.put(`/admin/categories/subcategories/${subcategoryId}`, data, { Authorization: `Bearer ${accessToken}` }),

  deleteSubcategory: (subcategoryId: string, accessToken: string) =>
    api.delete(`/admin/categories/subcategories/${subcategoryId}`, { Authorization: `Bearer ${accessToken}` }),
};

// Public Categories API functions (no auth required)
export const publicCategoriesApi = {
  /**
   * `scope` limits the list to categories that have products in that
   * marketplace, so a menu never offers a category that is empty on the page
   * it links to. Omit it for the union across all three.
   */
  getAllCategories: (scope?: 'wholesale' | 'retail' | 'social') =>
    api.get(scope ? `/categories?scope=${scope}` : '/categories'),

  getCategoryBySlug: (slug: string) =>
    api.get(`/categories/${slug}`),
};

// Products API functions
export const productsApi = {
  createProduct: (data: any, accessToken: string) =>
    api.post('/wholesale-products', data, { Authorization: `Bearer ${accessToken}` }),

  getMyProducts: (accessToken: string, page = 1, limit = 20, search?: string, categoryId?: string, status?: string) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (search) params.append('search', search);
    if (categoryId && categoryId !== 'all') params.append('categoryId', categoryId);
    if (status && status !== 'all') params.append('status', status);
    return api.get(`/wholesale-products/my-products?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  getProduct: (productId: string, accessToken: string) =>
    api.get(`/wholesale-products/${productId}`, { Authorization: `Bearer ${accessToken}` }),

  updateProduct: (productId: string, data: any, accessToken: string) =>
    api.put(`/wholesale-products/${productId}`, data, { Authorization: `Bearer ${accessToken}` }),

  deleteProduct: (productId: string, accessToken: string) =>
    api.delete(`/wholesale-products/${productId}`, { Authorization: `Bearer ${accessToken}` }),

  uploadProductImage: (
    productId: string,
    file: File,
    displayOrder: number,
    accessToken: string,
    meta?: { isPrimary?: boolean; colorName?: string; colorValue?: string },
  ) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('displayOrder', displayOrder.toString());
    if (meta?.isPrimary != null) formData.append('isPrimary', String(meta.isPrimary));
    if (meta?.colorName) formData.append('colorName', meta.colorName);
    if (meta?.colorValue) formData.append('colorValue', meta.colorValue);
    const params = new URLSearchParams({ displayOrder: String(displayOrder) });
    if (meta?.isPrimary != null) params.set('isPrimary', String(meta.isPrimary));
    if (meta?.colorName) params.set('colorName', meta.colorName);
    if (meta?.colorValue) params.set('colorValue', meta.colorValue);
    return api.post(
      `/wholesale-products/${productId}/upload-image?${params.toString()}`,
      formData,
      { Authorization: `Bearer ${accessToken}` },
      true,
    );
  },

  // Public product endpoints (no auth required)
  getPopularProducts: (limit = 24) =>
    api.get(`/wholesale-products/popular?limit=${limit}`),

  getNewArrivals: (limit = 24) =>
    api.get(`/wholesale-products/new-arrivals?limit=${limit}`),

  getSaleProducts: (limit = 24) =>
    api.get(`/wholesale-products/sale?limit=${limit}`),

  getAllProducts: (
    page = 1,
    limit = 24,
    search?: string,
    categoryId?: string,
    sortBy?: string,
    filters?: {
      /**
       * Category slug from the URL. Preferred over categoryId: the backend
       * resolves the slug itself and returns an empty page for a category with
       * no products, whereas resolving it in the browser against a partial
       * category list silently drops the filter.
       */
      category?: string;
      subcategoryId?: string;
      filter?: string;
      priceMin?: number;
      priceMax?: number;
      minOrder?: number;
      brandIds?: string[];
      rating?: number;
      inStock?: boolean;
      freeShipping?: boolean;
      packMode?: string;
      colors?: string[];
      sizes?: string[];
      materials?: string[];
      gender?: string[];
      productType?: string[];
      style?: string[];
      features?: string[];
      dynamicFilters?: Record<string, string[]>;
    }
  ) => {
    const query = buildWholesaleProductsQuery(
      page,
      limit,
      search,
      categoryId,
      sortBy,
      filters,
    );
    return api.get(`/wholesale-products?${query}`);
  },

  getProductBySlug: (slug: string) =>
    api.get(`/wholesale-products/slug/${slug}`),

  // Get subcategories for a category
  getSubcategories: (categoryId?: string) => {
    const params = new URLSearchParams();
    if (categoryId && categoryId !== 'all') params.append('categoryId', categoryId);
    return api.get(`/wholesale-products/subcategories?${params.toString()}`);
  },

  // Get category-specific filters
  getCategoryFilters: (categoryId?: string) => {
    const params = new URLSearchParams();
    if (categoryId && categoryId !== 'all') params.append('categoryId', categoryId);
    return api.get(`/wholesale-products/category-filters?${params.toString()}`);
  },

  // Get all brands for filtering
  getBrands: () =>
    api.get('/wholesale-products/brands'),
};

// Cart API functions
export const cartApi = {
  getCart: (accessToken: string) =>
    api.get('/wholesale/cart', { Authorization: `Bearer ${accessToken}` }),

  getCartCount: (accessToken: string) =>
    api.get('/wholesale/cart/count', { Authorization: `Bearer ${accessToken}` }),

  addToCart: (
    data: {
      productId: string;
      packSizeId?: string;
      quantity: number;
      selectedVariations?: Record<string, number>;
      unitPrice?: number;
      packPrice?: number;
    },
    accessToken: string
  ) =>
    api.post('/wholesale/cart/add', data, { Authorization: `Bearer ${accessToken}` }),

  updateCartItem: (
    cartItemId: string,
    data: {
      quantity?: number;
      selectedVariations?: Record<string, number>;
    },
    accessToken: string
  ) =>
    api.put(`/wholesale/cart/item/${cartItemId}`, data, { Authorization: `Bearer ${accessToken}` }),

  removeCartItem: (cartItemId: string, accessToken: string) =>
    api.delete(`/wholesale/cart/item/${cartItemId}`, { Authorization: `Bearer ${accessToken}` }),

  removeFromCart: (productId: string, packSizeId: string | undefined, accessToken: string) => {
    const params = new URLSearchParams({ productId });
    if (packSizeId) params.append('packSizeId', packSizeId);
    return api.delete(`/wholesale/cart/remove?${params.toString()}`, { Authorization: `Bearer ${accessToken}` });
  },

  clearCart: (accessToken: string) =>
    api.delete('/wholesale/cart/clear', { Authorization: `Bearer ${accessToken}` }),

  syncCart: (
    items: Array<{
      productId: string;
      packSizeId?: string;
      quantity: number;
      selectedVariations?: Record<string, number>;
      unitPrice?: number;
      packPrice?: number;
    }>,
    accessToken: string
  ) =>
    api.post('/wholesale/cart/sync', { items }, { Authorization: `Bearer ${accessToken}` }),
};

// Order types
export interface OrderItem {
  productId: string;
  packSizeId?: string;
  quantity: number;
  selectedVariations?: Record<string, number>;
  unitPrice: number;
  packPrice: number;
  productName: string;
  productSlug?: string;
  productImage?: string;
  brandName?: string;
  packLabel?: string;
  packQuantity?: number;
}

export interface ShippingAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country?: string;
}

export interface CreateOrderData {
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  shippingAddress: ShippingAddress;
  billingSameAsShipping: boolean;
  billingAddress?: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  shippingCost?: number;
  totalAmount: number;
  notes?: string;
  paymentMethod?: string;
  sellAsRetailer?: boolean;
  /** Save these contact/delivery details to the buyer's profile (signed-in only). */
  saveDetails?: boolean;
  /** Placed from "Buy now": the server leaves the cart untouched. */
  buyNow?: boolean;
  /** Seller redeem code (% off eligible lines). */
  redeemCode?: string;
}

export type RedeemCode = {
  id: string;
  scope: 'wholesale' | 'retail';
  brandId: string;
  productId?: string | null;
  productName?: string | null;
  code: string;
  discountPercent: number;
  isActive: boolean;
  /** Listed on the wholesale coupons page. */
  isPublic?: boolean;
  endsAt?: string | null;
  maxUses?: number | null;
  usesCount: number;
  createdAt?: string;
};

export type RedeemValidateResult = {
  ok: boolean;
  code: string;
  discountPercent: number;
  eligibleAmount: number;
  discountAmount: number;
  subtotal: number;
  totalAmount: number;
  matchedLines: number;
};

export const redeemCodesApi = {
  list: (scope: 'wholesale' | 'retail', accessToken: string) =>
    api.get(`/${scope}/redeem-codes`, { Authorization: `Bearer ${accessToken}` }) as Promise<{ codes: RedeemCode[] }>,

  create: (
    scope: 'wholesale' | 'retail',
    data: { code: string; discountPercent: number; productId?: string | null; maxUses?: number | null; endsAt?: string | null; isPublic?: boolean },
    accessToken: string,
  ) => api.post(`/${scope}/redeem-codes`, data, { Authorization: `Bearer ${accessToken}` }) as Promise<RedeemCode>,

  update: (
    scope: 'wholesale' | 'retail',
    id: string,
    data: { discountPercent?: number; isActive?: boolean; maxUses?: number | null; endsAt?: string | null; isPublic?: boolean },
    accessToken: string,
  ) => api.put(`/${scope}/redeem-codes/${id}`, data, { Authorization: `Bearer ${accessToken}` }) as Promise<RedeemCode>,

  remove: (scope: 'wholesale' | 'retail', id: string, accessToken: string) =>
    api.delete(`/${scope}/redeem-codes/${id}`, { Authorization: `Bearer ${accessToken}` }),

  validate: (
    scope: 'wholesale' | 'retail',
    code: string,
    items: Array<{ productId: string; quantity?: number; packPrice?: number; unitPrice?: number; lineTotal?: number }>,
  ) =>
    api.post('/redeem-codes/validate', { scope, code, items }) as Promise<RedeemValidateResult>,
};

export interface CheckoutDetails {
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  taxNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  updatedAt?: string;
}

/** Contact + delivery details the buyer saved for faster checkout. */
export const accountApi = {
  getCheckoutDetails: (accessToken: string) =>
    api.get('/account/checkout-details', { Authorization: `Bearer ${accessToken}` }) as Promise<{ details: CheckoutDetails | null }>,
  saveCheckoutDetails: (data: Partial<CheckoutDetails>, accessToken: string) =>
    api.put('/account/checkout-details', data, { Authorization: `Bearer ${accessToken}` }) as Promise<{ details: CheckoutDetails }>,
};

// Orders API functions
export const ordersApi = {
  createOrder: (data: CreateOrderData, accessToken?: string) => {
    const headers: Record<string, string> = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    return api.post('/wholesale/orders', data, headers);
  },

  getUserOrders: (accessToken: string, page: number = 1, limit: number = 10) =>
    api.get(`/wholesale/orders?page=${page}&limit=${limit}`, { Authorization: `Bearer ${accessToken}` }),

  getOrderById: (orderId: string, accessToken: string) =>
    api.get(`/wholesale/orders/${orderId}`, { Authorization: `Bearer ${accessToken}` }),

  trackOrder: (orderNumber: string, email?: string) => {
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get(`/wholesale/orders/track/${orderNumber}${query}`);
  },

  // Get brand's orders (for brand dashboard)
  getBrandOrders: (
    accessToken: string,
    page: number = 1,
    limit: number = 12,
    search?: string,
    status?: string
  ) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (search) params.append('search', search);
    if (status && status !== 'all') params.append('status', status);
    return api.get(`/wholesale/orders/brand/my-orders?${params.toString()}`, {
      Authorization: `Bearer ${accessToken}`,
    });
  },

  // Get brand's order by ID (for brand dashboard)
  getBrandOrderById: (orderId: string, accessToken: string) =>
    api.get(`/wholesale/orders/brand/my-orders/${orderId}`, {
      Authorization: `Bearer ${accessToken}`,
    }),

  // Get brand analytics
  getBrandAnalytics: (accessToken: string, dateRange: string = 'last-30-days') =>
    api.get(`/wholesale/orders/brand/analytics?dateRange=${dateRange}`, {
      Authorization: `Bearer ${accessToken}`,
    }),
};

// Favourites API functions
export const favouritesApi = {
  // Add product to favourites
  addFavourite: (productId: string, accessToken: string) =>
    api.post(`/wholesale/favourites/${productId}`, {}, { Authorization: `Bearer ${accessToken}` }),

  // Remove product from favourites
  removeFavourite: (productId: string, accessToken: string) =>
    api.delete(`/wholesale/favourites/${productId}`, { Authorization: `Bearer ${accessToken}` }),

  // Toggle favourite status
  toggleFavourite: (productId: string, accessToken: string) =>
    api.post(`/wholesale/favourites/${productId}/toggle`, {}, { Authorization: `Bearer ${accessToken}` }),

  // Get user's favourites list
  getUserFavourites: (accessToken: string, page = 1, limit = 20) =>
    api.get(`/wholesale/favourites?page=${page}&limit=${limit}`, { Authorization: `Bearer ${accessToken}` }),

  // Get favourites count
  getFavouritesCount: (accessToken: string) =>
    api.get('/wholesale/favourites/count', { Authorization: `Bearer ${accessToken}` }),

  // Check if single product is favourited
  checkFavourite: (productId: string, accessToken: string) =>
    api.get(`/wholesale/favourites/check/${productId}`, { Authorization: `Bearer ${accessToken}` }),

  // Check favourite status for multiple products (batch) - optimized
  checkFavouriteBatch: (productIds: string[], accessToken: string) =>
    api.post('/wholesale/favourites/check-batch', { productIds }, { Authorization: `Bearer ${accessToken}` }),

  // Clear all favourites
  clearAllFavourites: (accessToken: string) =>
    api.delete('/wholesale/favourites', { Authorization: `Bearer ${accessToken}` }),
};

// Reviews API functions
export const reviewsApi = {
  // Create a new review
  createReview: (
    data: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
      qualityRating?: number;
      valueRating?: number;
    },
    accessToken: string
  ) =>
    api.post('/wholesale/reviews', data, { Authorization: `Bearer ${accessToken}` }),

  // Get reviews for a product (public)
  getProductReviews: (productId: string, page = 1, limit = 10) =>
    api.get(`/wholesale/reviews/product/${productId}?page=${page}&limit=${limit}`),

  // Check if user has reviewed a product
  checkUserReview: (productId: string, accessToken?: string) => {
    const headers: Record<string, string> = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    return api.get(`/wholesale/reviews/check/${productId}`, headers);
  },

  // Update a review
  updateReview: (
    reviewId: string,
    data: {
      rating?: number;
      title?: string;
      comment?: string;
      qualityRating?: number;
      valueRating?: number;
    },
    accessToken: string
  ) =>
    api.put(`/wholesale/reviews/${reviewId}`, data, { Authorization: `Bearer ${accessToken}` }),

  // Delete a review
  deleteReview: (reviewId: string, accessToken: string) =>
    api.delete(`/wholesale/reviews/${reviewId}`, { Authorization: `Bearer ${accessToken}` }),

  // Mark a review as helpful
  markHelpful: (reviewId: string) =>
    api.post(`/wholesale/reviews/${reviewId}/helpful`, {}),
};

// Retail Exchanges API functions
export const exchangesApi = {
  // Create new exchange request
  createExchange: (
    data: {
      receiverId: string;
      initiatorItems?: Array<{
        productId: string;
        productName: string;
        productImageUrl?: string;
        sku?: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        variationDetails?: any;
      }>;
      receiverItems: Array<{
        productId: string;
        productName: string;
        productImageUrl?: string;
        sku?: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        variationDetails?: any;
      }>;
      initiatorAddressId: string;
      receiverAddressId?: string;
      initiatorNotes?: string;
      offerAllProducts?: boolean;
      minExchangeValue?: number;
    },
    accessToken: string
  ) =>
    api.post('/retail/exchanges', data, { Authorization: `Bearer ${accessToken}` }),

  // Get all exchanges
  getExchanges: (role?: 'initiator' | 'receiver', status?: string, accessToken?: string) => {
    const params = new URLSearchParams();
    if (role) params.append('role', role);
    if (status) params.append('status', status);
    const queryString = params.toString();
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return api.get(`/retail/exchanges${queryString ? '?' + queryString : ''}`, headers);
  },

  // Get single exchange
  getExchange: (id: string, accessToken: string) =>
    api.get(`/retail/exchanges/${id}`, { Authorization: `Bearer ${accessToken}` }),

  // Approve exchange
  approveExchange: (id: string, receiverAddressId: string, accessToken: string, selectedInitiatorItems?: any[]) =>
    api.patch(`/retail/exchanges/${id}/approve`, { receiverAddressId, selectedInitiatorItems }, { Authorization: `Bearer ${accessToken}` }),

  // Reject exchange
  rejectExchange: (id: string, reason: string, accessToken: string) =>
    api.patch(`/retail/exchanges/${id}/reject`, { reason }, { Authorization: `Bearer ${accessToken}` }),

  // Cancel exchange
  cancelExchange: (id: string, reason: string, accessToken: string) =>
    api.patch(`/retail/exchanges/${id}/cancel`, { reason }, { Authorization: `Bearer ${accessToken}` }),

  // Update delivery status
  updateDeliveryStatus: (
    id: string,
    data: { deliveryStatus: string; trackingNumber?: string },
    accessToken: string
  ) =>
    api.patch(`/retail/exchanges/${id}/delivery`, data, { Authorization: `Bearer ${accessToken}` }),

  // Address management
  getAddresses: (accessToken: string) =>
    api.get('/retail/exchanges/addresses/list', { Authorization: `Bearer ${accessToken}` }),

  createAddress: (
    data: {
      fullName: string;
      phone: string;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      postalCode: string;
      country?: string;
      isDefault?: boolean;
    },
    accessToken: string
  ) =>
    api.post('/retail/exchanges/addresses', data, { Authorization: `Bearer ${accessToken}` }),

  deleteAddress: (id: string, accessToken: string) =>
    api.delete(`/retail/exchanges/addresses/${id}`, { Authorization: `Bearer ${accessToken}` }),

  // Marketplace
  getRetailers: (search?: string, accessToken?: string) => {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return api.get(`/retail/exchanges/marketplace/retailers${params}`, headers);
  },

  getMyProducts: (accessToken: string) =>
    api.get('/retail/exchanges/marketplace/my-products', { Authorization: `Bearer ${accessToken}` }),

  getRetailerProducts: (retailerId: string, filters?: { search?: string; category?: string; sortBy?: string; priceRange?: string; page?: number; limit?: number }, accessToken?: string) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.sortBy) params.append('sortBy', filters.sortBy);
    if (filters?.priceRange) params.append('priceRange', filters.priceRange);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const qs = params.toString();
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return api.get(`/retail/exchanges/marketplace/retailer-products/${retailerId}${qs ? '?' + qs : ''}`, headers);
  },

  getAllExchangeableProducts: (
    filters?: { search?: string; category?: string; sortBy?: string; priceRange?: string; page?: number; limit?: number },
    accessToken?: string,
  ) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.sortBy) params.append('sortBy', filters.sortBy);
    if (filters?.priceRange) params.append('priceRange', filters.priceRange);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const qs = params.toString();
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return api.get(`/retail/exchanges/marketplace/all-products${qs ? '?' + qs : ''}`, headers);
  },

  // Get initiator's products for receiver to browse during approval
  getInitiatorProducts: (exchangeId: string, accessToken: string, filters?: { search?: string; sortBy?: string; priceRange?: string; category?: string }) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.sortBy) params.append('sortBy', filters.sortBy);
    if (filters?.priceRange) params.append('priceRange', filters.priceRange);
    if (filters?.category) params.append('category', filters.category);
    const qs = params.toString();
    return api.get(`/retail/exchanges/${exchangeId}/initiator-products${qs ? '?' + qs : ''}`, { Authorization: `Bearer ${accessToken}` });
  },
};

// ============================================================================
// Payments (PayTR) — Phase 1
// ============================================================================

export type PaymentOrderScope = 'wholesale' | 'retail' | 'social' | 'swap' | 'ad' | 'learn_credits';

export interface PaymentCheckoutBuyer {
  name: string;
  surname: string;
  email: string;
  gsmNumber?: string;
  /** TC kimlik for individuals; "11111111111" placeholder for B2B buyers. */
  identityNumber: string;
}

export interface PaymentCheckoutAddress {
  contactName: string;
  address: string;
  city: string;
  country: string;
  zipCode?: string;
}

export interface CreateCheckoutRequest {
  orderScope: PaymentOrderScope;
  orderId: string;
  amount: number;
  currency?: 'TRY' | 'EUR' | 'USD' | 'GBP';
  buyer: PaymentCheckoutBuyer;
  shippingAddress: PaymentCheckoutAddress;
  billingAddress: PaymentCheckoutAddress;
  acceptDistanceSalesContract?: boolean;
  acceptCommissionAndPayment: boolean;
  acceptKvkk: boolean;
}

export interface CreateCheckoutResponse {
  transactionId: string;
  conversationId: string;
  token: string;
  /** HTML/script blob to inject into the PayTR checkout container. */
  checkoutFormContent: string;
  /** Fallback redirect URL if the iframe cannot be rendered. */
  paymentPageUrl: string;
  tokenExpireTime: number;
  /** Local API without a gateway: show the test-card step instead of an iframe. */
  demo?: boolean;
}

export interface PaymentStatusResponse {
  transactionId: string;
  merchantOid: string;
  scope: PaymentOrderScope;
  orderId: string;
  orderNumber: string | null;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  failureReason: string | null;
  paidAt: string | null;
}

export const paymentsApi = {
  createCheckout: (request: CreateCheckoutRequest, accessToken?: string) =>
    api.post<CreateCheckoutResponse>(
      '/payments/checkout',
      request,
      accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    ),

  /** Transaction id or PayTR merchant_oid. */
  status: (id: string) => api.get<PaymentStatusResponse>(`/payments/status/${encodeURIComponent(id)}`),

  config: () => api.get<{ provider: 'paytr' | 'demo'; live: boolean }>('/payments/config'),
};

// ===========================================================================
// Sub-merchant onboarding (Phase 2 / 5)
// ===========================================================================

export type SubMerchantBrandScope = 'wholesale_brand' | 'retail_brand' | 'social_user';
export type SubMerchantType =
  | 'PERSONAL'
  | 'PRIVATE_COMPANY'
  | 'LIMITED_OR_JOINT_STOCK_COMPANY';
export type SubMerchantStatus = 'draft' | 'submitted' | 'active' | 'rejected' | 'suspended';

export interface OnboardSubMerchantRequest {
  brandScope: SubMerchantBrandScope;
  brandId?: string;
  subMerchantType: SubMerchantType;
  legalCompanyTitle?: string;
  taxOffice?: string;
  taxNumber?: string;
  identityNumber?: string;
  iban: string;
  contactName: string;
  contactSurname: string;
  email: string;
  gsmNumber?: string;
  address: string;
}

export interface SubMerchantRecord {
  id: string;
  brand_scope: SubMerchantBrandScope;
  brand_id: string | null;
  sub_merchant_type: SubMerchantType;
  status: SubMerchantStatus;
  sub_merchant_key: string | null;
  iban: string;
  legal_company_title: string | null;
  tax_number: string | null;
  contact_name: string;
  contact_surname: string;
  gsm_number: string | null;
  email: string;
}

const authHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const subMerchantApi = {
  /** Seller saves/updates their payout details (stays a draft until admin approval). */
  upsertMine: (request: OnboardSubMerchantRequest, accessToken: string) =>
    api.post<{ id: string; status: SubMerchantStatus }>(
      '/payments/sub-merchants/me',
      request,
      authHeader(accessToken),
    ),

  /** Seller self-submits their draft to PayTR (retry). */
  submitMine: (accessToken: string) =>
    api.post<{ status: SubMerchantStatus; subMerchantKey: string | null }>(
      '/payments/sub-merchants/me/submit',
      {},
      authHeader(accessToken),
    ),

  /** Seller reads their own sub-merchant records. */
  getMine: (accessToken: string) =>
    api.get<SubMerchantRecord[]>('/payments/sub-merchants/me', authHeader(accessToken)),

  /** Admin retries an PayTR submission for a given sub-merchant id. */
  adminSubmit: (id: string, accessToken: string) =>
    api.post<{ status: SubMerchantStatus; subMerchantKey: string | null }>(
      `/payments/sub-merchants/admin/${id}/submit`,
      {},
      authHeader(accessToken),
    ),

  /** Admin looks up a sub-merchant by brand (null if none submitted yet). */
  adminByBrand: (brandScope: SubMerchantBrandScope, brandId: string, accessToken: string) =>
    api.get<(SubMerchantRecord & { sub_merchant_external_id?: string }) | null>(
      `/payments/sub-merchants/admin/by-brand/${brandScope}/${brandId}`,
      authHeader(accessToken),
    ),

  adminGet: (id: string, accessToken: string) =>
    api.get<SubMerchantRecord & Record<string, unknown>>(
      `/payments/sub-merchants/admin/${id}`,
      authHeader(accessToken),
    ),
};

// ===========================================================================
// Refunds, cancellations, 14-day withdrawals, chargeback evidence (Phase 6)
// ===========================================================================

export type RefundRequestType = 'full' | 'partial' | 'withdrawal';
export type RefundRequestReason =
  | 'buyer_request'
  | 'damaged'
  | 'wrong_item'
  | 'not_delivered'
  | 'other';
export type RefundRequestStatus =
  | 'open'
  | 'approved'
  | 'rejected'
  | 'processing'
  | 'completed'
  | 'cancelled';

export interface CreateRefundRequest {
  orderId: string;
  orderScope: PaymentOrderScope;
  reason: RefundRequestReason;
  description?: string;
  requestType: RefundRequestType;
  requestedAmount: number;
}

export interface RefundRequestRecord {
  id: string;
  order_id: string;
  order_scope: PaymentOrderScope;
  transaction_id: string | null;
  requested_by: string;
  reason: string;
  description: string | null;
  request_type: RefundRequestType;
  requested_amount: number;
  status: RefundRequestStatus;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  refunded_amount: number;
  created_at: string;
}

export interface DisputeEvidenceItem {
  evidenceType: 'invoice' | 'shipping_proof' | 'delivery_proof' | 'correspondence' | 'other';
  fileUrl: string;
  fileName?: string;
  notes?: string;
}

export const refundsApi = {
  /** Buyer opens a refund / 14-day withdrawal request. */
  createRequest: (request: CreateRefundRequest, accessToken: string) =>
    api.post<RefundRequestRecord>(
      '/payments/refunds/requests',
      request,
      authHeader(accessToken),
    ),

  /** Buyer lists their own refund requests. */
  myRequests: (accessToken: string) =>
    api.get<RefundRequestRecord[]>('/payments/refunds/requests/me', authHeader(accessToken)),

  /** Seller submits chargeback dispute documents. */
  uploadEvidence: (
    request: { transactionId: string; orderId?: string; evidence: DisputeEvidenceItem[] },
    accessToken: string,
  ) => api.post('/payments/refunds/evidence', request, authHeader(accessToken)),

  // Admin
  adminOpenRequests: (accessToken: string) =>
    api.get<RefundRequestRecord[]>('/payments/refunds/admin/requests', authHeader(accessToken)),

  adminDecide: (
    id: string,
    decision: 'approved' | 'rejected',
    note: string | undefined,
    accessToken: string,
  ) =>
    api.post(
      `/payments/refunds/admin/requests/${id}/decide`,
      { decision, note },
      authHeader(accessToken),
    ),

  adminRefundTransaction: (
    transactionId: string,
    body: { splitIds?: string[]; amount?: number; reason: string; description?: string },
    accessToken: string,
  ) =>
    api.post(
      `/payments/refunds/admin/transactions/${transactionId}/refund`,
      body,
      authHeader(accessToken),
    ),

  adminCancelTransaction: (
    transactionId: string,
    body: { reason: string; description?: string },
    accessToken: string,
  ) =>
    api.post(
      `/payments/refunds/admin/transactions/${transactionId}/cancel`,
      body,
      authHeader(accessToken),
    ),

  adminEvidence: (transactionId: string, accessToken: string) =>
    api.get(`/payments/refunds/admin/transactions/${transactionId}/evidence`, authHeader(accessToken)),
};

// ===========================================================================
// Payouts (Phase 7)
// ===========================================================================

export type PayoutStatus =
  | 'pending'
  | 'approvable'
  | 'approved'
  | 'refunded'
  | 'on_hold'
  | 'cancelled';

export interface PayoutBalanceSummary {
  pending: number;
  approvable: number;
  approved: number;
  onHold: number;
  refunded: number;
  currency: string;
}

export interface PayoutSplitView {
  id: string;
  orderId: string | null;
  orderItemId: string | null;
  gross: number;
  commission: number;
  pspFee: number;
  net: number;
  refunded: number;
  status: PayoutStatus;
  holdReason: string | null;
  eligibleAt: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface SellerPayoutResponse {
  summary: PayoutBalanceSummary;
  items: PayoutSplitView[];
}

export interface AdminPayoutSplit {
  id: string;
  transaction_id: string;
  brand_id: string | null;
  brand_scope: string;
  user_id: string | null;
  order_id: string | null;
  order_item_id: string | null;
  gross_amount: number;
  commission_amount: number;
  psp_fee_amount: number;
  net_amount: number;
  refunded_amount: number;
  payout_status: PayoutStatus;
  payout_eligible_at: string | null;
  approved_at: string | null;
  hold_reason: string | null;
  provider_payment_tx_id: string | null;
  created_at: string;
}

interface PayoutFilters {
  brandId?: string;
  status?: string;
  from?: string;
  to?: string;
}

const buildQuery = (params: Record<string, string | undefined>) => {
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`)
    .join('&');
  return q ? `?${q}` : '';
};

type QueryParams = Record<string, string | undefined>;

export const payoutsApi = {
  /** Seller's payout splits + summary. */
  mine: (accessToken: string, filters: PayoutFilters = {}) =>
    api.get<SellerPayoutResponse>(
      `/payments/payouts/me${buildQuery(filters as QueryParams)}`,
      authHeader(accessToken),
    ),

  /** Seller's balance summary only. */
  myBalance: (accessToken: string, brandId?: string) =>
    api.get<PayoutBalanceSummary>(
      `/payments/payouts/me/balance${buildQuery({ brandId })}`,
      authHeader(accessToken),
    ),

  // Admin
  adminAll: (
    accessToken: string,
    filters: { status?: string; brandScope?: string; from?: string; to?: string } = {},
  ) =>
    api.get<AdminPayoutSplit[]>(
      `/payments/payouts/admin${buildQuery(filters as QueryParams)}`,
      authHeader(accessToken),
    ),

  adminHold: (splitId: string, reason: string, accessToken: string) =>
    api.post(`/payments/payouts/admin/${splitId}/hold`, { reason }, authHeader(accessToken)),

  adminRelease: (splitId: string, accessToken: string) =>
    api.post(`/payments/payouts/admin/${splitId}/release`, {}, authHeader(accessToken)),

  adminApprove: (splitId: string, accessToken: string) =>
    api.post(`/payments/payouts/admin/${splitId}/approve`, {}, authHeader(accessToken)),

  adminRunAutoRelease: (accessToken: string) =>
    api.post<{ promoted: number; approved: number; skipped: number }>(
      '/payments/payouts/admin/run-auto-release',
      {},
      authHeader(accessToken),
    ),
};
