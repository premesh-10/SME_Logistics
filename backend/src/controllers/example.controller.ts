import { Request, Response, NextFunction } from 'express';
import { getExampleData } from '../services/example.service';

export const getExample = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getExampleData();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
