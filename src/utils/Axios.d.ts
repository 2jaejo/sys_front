import type { AxiosInstance } from 'axios';

declare const axiosInstance: AxiosInstance;

export declare const setupAxiosInterceptor: (navigate: (path: string) => void) => void;

export const registerAuthSetter;

export default axiosInstance;
