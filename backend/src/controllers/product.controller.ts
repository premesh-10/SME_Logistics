import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as productService from '../services/product.service';

export const createProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { storeId, name, description, price } = req.body;
    if (!storeId || !name || price === undefined) {
      return res.status(400).json({ success: false, message: 'storeId, name, and price are required' });
    }
    
    const product = await productService.createProduct(storeId, name, description, parseFloat(price), req.user!.id);
    res.status(201).json({ success: true, data: product });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateProduct = async (req: AuthRequest, res: Response) => {
  try {
    const productId = parseInt(req.params.id as string);
    const data = {
      ...req.body,
      price: req.body.price !== undefined ? parseFloat(req.body.price) : undefined
    };
    
    const product = await productService.updateProduct(productId, data, req.user!.id);
    res.status(200).json({ success: true, data: product });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response) => {
  try {
    const productId = parseInt(req.params.id as string);
    await productService.deleteProduct(productId, req.user!.id);
    res.status(200).json({ success: true, message: 'Product deleted' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
