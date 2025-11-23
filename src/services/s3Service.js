import { AWS_CONFIG } from '../config/aws-config';

class S3Service {
  constructor() {
    this.apiUrl = AWS_CONFIG.apiUrl;
    this.useAPI = AWS_CONFIG.useAPI;
  }

  async saveData(data) {
    try {
      console.log('💾 Guardando en S3 vía API...');
      
      const response = await fetch(`${this.apiUrl}/data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        console.log('✅ Guardado en S3 vía API');
        return { success: true, message: 'Guardado en la nube' };
      } else {
        throw new Error(result.message || 'Error guardando');
      }
      
    } catch (error) {
      console.error('❌ Error guardando:', error);
      return { success: false, message: error.message };
    }
  }

  async loadData() {
    try {
      console.log('📥 Cargando desde S3 vía API...');
      
      const response = await fetch(`${this.apiUrl}/data`);
      const result = await response.json();
      
      if (response.ok && result.success) {
        console.log('✅ Cargado desde S3 vía API');
        return { success: true, data: result.data };
      } else {
        throw new Error(result.message || 'Error cargando');
      }
      
    } catch (error) {
      console.log('ℹ️ No se encontraron datos previos');
      return { success: false, data: null };
    }
  }

  exportToFile(data, filename = 'backup') {
    const jsonData = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

export default new S3Service();