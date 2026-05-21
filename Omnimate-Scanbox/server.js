const app = require('./src/app');
const { whenCvReady } = require('./src/scanner');

const PORT = process.env.PORT || 3000;

whenCvReady().then(() => {
  app.listen(PORT, () => {
    console.log(`Document Scanner on http://localhost:${PORT}`);
  });
});
