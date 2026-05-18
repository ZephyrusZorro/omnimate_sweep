export const memoryLogger = (req, res, next) => {
  const memory = process.memoryUsage();

  console.log({
    route: req.originalUrl,
    rss: `${Math.round(memory.rss / 1024 / 1024)} MB`,
    heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)} MB`,
    heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)} MB`,
  });

  next();
};