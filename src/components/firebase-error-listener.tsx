
'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

/**
 * This component listens for custom 'permission-error' events and displays
 * a detailed toast notification to help with debugging Firestore security rules.
 * It should be placed in your main layout to be active globally.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      console.error("Caught a Firestore Permission Error:", error.message);

      // In a production environment, you might want to log this to a service
      if (process.env.NODE_ENV === 'development') {
        // Throw the error to make it visible in the Next.js development overlay
        // This provides the best developer experience for debugging security rules
        throw error;
      } else {
        // In production, just show a generic toast
         toast({
            variant: "destructive",
            title: "Permission Denied",
            description: "You do not have permission to perform this action.",
         });
      }
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  return null; // This component does not render anything
}
