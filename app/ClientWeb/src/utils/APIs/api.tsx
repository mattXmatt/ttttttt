import axios from 'axios'

const API = axios.create({
    baseURL:  'https://tristen-unfalsified-aliyah.ngrok-free.dev',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
    }
});

export default API;