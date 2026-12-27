/** @type {import('next').NextConfig} */
const nextConfig = {
  /**
   * Защита ассетов тамагочи (задача 8, P3).
   *
   * Скрипты 3D-сцены физически лежат вне public/ (в assets/tamagotchi/) и отдаются только
   * Route Handler'ом с проверкой премиум-доступа. URL загрузки при этом не меняем — те же
   * /lib/three.min.js и /js/{cat3d,music,tamagotchi}.js, что в Tamagotchi.tsx, поэтому
   * цепочка three → cat3d → music → tamagotchi сохраняется.
   *
   * beforeFiles выполняется ДО файловой системы/public, поэтому перехватывает запрос и
   * уводит его в гейтед-хендлер /api/assets/... Публичные копии в public/ удалены — обходного
   * пути по прямому URL нет.
   */

  experimental: {
    /**
     * Serverless-бандл (Vercel): приватные 3D-ассеты тамагочи читаются из fs
     * динамическим путём (process.cwd()/assets/tamagotchi), поэтому включаем их
     * в трассировку файлов вручную — иначе Route Handler вернёт 404 на проде.
     */
    outputFileTracingIncludes: {
      '/api/assets/[...path]': ['./assets/tamagotchi/**'],
    },
  },

  async rewrites() {
    return {
      beforeFiles: [
        { source: '/lib/three.min.js', destination: '/api/assets/lib/three.min.js' },
        { source: '/js/cat3d.js', destination: '/api/assets/js/cat3d.js' },
        { source: '/js/music.js', destination: '/api/assets/js/music.js' },
        { source: '/js/tamagotchi.js', destination: '/api/assets/js/tamagotchi.js' },
      ],
    };
  },
};

export default nextConfig;
