import axios from "axios";

const axiosInstance = axios.create();

axiosInstance.interceptors.request.use((config) => {
  (config as any).metadata = { startTime: new Date().getTime() };
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => {
    const endTime = new Date().getTime();
    const startTime = (response.config as any).metadata?.startTime ?? endTime;
    const duration = endTime - startTime;

    (response as any).responseTimeMs = duration;
    (response as any).responseDataSize = Buffer.byteLength(
      JSON.stringify(response.data),
      "utf8"
    );

    return response;
  },
  (error) => {
    const endTime = new Date().getTime();
    const startTime = (error.config as any).metadata?.startTime ?? endTime;
    error.responseTimeMs = endTime - startTime;
    throw error;
  }
);

export default axiosInstance;
