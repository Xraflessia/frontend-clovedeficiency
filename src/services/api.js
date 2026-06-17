// src/services/api.js

// Gunakan fallback langsung ke URL jika process.env tidak terbaca di browser
const API_URL = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) 
  ? process.env.NEXT_PUBLIC_API_URL 
  : "https://xrafel-clove-leaf-backend.hf.space";

export const uploadCloveImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_URL}/predict`, {
    method: 'POST',
    body: formData,
    // JANGAN tambahkan Content-Type header di sini! 
    // Browser akan menambahkan boundary otomatis.
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Server Error: ${response.status}`);
  }

  return await response.json();
};