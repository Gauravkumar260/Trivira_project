// Service to handle product data using mock data
import { Product } from '@/types';
import { mockProducts } from '@/data/products';

export const getProducts = async (): Promise<Product[]> => {
  return [...mockProducts];
};

export const getProductById = async (id: string): Promise<Product | undefined> => {
  return mockProducts.find((p) => p._id === id);
};
