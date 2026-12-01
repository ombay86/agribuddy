import { Router, Request, Response } from 'express';
import { getWeatherAndRecommendation } from '../services/weatherService.js';

const router = Router();

router.get('/current', async (req: Request, res: Response) => {
  const parsedLat = req.query.lat ? parseFloat(req.query.lat as string) : -7.25;
  const parsedLon = req.query.lon ? parseFloat(req.query.lon as string) : 112.75;
  const lat = isNaN(parsedLat) ? -7.25 : parsedLat;
  const lon = isNaN(parsedLon) ? 112.75 : parsedLon;
  const village = (req.query.village as string) || "Desa Sukamaju";

  const data = await getWeatherAndRecommendation(lat, lon, village);
  res.json(data);
});

export default router;
