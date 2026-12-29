import api from './api';
import { Currency, DEFAULT_CURRENCY } from './currency';

export interface Item {
  _id: string;
  name: string;
  description: string;
  category: {
    _id: string;
    name: string;
  };
  quantity: number;
  minStock: number;
  maxStock: number;
  price: number;
  currency: Currency;
  location: string;
  barcode?: string;
  image?: string;
  status: 'active' | 'inactive' | 'discontinued';
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemData {
  name: string;
  description: string;
  category: string;
  quantity: number;
  minStock: number;
  maxStock: number;
  price: number;
  currency: Currency;
  location: string;
  barcode?: string;
  image?: string;
  status?: 'active' | 'inactive' | 'discontinued';
}

export interface ItemsResponse {
  items: Item[];
  totalPages: number;
  currentPage: number;
  totalItems: number;
}

export interface ItemFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: string;
  lowStock?: boolean;
}

export interface ItemImageTarget {
  _id: string;
  name: string;
  hasImage: boolean;
}

export const itemsService = {
  async getItems(filters: ItemFilters = {}): Promise<ItemsResponse> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await api.get(`/items?${params.toString()}`);
    const paginatedData = response.data.data; // Backend returns nested data
    
    return {
      items: paginatedData.docs || [],
      totalPages: paginatedData.totalPages || 0,
      currentPage: paginatedData.page || 1,
      totalItems: paginatedData.totalDocs || 0
    };
  },

  async getItem(id: string): Promise<Item> {
    const response = await api.get(`/items/${id}`);
    return response.data.data; // Backend returns nested data
  },

  async getImageUploadTargets(): Promise<ItemImageTarget[]> {
    const response = await api.get('/items/image-upload-targets');
    return response.data.data;
  },

  async createItem(data: CreateItemData, imageFile?: File): Promise<Item> {
    const body = imageFile ? createItemFormData(data, imageFile) : data;
    const response = await api.post('/items', body, imageFile ? {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    } : undefined);
    return response.data.data; // Backend returns nested data
  },

  async updateItem(id: string, data: Partial<CreateItemData>, imageFile?: File): Promise<Item> {
    const body = imageFile ? createItemFormData(data, imageFile) : data;
    const response = await api.put(`/items/${id}`, body, imageFile ? {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    } : undefined);
    return response.data.data; // Backend returns nested data
  },

  async deleteItem(id: string): Promise<void> {
    await api.delete(`/items/${id}`);
  },

  async uploadImage(id: string, file: File): Promise<Item> {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await api.put(`/items/${id}/image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000,
    });
    return response.data.data; // Backend returns nested data
  },

  async getLowStockItems(): Promise<Item[]> {
    const response = await api.get('/items?lowStock=true');
    return response.data.data.docs || []; // Backend returns nested data with pagination
  }
};

function createItemFormData(data: Partial<CreateItemData>, imageFile: File): FormData {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) formData.append(key, String(value));
  });
  formData.append('image', imageFile);
  return formData;
}