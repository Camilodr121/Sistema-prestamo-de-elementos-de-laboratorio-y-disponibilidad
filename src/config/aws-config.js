export const AWS_CONFIG = {
  bucketName: import.meta.env.VITE_AWS_BUCKET_NAME || 'profesoritasilene',
  region: import.meta.env.VITE_AWS_REGION || 'us-east-2',
  apiUrl: import.meta.env.VITE_API_URL || '',
  useLocalStorage: import.meta.env.VITE_USE_LOCAL_STORAGE === 'true',
  useAPI: import.meta.env.VITE_USE_API === 'true',
};

// Ya no necesitas credenciales expuestas 🎉
export const AWS_CREDENTIALS = {
  accessKeyId: '',
  secretAccessKey: '',
};