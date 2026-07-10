import axios from 'axios';


// App.tsx에서 주입받은 setIsAuthenticated 저장
let _setIsAuthenticated = null;

export const registerAuthSetter = (fn) => {
  _setIsAuthenticated = fn;
};


// Axios 인스턴스 생성
export const axiosInstance = axios.create({
  baseURL: '/', // 서버의 기본 URL
  headers: {
    'Content-Type': 'application/json', // 모든 요청에 JSON 헤더 추가
    'Cache-Control': 'no-cache', // 항상 서버에서 최신 데이터 가져오기
  },
  withCredentials: true, // 쿠키를 포함하여 요청에 추가
  timeout: 20000, // 응답 대기 최대 시간 20초
});

// 요청 인터셉터: Authorization 헤더에 토큰 추가
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken'); // 로컬 스토리지에서 토큰 가져오기
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`; // 토큰 추가
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => {
    // 응답을 반환해야 then에서 데이터를 받을 수 있습니다
    return response;
  },
  (error) => {
    console.log(error);
    if (error.response) {

      if (error.response.status >= 401 && error.response.status <= 403) {
        localStorage.removeItem('accessToken');
        // navigate("/login");
        _setIsAuthenticated?.(false); // 전역 state 변경 → App 리렌더링
        console.error("token error");
      }

    }
    if (error.code === 'ECONNABORTED') {
      // window.location.reload()
    }
    return Promise.reject(error);
  }
);



// 응답 인터셉터: 토큰 갱신 또는 에러 처리
export const setupAxiosInterceptor = (navigate) => {

  axiosInstance.interceptors.response.use(
    (response) => {
      // 응답을 반환해야 then에서 데이터를 받을 수 있습니다
      return response;
    },
    (error) => {
      if (error.response) {
        console.error(error.response);

        if (error.response.status >= 401 && error.response.status <= 403) {
          console.error("token error");
          localStorage.removeItem('accessToken');
          navigate("/login");
        }

      }
      return Promise.reject(error);
    }
  );
};

export default axiosInstance;
