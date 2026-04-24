import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as storeService from '../services/store.service';

export const createStore = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });
    
    const store = await storeService.createStore(name, description, req.user!.id);
    res.status(201).json({ success: true, data: store });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getAllStores = async (req: AuthRequest, res: Response) => {
  try {
    const stores = await storeService.getAllStores();
    res.status(200).json({ success: true, data: stores });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStoreById = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.id as string);
    const store = await storeService.getStoreById(storeId);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
    
    res.status(200).json({ success: true, data: store });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyStores = async (req: AuthRequest, res: Response) => {
  try {
    const stores = await storeService.getStoresByOwner(req.user!.id);
    res.status(200).json({ success: true, data: stores });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStore = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.id as string);
    const store = await storeService.updateStore(storeId, req.user!.id, req.body);
    res.status(200).json({ success: true, data: store });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteStore = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.id as string);
    await storeService.deleteStore(storeId, req.user!.id);
    res.status(200).json({ success: true, message: 'Store deleted' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
