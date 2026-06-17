import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let socketInstance = null;

export const useSocket = (projectId, onTaskUpdated, onTaskCreated, onTaskMoved) => {
  const handlersRef = useRef({ onTaskUpdated, onTaskCreated, onTaskMoved });

  useEffect(() => {
    handlersRef.current = { onTaskUpdated, onTaskCreated, onTaskMoved };
  });

  useEffect(() => {
    if (!projectId) return;

    if (!socketInstance) {
      socketInstance = io(process.env.REACT_APP_SERVER_URL || 'http://localhost:5000', {
        auth: { token: localStorage.getItem('token') },
      });
    }

    socketInstance.emit('join-project', projectId);

    const onUpdate = (task) => handlersRef.current.onTaskUpdated?.(task);
    const onCreate = (task) => handlersRef.current.onTaskCreated?.(task);
    const onMove = (task) => handlersRef.current.onTaskMoved?.(task);

    socketInstance.on('task-updated', onUpdate);
    socketInstance.on('task-created', onCreate);
    socketInstance.on('task-moved', onMove);

    return () => {
      socketInstance.off('task-updated', onUpdate);
      socketInstance.off('task-created', onCreate);
      socketInstance.off('task-moved', onMove);
    };
  }, [projectId]);
};
