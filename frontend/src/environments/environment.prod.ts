export const environment = {
  production: true,
  apiUrl: (globalThis as typeof globalThis & {
    INVENTORYPRO_API_URL?: string;
  }).INVENTORYPRO_API_URL || '/api'
};
