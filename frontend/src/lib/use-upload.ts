import { useState, useCallback } from 'react';
import axios from 'axios';

interface UploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
  isSuccess: boolean;
  uploadedData: any;
}

interface UploadResponse {
  status: string;
  message: string;
  file_name: string;
  file_size: number;
  session_id: string;
  file_path: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * Generate a simple UUID v4
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Custom hook for file upload with session management
 * - Manages session_id in localStorage
 * - Handles file upload to backend
 * - Tracks upload progress and states
 */
export function useUpload() {
  const [state, setState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    error: null,
    isSuccess: false,
    uploadedData: null,
  });

  /**
   * Get or create session ID
   */
  const getSessionId = useCallback((): string => {
    if (typeof window === 'undefined') return '';
    
    let sessionId = localStorage.getItem('cansolve_session_id');
    
    if (!sessionId) {
      sessionId = generateUUID();
      localStorage.setItem('cansolve_session_id', sessionId);
    }
    
    return sessionId;
  }, []);

  /**
   * Upload file to backend
   */
  const uploadFile = useCallback(async (file: File) => {
    try {
      // Reset state
      setState({
        isUploading: true,
        progress: 0,
        error: null,
        isSuccess: false,
        uploadedData: null,
      });

      const sessionId = getSessionId();
      
      // Prepare FormData
      const formData = new FormData();
      formData.append('file', file);
      formData.append('session_id', sessionId);

      // Upload with progress tracking
      const response = await axios.post<UploadResponse>(
        `${BACKEND_URL}/api/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              setState((prev) => ({
                ...prev,
                progress: percentCompleted,
              }));
            }
          },
        }
      );

      // Check response status
      if (response.data.status === 'success') {
        setState({
          isUploading: false,
          progress: 100,
          error: null,
          isSuccess: true,
          uploadedData: response.data,
        });
        
        return response.data;
      } else {
        throw new Error(response.data.message || 'Upload failed');
      }
      
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Upload failed';
      
      setState({
        isUploading: false,
        progress: 0,
        error: errorMessage,
        isSuccess: false,
        uploadedData: null,
      });
      
      throw new Error(errorMessage);
    }
  }, [getSessionId]);

  /**
   * Reset upload state
   */
  const reset = useCallback(() => {
    setState({
      isUploading: false,
      progress: 0,
      error: null,
      isSuccess: false,
      uploadedData: null,
    });
  }, []);

  return {
    ...state,
    uploadFile,
    reset,
    sessionId: getSessionId(),
  };
}
