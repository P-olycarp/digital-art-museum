import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import artworkRoutes from './routes/artwork.routes';
import imageRouter from './routes/image.route';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(compression());
app.use(express.json());

app.use('/api', imageRouter);
app.use('/api', artworkRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
if (!process.env.VERCEL) app.listen(Number(PORT), '0.0.0.0', () => console.log(`API running on http://localhost:${PORT}`));


export default app;
