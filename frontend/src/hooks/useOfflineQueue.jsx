// frontend/src/hooks/useOfflineQueue.js
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const useOfflineQueue = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [syncProgress, setSyncProgress] = useState({ syncing: false, completed: 0, total: 0 });

  // Load pending requests from localStorage on mount
  useEffect(() => {
    const savedRequests = JSON.parse(localStorage.getItem('offlineRequests') || '[]');
    setPendingRequests(savedRequests);
  }, []);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Attempt to sync when coming back online
  useEffect(() => {
    if (isOnline && pendingRequests.length > 0) {
      syncOfflineRequests();
    }
  }, [isOnline, pendingRequests]);

  // Add request to offline queue
  const addToQueue = useCallback((requestConfig) => {
    const newRequest = {
      id: Date.now() + Math.random(),
      timestamp: Date.now(),
      ...requestConfig
    };

    const updatedQueue = [...pendingRequests, newRequest];
    setPendingRequests(updatedQueue);
    localStorage.setItem('offlineRequests', JSON.stringify(updatedQueue));
    
    return newRequest.id;
  }, [pendingRequests]);

  // Remove request from queue
  const removeFromQueue = useCallback((requestId) => {
    const updatedQueue = pendingRequests.filter(req => req.id !== requestId);
    setPendingRequests(updatedQueue);
    localStorage.setItem('offlineRequests', JSON.stringify(updatedQueue));
  }, [pendingRequests]);

  // Sync offline requests
  const syncOfflineRequests = useCallback(async () => {
    if (!isOnline || pendingRequests.length === 0) return;

    setSyncProgress({ syncing: true, completed: 0, total: pendingRequests.length });

    const successfulIds = [];
    const failedIds = [];

    for (const request of pendingRequests) {
      try {
        // Add authentication header
        const config = {
          ...request,
          headers: {
            ...request.headers,
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        };

        await axios(config);
        successfulIds.push(request.id);
        
        // Update progress
        setSyncProgress(prev => ({
          ...prev,
          completed: prev.completed + 1
        }));

      } catch (error) {
        console.error('Sync failed for request:', request.id, error);
        failedIds.push(request.id);
        
        // Update progress
        setSyncProgress(prev => ({
          ...prev,
          completed: prev.completed + 1
        }));
      }
    }

    // Remove successfully synced requests
    if (successfulIds.length > 0) {
      const updatedQueue = pendingRequests.filter(req => !successfulIds.includes(req.id));
      setPendingRequests(updatedQueue);
      localStorage.setItem('offlineRequests', JSON.stringify(updatedQueue));
    }

    setSyncProgress({ syncing: false, completed: 0, total: 0 });

    return {
      success: successfulIds.length > 0,
      successful: successfulIds.length,
      failed: failedIds.length,
      total: pendingRequests.length
    };
  }, [pendingRequests, isOnline]);

  // Make request with offline support
  const makeRequest = useCallback(async (config) => {
    if (isOnline) {
      try {
        const response = await axios({
          ...config,
          headers: {
            ...config.headers,
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });
        return response;
      } catch (error) {
        // If request fails but we're online, add to queue
        if (error.response?.status >= 500) {
          addToQueue(config);
          return { data: { queued: true, id: Date.now() } };
        }
        throw error;
      }
    } else {
      // Offline: add to queue
      const id = addToQueue(config);
      return { data: { queued: true, id } };
    }
  }, [isOnline, addToQueue]);

  // Clear all offline requests
  const clearQueue = useCallback(() => {
    setPendingRequests([]);
    localStorage.removeItem('offlineRequests');
  }, []);

  return {
    isOnline,
    pendingRequests,
    syncProgress,
    addToQueue,
    removeFromQueue,
    syncOfflineRequests,
    makeRequest,
    clearQueue,
    queueSize: pendingRequests.length
  };
};

export default useOfflineQueue;